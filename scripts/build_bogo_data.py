"""Preprocess Additional_file3.xlsx into strict JSON bundles including pairwise 16-drug Pearson correlations."""
import json
import math
from pathlib import Path
import numpy as np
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


def clean_num(v, ndigits=2):
    if v is None or v == "":
        return None
    try:
        f = float(v)
        return round(f, ndigits) if math.isfinite(f) else None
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


def compute_top_correlations(fc_matrix, n_resp_arr, top_k=10, min_r=0.50, min_shared=10):
    """Chunked pairwise-complete Pearson r across 16 drugs among responsive ORFs."""
    n, d = fc_matrix.shape
    resp_mask = np.array(n_resp_arr, dtype=np.int32) > 0
    resp_idxs = np.where(resp_mask)[0]
    sub = fc_matrix[resp_idxs]  # (R, 16)
    valid = np.isfinite(sub).astype(np.float32)
    sub_z = np.where(np.isfinite(sub), sub, 0.0).astype(np.float32)

    corr_out = [[] for _ in range(n)]
    r_cnt = len(resp_idxs)
    chunk = 800
    for start in range(0, r_cnt, chunk):
        end = min(start + chunk, r_cnt)
        v_a = valid[start:end]  # (B, 16)
        x_a = sub_z[start:end]  # (B, 16)
        shared = v_a @ valid.T  # (B, R)
        sum_a = x_a @ valid.T
        sum_b = v_a @ sub_z.T
        sum_ab = x_a @ sub_z.T
        sum_a2 = (x_a * x_a) @ valid.T
        sum_b2 = v_a @ (sub_z * sub_z).T

        denom_n = np.maximum(shared, 1.0)
        cov = sum_ab - (sum_a * sum_b) / denom_n
        var_a = np.maximum(sum_a2 - (sum_a * sum_a) / denom_n, 0.0)
        var_b = np.maximum(sum_b2 - (sum_b * sum_b) / denom_n, 0.0)
        denom = np.sqrt(var_a * var_b)
        r_mat = np.where((shared >= min_shared) & (denom > 1e-6), cov / np.maximum(denom, 1e-6), -2.0)

        for bi in range(end - start):
            gi = start + bi
            r_row = r_mat[bi]
            r_row[gi] = -2.0
            cand = np.where(r_row >= min_r)[0]
            if cand.size == 0:
                continue
            if cand.size > top_k:
                top_local = cand[np.argpartition(r_row[cand], -top_k)[-top_k:]]
            else:
                top_local = cand
            top_local = top_local[np.argsort(r_row[top_local])[::-1]]
            orig_i = int(resp_idxs[gi])
            corr_out[orig_i] = [[int(resp_idxs[j]), round(float(r_row[j]), 2)] for j in top_local]
    return corr_out


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    wb = openpyxl.load_workbook(XLSX_PATH, read_only=True, data_only=True)

    ws1 = wb["S1"]
    it1 = ws1.iter_rows(values_only=True)
    next(it1)
    headers = list(next(it1))
    col = {str(h).strip(): i for i, h in enumerate(headers) if h is not None}

    orf_id, symbol, entrez, resp_type, n_resp = [], [], [], [], []
    fc_map = {k: [] for k, _, _ in DRUGS}
    mp_map = {k: [] for k, _, _ in DRUGS}
    mq_map = {k: [] for k, _, _ in DRUGS}
    sym_to_idxs, orf_to_idx = {}, {}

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
            fc_map[dk].append(clean_num(row[col[f"FC_{dk}"]], 2))
            mp_map[dk].append(mlog10(row[col[f"pval_{dk}"]]))
            mq_map[dk].append(mlog10(row[col[f"adj_pval_{dk}"]]))

    n_total = len(orf_id)
    fc_mat = np.full((n_total, len(DRUGS)), np.nan, dtype=np.float32)
    for di, (dk, _, _) in enumerate(DRUGS):
        vals = fc_map[dk]
        for i, v in enumerate(vals):
            if v is not None:
                fc_mat[i, di] = v
    corr_edges = compute_top_correlations(fc_mat, n_resp, top_k=10, min_r=0.50, min_shared=10)

    # S15 network coordinates
    it15 = wb["S15"].iter_rows(values_only=True)
    c15 = {str(h).strip(): i for i, h in enumerate(next(it15)) if h}
    nx, ny = [None] * n_total, [None] * n_total
    net_mapped = 0
    for row in it15:
        sym = str(row[c15["Gene_Symbol"]]).strip() if row[c15["Gene_Symbol"]] is not None else ""
        if not sym:
            continue
        x, y = clean_num(row[c15["X"]], 2), clean_num(row[c15["Y"]], 2)
        if x is None or y is None:
            continue
        for idx in sym_to_idxs.get(sym.upper(), []):
            if nx[idx] is None:
                nx[idx], ny[idx] = x, y
                net_mapped += 1
                break

    # S16 SAFE functional domains
    it16 = wb["S16"].iter_rows(values_only=True)
    c16 = {str(h).strip(): i for i, h in enumerate(next(it16)) if h}
    domains = []
    for row in it16:
        sig = str(row[c16["Signal"]]).strip() if row[c16["Signal"]] is not None else ""
        if not sig:
            continue
        members_raw = str(row[c16["member_ORFs"]]) if row[c16["member_ORFs"]] else ""
        idxs, seen = [], set()
        for tok in members_raw.replace(";", ",").split(","):
            t = tok.strip()
            if not t:
                continue
            if t.isdigit():
                ci = orf_to_idx.get(clean_int(t))
                if ci is not None and ci not in seen:
                    seen.add(ci)
                    idxs.append(ci)
            else:
                for ci in sym_to_idxs.get(t.upper(), []):
                    if ci not in seen:
                        seen.add(ci)
                        idxs.append(ci)
        xs = [nx[i] for i in idxs if nx[i] is not None]
        ys = [ny[i] for i in idxs if ny[i] is not None]
        domains.append({
            "signal": sig, "n": clean_int(row[c16["n"]]) or len(idxs),
            "nes": clean_num(row[c16["NES"]], 2), "pval": clean_num(row[c16["pval"]], 4),
            "best_term": str(row[c16["best_term"]]).strip() if row[c16["best_term"]] else "",
            "cx": median(xs), "cy": median(ys), "indices": idxs,
        })
    domains.sort(key=lambda d: d["nes"] if d["nes"] is not None else -999, reverse=True)
    domains = domains[:18]

    # S17 Endolysosomal cascade
    it17 = wb["S17"].iter_rows(values_only=True)
    c17 = {str(h).strip(): i for i, h in enumerate(next(it17)) if h}
    endo_genes, endo_indices = [], set()
    for row in it17:
        sub = str(row[c17["subunit"]]).strip() if row[c17["subunit"]] is not None else ""
        if not sub:
            continue
        idxs = sym_to_idxs.get(sub.upper(), [])
        endo_indices.update(idxs)
        endo_genes.append({
            "symbol": sub,
            "block": str(row[c17["block"]]).strip() if row[c17["block"]] else "",
            "subcomplex": str(row[c17["subcomplex"]]).strip() if row[c17["subcomplex"]] else "",
            "tas102_fc": clean_num(row[c17["log2FC_TAS102"]], 2),
            "indices": idxs,
        })

    # S19 Combination synergy
    it19 = wb["S19"].iter_rows(values_only=True)
    c19 = {str(h).strip(): i for i, h in enumerate(next(it19)) if h}
    synergy = []
    for row in it19:
        cl = str(row[c19["Cell_Line"]]).strip() if row[c19["Cell_Line"]] is not None else ""
        if not cl:
            continue
        synergy.append({
            "cell_line": cl,
            "mean_bliss": clean_num(row[c19["Mean_Bliss_Score"]], 2),
            "max_bliss": clean_num(row[c19["Max_Bliss_Score"]], 2),
            "subic50_bliss": clean_num(row[c19["SubIC50_Mean_Bliss (0.01-1 uM)"]], 2),
        })
    wb.close()

    drug_meta, top_hits = [], {}
    p_thr = -math.log10(0.05)
    for dk, label, dclass in DRUGS:
        fcs, mps = fc_map[dk], mp_map[dk]
        res_h, sen_h = [], []
        for i in range(n_total):
            f, p = fcs[i], mps[i]
            if f is None or p is None:
                continue
            if abs(f) >= 0.5 and p >= p_thr:
                (res_h if f > 0 else sen_h).append((f, p, i))
        res_h.sort(key=lambda x: x[0], reverse=True)
        sen_h.sort(key=lambda x: x[0])
        drug_meta.append({"key": dk, "label": label, "drug_class": dclass, "n_resist": len(res_h), "n_sensit": len(sen_h)})
        top_hits[dk] = {
            "resist": [{"i": i, "s": symbol[i], "fc": f, "mp": p} for f, p, i in res_h[:16]],
            "sensit": [{"i": i, "s": symbol[i], "fc": f, "mp": p} for f, p, i in sen_h[:16]],
        }

    summary = {"drugs": drug_meta, "top_hits": top_hits, "domains": domains, "endo": {"genes": endo_genes, "indices": sorted(endo_indices)}, "synergy": synergy}
    full = {"orf_id": orf_id, "symbol": symbol, "entrez": entrez, "type": resp_type, "n_resp": n_resp, "nx": nx, "ny": ny, "drugs": [k for k, _, _ in DRUGS], "fc": fc_map, "mp": mp_map, "mq": mq_map, "corr": corr_edges}

    p_sum = OUT_DIR / "bogo_summary.json"
    p_full = OUT_DIR / "bogo_atlas_full.json"
    p_sum.write_text(json.dumps(summary, allow_nan=False, separators=(",", ":")), encoding="utf-8")
    p_full.write_text(json.dumps(full, allow_nan=False, separators=(",", ":")), encoding="utf-8")
    n_with_corr = sum(1 for c in corr_edges if c)
    print(f"ORFs: {n_total} | Network: {net_mapped} | ORFs with r>=0.50 partners: {n_with_corr}")
    print(f"bogo_summary.json: {p_sum.stat().st_size / 1024:.1f} KB | bogo_atlas_full.json: {p_full.stat().st_size / (1024 * 1024):.2f} MB")


if __name__ == "__main__":
    main()
