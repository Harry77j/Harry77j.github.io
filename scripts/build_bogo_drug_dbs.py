import csv
import json
import os
from collections import defaultdict
import openpyxl

SITE = r"C:\Users\kimla\.gemini\antigravity\scratch\Harry77j.github.io"
DL = r"C:\Users\kimla\.gemini\antigravity\brain\0b962a90-7159-4944-a5d9-c66fff399bd5\browser_sandbox\downloads"
ATLAS_JSON = os.path.join(SITE, "data", "bogo_atlas_full.json")
OUT_TTD = os.path.join(SITE, "data", "bogo_ttd.json")
OUT_DC = os.path.join(SITE, "data", "bogo_drugcomb.json")

STATUS_PRIO = {
    "Approved": 0, "Phase 3": 1, "Phase 2/3": 2, "Phase 2": 3, "Phase 1/2": 4,
    "Phase 1": 5, "Clinical trial": 6, "Preclinical": 7, "Investigative": 8,
}

# Map GOF Atlas drug keys to possible DrugCombDB normalized names
DRUG_ALIASES = {
    "5FU": {"5-fu", "5fu", "fluorouracil", "5-fluorouracil"},
    "TAS102": {"tas-102", "tas102", "trifluridine", "tipiracil"},
    "TFT": {"trifluridine", "tft", "trifluorothymidine"},
    "FdU": {"floxuridine", "fdu", "5-fluoro-2-deoxyuridine", "fudr"},
    "EdU": {"edu", "5-ethynyl-2-deoxyuridine"},
    "6-mercaptopurine": {"6-mercaptopurine", "mercaptopurine", "6-mp"},
    "Cisplatin": {"cisplatin", "cddp"},
    "Carboplatin": {"carboplatin"},
    "Carmustine": {"carmustine", "bcnu"},
    "Mitomycin-C": {"mitomycin c", "mitomycin-c", "mitomycin"},
    "Doxorubicin": {"doxorubicin", "adriamycin"},
    "Etoposide": {"etoposide", "vp-16"},
    "Irinotecan": {"irinotecan", "sn-38", "cpt-11"},
    "Bleomycin": {"bleomycin"},
    "Paclitaxel": {"paclitaxel", "taxol"},
    "Vinblastine": {"vinblastine"},
}

def build_ttd(bogo_syms):
    # 1. Parse TargetID -> GENENAME and inline DRUGINFO directly from P1-01-TTD_target_download.txt
    tid_to_gene = {}
    gene_drugs = defaultdict(dict)
    raw_drugs = defaultdict(list)  # tid -> [(drug_id, drug_name, status)]
    with open(os.path.join(DL, "P1-01-TTD_target_download.txt"), encoding="utf-8", errors="replace") as f:
        for line in f:
            parts = line.rstrip("\r\n").split("\t")
            if len(parts) < 3:
                continue
            tid, key = parts[0].strip(), parts[1].strip()
            if not tid.startswith("T"):
                continue
            if key == "GENENAME":
                gn = parts[2].strip().split(";")[0].split("/")[0].strip().upper()
                if gn in bogo_syms:
                    tid_to_gene[tid] = gn
            elif key == "DRUGINFO" and len(parts) >= 5:
                raw_drugs[tid].append((parts[2].strip(), parts[3].strip(), parts[4].strip() or "—"))

    # 2. Load MOA from P1-07-Drug-TargetMapping.xlsx
    moa_map = {}
    wb = openpyxl.load_workbook(os.path.join(DL, "P1-07-Drug-TargetMapping.xlsx"), read_only=True)
    ws = wb.active
    for i, row in enumerate(ws.iter_rows(values_only=True)):
        if i == 0 or not row or len(row) < 4:
            continue
        moa_map[(str(row[0]).strip(), str(row[1]).strip())] = str(row[3] or "").strip() or "—"
    wb.close()

    for tid, g in tid_to_gene.items():
        for did, dn, st in raw_drugs.get(tid, []):
            m = moa_map.get((tid, did), "—")
            prev = gene_drugs[g].get(dn)
            if prev is None or STATUS_PRIO.get(st, 9) < STATUS_PRIO.get(prev[0], 9):
                gene_drugs[g][dn] = (st, m)

    genes_out = {}
    for g, dmap in sorted(gene_drugs.items()):
        items = sorted(dmap.items(), key=lambda kv: (STATUS_PRIO.get(kv[1][0], 9), kv[0]))[:30]
        genes_out[g] = [[dn, st, m] for dn, (st, m) in items]

    payload = {
        "source": "TTD v10.1.01 (2024-01-10)",
        "updated": "2026-12-30",
        "genes": genes_out,
    }
    with open(OUT_TTD, "w", encoding="utf-8") as f:
        json.dump(payload, f, separators=(",", ":"))
    print(f"Wrote {OUT_TTD}: {len(genes_out)} genes, {os.path.getsize(OUT_TTD)/1024:.1f} KB")
    for g in ["BCL2", "PARP1", "TYMS", "EGFR"]:
        if g in genes_out:
            print(f"  TTD {g} ({len(genes_out[g])}): {genes_out[g][:3]}")

def build_drugcomb():
    # reverse alias lookup
    alias_to_key = {}
    for k, als in DRUG_ALIASES.items():
        alias_to_key[k.lower()] = k
        for a in als:
            alias_to_key[a.lower()] = k

    # key -> partner_norm -> [sum_bliss, sum_zip, count, cell_lines set, display_name]
    agg = defaultdict(lambda: defaultdict(lambda: [0.0, 0.0, 0, set(), ""]))
    with open(os.path.join(DL, "drugcombs_scored.csv"), encoding="utf-8", errors="replace") as f:
        reader = csv.DictReader(f)
        for row in reader:
            d1 = (row.get("Drug1") or "").strip()
            d2 = (row.get("Drug2") or "").strip()
            if not d1 or not d2:
                continue
            try:
                bl = float(row.get("Bliss") or 0)
                zp = float(row.get("ZIP") or 0)
            except ValueError:
                continue
            cl = (row.get("Cell line") or "").strip()
            k1 = alias_to_key.get(d1.lower())
            k2 = alias_to_key.get(d2.lower())
            if k1:
                slot = agg[k1][d2.upper()]
                slot[0] += bl; slot[1] += zp; slot[2] += 1; slot[3].add(cl); slot[4] = d2
            if k2:
                slot = agg[k2][d1.upper()]
                slot[0] += bl; slot[1] += zp; slot[2] += 1; slot[3].add(cl); slot[4] = d1

    drugs_out = {}
    for dk in sorted(agg.keys()):
        rows = []
        for _, (sb, sz, cnt, cls, disp) in agg[dk].items():
            if cnt < 2:
                continue
            rows.append([disp, round(sb / cnt, 2), round(sz / cnt, 2), len(cls), cnt])
        # top 25 by mean Bliss
        rows.sort(key=lambda x: -x[1])
        drugs_out[dk] = rows[:25]

    payload = {
        "source": "DrugCombDB (drugcombs_scored.csv)",
        "updated": "2026-12-30",
        "drugs": drugs_out,
    }
    with open(OUT_DC, "w", encoding="utf-8") as f:
        json.dump(payload, f, separators=(",", ":"))
    print(f"Wrote {OUT_DC}: {len(drugs_out)} drugs, {os.path.getsize(OUT_DC)/1024:.1f} KB")
    for dk in sorted(drugs_out.keys())[:6]:
        print(f"  DC {dk} ({len(drugs_out[dk])}): {drugs_out[dk][:3]}")

if __name__ == "__main__":
    atlas = json.load(open(ATLAS_JSON, encoding="utf-8"))
    bogo_syms = {s.upper() for s in atlas["symbol"] if isinstance(s, str)}
    build_ttd(bogo_syms)
    build_drugcomb()
