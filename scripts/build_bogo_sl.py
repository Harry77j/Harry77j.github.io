import json
import os
import zipfile
from collections import defaultdict

SITE = r"C:\Users\kimla\.gemini\antigravity\scratch\Harry77j.github.io"
DL = r"C:\Users\kimla\.gemini\antigravity\brain\0b962a90-7159-4944-a5d9-c66fff399bd5\browser_sandbox\downloads"
BIOGRID_ZIP = os.path.join(DL, "BIOGRID-ORGANISM-5.0.264.tab3.zip")
SYNLETH_FILES = [
    ("Human.SL.detailed.tsv", "SL"),
    ("Human.SDL.detailed.tsv", "SDL"),
    ("Human.SR.detailed.tsv", "SR"),
    ("Human.SDR.detailed.tsv", "SDR"),
]
ATLAS_JSON = os.path.join(SITE, "data", "bogo_atlas_full.json")
OUT_JSON = os.path.join(SITE, "data", "bogo_sl.json")

KEEP_TYPES = {
    "Synthetic Lethality": "SL",
    "Synthetic Growth Defect": "SGD",
    "Dosage Lethality": "DL",
    "Synthetic Rescue": "SR",
}

PRIO = {"SL": 0, "SDL": 1, "DL": 2, "SGD": 3, "SR": 4, "SDR": 5}

def upsert(edges, gene, partner, code, pmid, src):
    cur = edges[gene].get(partner)
    if cur is None:
        edges[gene][partner] = [code, pmid, {src}]
        return
    cur[2].add(src)
    # Keep higher-priority relation code and first numeric PMID
    if PRIO.get(code, 9) < PRIO.get(cur[0], 9):
        cur[0] = code
    if not cur[1] and pmid:
        cur[1] = pmid

def main():
    atlas = json.load(open(ATLAS_JSON, encoding="utf-8"))
    bogo_syms = {s.upper() for s in atlas["symbol"] if isinstance(s, str)}
    # gene -> partner -> [code, pmid, set(sources)]
    edges = defaultdict(dict)
    bg_rows = 0
    sl_rows = 0

    with zipfile.ZipFile(BIOGRID_ZIP) as zf:
        hs = [n for n in zf.namelist() if "Homo_sapiens" in n][0]
        with zf.open(hs) as f:
            f.readline()  # header
            for raw in f:
                parts = raw.decode("utf-8", errors="replace").split("\t")
                if len(parts) < 15 or parts[12] != "genetic":
                    continue
                code = KEEP_TYPES.get(parts[11])
                if not code:
                    continue
                a = parts[7].strip().upper()
                b = parts[8].strip().upper()
                if not a or not b or a == b or a == "-" or b == "-":
                    continue
                pmid = parts[14].strip() if parts[14].strip().isdigit() else ""
                hit = False
                if a in bogo_syms:
                    upsert(edges, a, b, code, pmid, "BG")
                    hit = True
                if b in bogo_syms:
                    upsert(edges, b, a, code, pmid, "BG")
                    hit = True
                if hit:
                    bg_rows += 1

    for fn, default_code in SYNLETH_FILES:
        path = os.path.join(DL, fn)
        if not os.path.exists(path):
            print(f"SKIP missing: {fn}")
            continue
        with open(path, encoding="utf-8", errors="replace") as f:
            hdr = f.readline().rstrip("\r\n").split("\t")
            ix = {name: i for i, name in enumerate(hdr)}
            ix_a = ix.get("x_name", 2)
            ix_b = ix.get("y_name", 6)
            ix_rel = ix.get("relation", 8)
            ix_pmid = ix.get("pubmed_id", 13)
            for line in f:
                parts = line.rstrip("\r\n").split("\t")
                if len(parts) <= max(ix_a, ix_b):
                    continue
                a = parts[ix_a].strip().upper()
                b = parts[ix_b].strip().upper()
                if not a or not b or a == b or a == "-" or b == "-":
                    continue
                rel = parts[ix_rel].strip().upper() if len(parts) > ix_rel else default_code
                code = rel if rel in PRIO else default_code
                pmid_raw = parts[ix_pmid].strip() if len(parts) > ix_pmid else ""
                pmid = pmid_raw.split(";")[0].strip() if pmid_raw else ""
                if not pmid.isdigit():
                    pmid = ""
                hit = False
                if a in bogo_syms:
                    upsert(edges, a, b, code, pmid, "SL3")
                    hit = True
                if b in bogo_syms:
                    upsert(edges, b, a, code, pmid, "SL3")
                    hit = True
                if hit:
                    sl_rows += 1

    genes_out = {}
    both_cnt = 0
    for g, pmap in sorted(edges.items()):
        items = sorted(
            pmap.items(),
            key=lambda kv: (PRIO.get(kv[1][0], 9), -len(kv[1][2]), kv[0]),
        )[:20]
        arr = []
        for partner, (code, pmid, srcs) in items:
            if len(srcs) > 1:
                src_tag = "BG+SL3"
                both_cnt += 1
            else:
                src_tag = next(iter(srcs))
            arr.append([partner, code, pmid, src_tag])
        genes_out[g] = arr

    payload = {
        "source": "BioGRID 5.0.264 + SynLethDB 3.0 (Homo sapiens)",
        "updated": "2026-12-30",
        "types": {
            "SL": "Synthetic Lethality",
            "SDL": "Synthetic Dosage Lethality",
            "DL": "Dosage Lethality",
            "SGD": "Synthetic Growth Defect",
            "SR": "Synthetic Rescue",
            "SDR": "Synthetic Dosage Rescue",
        },
        "sources": {
            "BG": "BioGRID 5.0.264",
            "SL3": "SynLethDB 3.0",
            "BG+SL3": "BioGRID + SynLethDB",
        },
        "genes": genes_out,
    }
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, separators=(",", ":"))

    sz_kb = os.path.getsize(OUT_JSON) / 1024
    print(f"Matched rows: BioGRID={bg_rows}, SynLethDB3={sl_rows}")
    print(f"Wrote {OUT_JSON}: {len(genes_out)} genes, {sz_kb:.1f} KB, corroborated(kept)={both_cnt}")
    for g in ["BCL2", "PARP1", "TYMS", "KRAS", "BRCA1", "TP53"]:
        if g in genes_out:
            print(f"  {g} ({len(genes_out[g])}): {genes_out[g][:4]}")

if __name__ == "__main__":
    main()
