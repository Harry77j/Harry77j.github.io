"""Preprocess Genome Medicine Additional_file3.xlsx into strict JSON bundles for the BOGO Atlas."""
import json
import math
from pathlib import Path
import openpyxl

XLSX_PATH = Path(r"c:\Users\kimla\Documents\2.Work\Paper Writing\Main_Screening\6. Genome Medicine\5. Additional_file3.xlsx")
OUT_DIR = Path(r"C:\Users\kimla\.gemini\antigravity\scratch\Harry77j.github.io\data")

DRUGS = [
    ("TFT", "TFT (Trifluridine)", "Antimetabolite"),
    ("TAS102", "TAS-102", "Antimetabolite"),
    ("FdU", "Floxuridine (FdU)", "Antimetabolite"),
    ("EdU", "EdU", "Antimetabolite"),
    ("5FU", "5-FU", "Antimetabolite"),
    ("6-mercaptopurine", "6-Mercaptopurine", "Antimetabolite"),
    ("Cisplatin", "Cisplatin", "DNA Cross Linking"),
    ("Carboplatin", "Carboplatin", "DNA Cross Linking"),
    ("Carmustine", "Carmustine", "DNA Cross Linking"),
    ("Mitomycin-C", "Mitomycin-C", "DNA Cross Linking"),
    ("Doxorubicin", "Doxorubicin", "DNA Strand-Break"),
    ("Etoposide", "Etoposide", "DNA Strand-Break"),
    ("Irinotecan", "Irinotecan", "DNA Strand-Break"),
    ("Bleomycin", "Bleomycin", "DNA Strand-Break"),
    ("Paclitaxel", "Paclitaxel", "Microtubule Inhibitor"),
    ("Vinblastine", "Vinblastine", "Microtubule Inhibitor"),
]


def clean_num(v, ndigits=3):
    if v is None or v == "":
        return None
    try:
        f = float(v)
        if not math.isfinite(f):
            return None
        return round(f, ndigits)
    except (ValueError, TypeError):
        return None


def clean_int(v):
    if v is None or v == "":
        return None
    try:
        f = float(v)
        return int(f) if math.isfinite(f) else None
    except (ValueError, TypeError):
        return None


def mlog10(q):
    if q is None or q == "":
        return None
    try:
        f = float(q)
        if not math.isfinite(f) or f < 0:
            return None
        return round(-math.log10(max(f, 1e-30)), 2)
    except (ValueError, TypeError):
        return None


def median(vals):
    if not vals:
        return None
    s = sorted(vals)
    n = len(s)
    return round(s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2.0, 2)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    wb = openpyxl.load_workbook(XLSX_PATH, read_only=True, data_only=True)

    # --- S1: 14,506 ORFs x 16 drugs ---
    ws1 = wb["S1"]
    it1 = ws1.iter_rows(values_only=True)
    next(it1)  # group header row
    headers = list(next(it1))
    col = {str(h).strip(): i for i, h in enumerate(headers) if h is not None}

    orf_id, symbol, entrez, resp_type, n_resp = [], [], [], [], []
    fc_map = {k: [] for k, _, _ in DRUGS}
    mp_map = {k: [] for k, _, _ in DRUGS}
    mq_map = {k: [] for k, _, _ in DRUGS}
    sym_to_idxs = {}
    orf_to_idx = {}

    for row in it1:
        oid = clean_int(row[col["ORF_ID"]])
        sym = str(row[col["Gene_Symbol"]]).strip() if row[col["Gene_Symbol"]] is not None else ""
        if oid is None or not sym:
            continue
        idx = len(orf_id)
        orf_id.append(oid)
        symbol.append(sym)
        entrez.append(clean_int(row[col["NCBI"]]))
        resp_type.append(str(row[col["Type"]]).strip() if row[col["Type"]] is not None else "")
        n_resp.append(clean_int(row[col["n_responses"]]) or 0)
        orf_to_idx[oid] = idx
        sym_to_idxs.setdefault(sym.upper(), []).append(idx)

        for dk, _, _ in DRUGS:
            fc_map[dk].append(clean_num(row[col[f"FC_{dk}"]], 3))
            mp_map[dk].append(mlog10(row[col[f"pval_{dk}"]]))
            mq_map[dk].append(mlog10(row[col[f"adj_pval_{dk}"]]))

    n_total = len(orf_id)

    # --- S15: Network coordinates (Gene_Symbol, Type, X, Y, n_responses) ---
    ws15 = wb["S15"]
    it15 = ws15.iter_rows(values_only=True)
    h15 = [str(h).strip() if h else "" for h in next(it15)]
    c15 = {h: i for i, h in enumerate(h15)}
    nx = [None] * n_total
    ny = [None] * n_total
    net_mapped = 0
    for row in it15:
        sym = str(row[c15["Gene_Symbol"]]).strip() if row[c15["Gene_Symbol"]] is not None else ""
        if not sym:
            continue
        x = clean_num(row[c15["X"]], 2)
        y = clean_num(row[c15["Y"]], 2)
        if x is None or y is None:
            continue
        for idx in sym_to_idxs.get(sym.upper(), []):
            if nx[idx] is None:
                nx[idx] = x
                ny[idx] = y
                net_mapped += 1
                break

    # --- S16: SAFE / Functional enrichment signals ---
    ws16 = wb["S16"]
    it16 = ws16.iter_rows(values_only=True)
    h16 = [str(h).strip() if h else "" for h in next(it16)]
    c16 = {h: i for i, h in enumerate(h16)}
    domains = []
    for row in it16:
        sig = str(row[c16["Signal"]]).strip() if row[c16["Signal"]] is not None else ""
        if not sig:
            continue
        nes = clean_num(row[c16["NES"]], 2)
        pval = clean_num(row[c16["pval"]], 5)
        members_raw = str(row[c16["member_ORFs"]]) if row[c16["member_ORFs"]] else ""
        idxs = []
        seen = set()
        for tok in members_raw.replace(";", ",").split(","):
            t = tok.strip()
            if not t:
                continue
            cand = orf_to_idx.get(clean_int(t)) if t.isdigit() else None
            if cand is not None and cand not in seen:
                seen.add(cand)
                idxs.append(cand)
            elif not t.isdigit():
                for ci in sym_to_idxs.get(t.upper(), []):
                    if ci not in seen:
                        seen.add(ci)
                        idxs.append(ci)
        xs = [nx[i] for i in idxs if nx[i] is not None]
        ys = [ny[i] for i in idxs if ny[i] is not None]
        domains.append({
            "signal": sig,
            "n": clean_int(row[c16["n"]]) or len(idxs),
            "nes": nes,
            "pval": pval,
            "best_term": str(row[c16["best_term"]]).strip() if row[c16["best_term"]] else "",
            "cx": median(xs),
            "cy": median(ys),
            "indices": idxs,
        })
    domains.sort(key=lambda d: d["nes"] if d["nes"] is not None else -999, reverse=True)
    domains = domains[:18]

    # --- S17: Endolysosomal trafficking cascade ---
    ws17 = wb["S17"]
    it17 = ws17.iter_rows(values_only=True)
    h17 = [str(h).strip() if h else "" for h in next(it17)]
    c17 = {h: i for i, h in enumerate(h17)}
    endo_genes = []
    endo_indices = set()
    for row in it17:
        sub = str(row[c17["subunit"]]).strip() if row[c17["subunit"]] is not None else ""
        if not sub:
            continue
        idxs = sym_to_idxs.get(sub.upper(), [])
        for i in idxs:
            endo_indices.add(i)
        tas_fc = clean_num(row[c17["log2FC_TAS102"]], 3)
        tft_fc = clean_num(row[c17["log2FC_TFT"]], 3)
        dox_fc = clean_num(row[c17["log2FC_Doxorubicin"]], 3)
        vbl_fc = clean_num(row[c17["log2FC_Vinblastine"]], 3)
        endo_genes.append({
            "symbol": sub,
            "block": str(row[c17["block"]]).strip() if row[c17["block"]] else "",
            "subcomplex": str(row[c17["subcomplex"]]).strip() if row[c17["subcomplex"]] else "",
            "type": str(row[c17["Type"]]).strip() if row[c17["Type"]] else "",
            "tas102_dir": str(row[c17["TAS102_direction"]]).strip() if row[c17["TAS102_direction"]] else "",
            "tas102_fc": tas_fc,
            "tft_fc": tft_fc,
            "dox_fc": dox_fc,
            "vbl_fc": vbl_fc,
            "indices": idxs,
        })

    # --- S19: Combination synergy (TAS-102 + ABT-263) ---
    ws19 = wb["S19"]
    it19 = ws19.iter_rows(values_only=True)
    h19 = [str(h).strip() if h else "" for h in next(it19)]
    c19 = {h: i for i, h in enumerate(h19)}
    synergy = []
    for row in it19:
        cl = str(row[c19["Cell_Line"]]).strip() if row[c19["Cell_Line"]] is not None else ""
        if not cl:
            continue
        synergy.append({
            "cell_line": cl,
            "n_grid": clean_int(row[c19["Grid_Combinations_N"]]),
            "mean_bliss": clean_num(row[c19["Mean_Bliss_Score"]], 2),
            "sd_bliss": clean_num(row[c19["SD_Bliss_Score"]], 2),
            "median_bliss": clean_num(row[c19["Median_Bliss_Score"]], 2),
            "max_bliss": clean_num(row[c19["Max_Bliss_Score"]], 2),
            "subic50_bliss": clean_num(row[c19["SubIC50_Mean_Bliss (0.01-1 uM)"]], 2),
            "mean_hsa": clean_num(row[c19["Mean_HSA_Score"]], 2),
            "mean_zip": clean_num(row[c19["Mean_ZIP_Score"]], 2),
        })
    wb.close()

    # --- Per-drug stats & top hits (manuscript rule: p < 0.05 & |log2FC| >= 0.5) ---
    drug_meta = []
    top_hits = {}
    mlog10_005 = -math.log10(0.05)  # ~1.301
    for dk, label, dclass in DRUGS:
        fcs = fc_map[dk]
        mps = mp_map[dk]
        mqs = mq_map[dk]
        res_hits, sen_hits = [], []
        n_fdr = 0
        for i in range(n_total):
            f, p, q = fcs[i], mps[i], mqs[i]
            if f is None or p is None:
                continue
            if abs(f) >= 0.5 and q is not None and q >= mlog10_005:
                n_fdr += 1
            if abs(f) >= 0.5 and p >= mlog10_005:
                if f > 0:
                    res_hits.append((f, p, i))
                else:
                    sen_hits.append((f, p, i))
        res_hits.sort(key=lambda x: x[0], reverse=True)
        sen_hits.sort(key=lambda x: x[0])
        drug_meta.append({
            "key": dk,
            "label": label,
            "drug_class": dclass,
            "n_resist": len(res_hits),
            "n_sensit": len(sen_hits),
            "n_fdr": n_fdr,
        })
        top_hits[dk] = {
            "resist": [{"i": i, "s": symbol[i], "o": orf_id[i], "fc": f, "mp": p} for f, p, i in res_hits[:20]],
            "sensit": [{"i": i, "s": symbol[i], "o": orf_id[i], "fc": f, "mp": p} for f, p, i in sen_hits[:20]],
        }

    summary = {
        "stats": {
            "n_orfs": n_total,
            "n_drugs": len(DRUGS),
            "n_network": net_mapped,
            "n_domains": len(domains),
            "n_endo_subunits": len(endo_genes),
        },
        "drugs": drug_meta,
        "top_hits": top_hits,
        "domains": domains,
        "endo": {"genes": endo_genes, "indices": sorted(endo_indices)},
        "synergy": synergy,
    }
    full = {
        "orf_id": orf_id,
        "symbol": symbol,
        "entrez": entrez,
        "type": resp_type,
        "n_resp": n_resp,
        "nx": nx,
        "ny": ny,
        "drugs": [k for k, _, _ in DRUGS],
        "fc": fc_map,
        "mp": mp_map,
        "mq": mq_map,
    }

    p_sum = OUT_DIR / "bogo_summary.json"
    p_full = OUT_DIR / "bogo_atlas_full.json"
    p_sum.write_text(json.dumps(summary, allow_nan=False, separators=(",", ":")), encoding="utf-8")
    p_full.write_text(json.dumps(full, allow_nan=False, separators=(",", ":")), encoding="utf-8")

    print(f"ORFs: {n_total} | Network mapped: {net_mapped} | Drugs: {len(DRUGS)}")
    print(f"Domains (S16): {len(domains)} | Endo subunits (S17): {len(endo_genes)} | Synergy rows (S19): {len(synergy)}")
    print(f"bogo_summary.json: {p_sum.stat().st_size / 1024:.1f} KB")
    print(f"bogo_atlas_full.json: {p_full.stat().st_size / (1024 * 1024):.2f} MB")


if __name__ == "__main__":
    main()
