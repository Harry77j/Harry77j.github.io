import json
import os
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

SITE = r"C:\Users\kimla\.gemini\antigravity\scratch\Harry77j.github.io"
ATLAS_JSON = os.path.join(SITE, "data", "bogo_atlas_full.json")
HPA_JSON = os.path.join(SITE, "data", "bogo_hpa.json")

NAME_TO_CODE = {
    "Bladder Urothelial Carcinoma": "BLCA",
    "Breast Invasive Carcinoma": "BRCA",
    "Cervical Squamous Cell Carcinoma and Endocervical Adenocarcinoma": "CESC",
    "Colon Adenocarcinoma": "COAD",
    "Glioblastoma Multiforme": "GBM",
    "Head and Neck Squamous Cell Carcinoma": "HNSC",
    "Kidney Chromophobe": "KICH",
    "Kidney Renal Clear Cell Carcinoma": "KIRC",
    "Kidney Renal Papillary Cell Carcinoma": "KIRP",
    "Liver Hepatocellular Carcinoma": "LIHC",
    "Lung Adenocarcinoma": "LUAD",
    "Lung Squamous Cell Carcinoma": "LUSC",
    "Ovary Serous Cystadenocarcinoma": "OV",
    "Pancreatic Adenocarcinoma": "PAAD",
    "Prostate Adenocarcinoma": "PRAD",
    "Rectum Adenocarcinoma": "READ",
    "Skin Cutaneous Melanoma": "SKCM",
    "Stomach Adenocarcinoma": "STAD",
    "Testicular Germ Cell Tumor": "TGCT",
    "Thyroid Carcinoma": "THCA",
    "Uterine Corpus Endometrial Carcinoma": "UCEC",
}

def fetch_hpa(sym):
    url = f"https://www.proteinatlas.org/search/{urllib.parse.quote(sym)}?format=json"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            data = json.loads(r.read().decode("utf-8"))
    except Exception:
        return sym, None
    su = sym.upper()
    exact = [x for x in data if (x.get("Gene") or "").upper() == su]
    if not exact:
        exact = [x for x in data if su in [s.upper() for s in (x.get("Gene synonym") or [])]]
    if not exact:
        return sym, None
    x = exact[0]
    ensg = x.get("Ensembl") or ""
    fav, unfav, details = [], [], []
    for cname, code in NAME_TO_CODE.items():
        tcga = x.get(f"Cancer prognostics - {cname} (TCGA)") or {}
        if not tcga.get("is_prognostic"):
            continue
        val = x.get(f"Cancer prognostics - {cname} (validation)") or {}
        is_fav = 1 if "favorable" in (tcga.get("prognostic type") or "").lower() and "un" not in (tcga.get("prognostic type") or "").lower() else 0
        is_val = 1 if val.get("is_prognostic") else 0
        p_t = tcga.get("p_val") or ""
        p_v = val.get("p_val") or ""
        if is_fav:
            fav.append(code)
        else:
            unfav.append(code)
        details.append([code, is_fav, is_val, p_t, p_v])
    fav.sort()
    unfav.sort()
    details.sort(key=lambda r: (0 if r[1] else 1, r[0]))
    return sym, (ensg, fav, unfav, details)

def main():
    atlas = json.load(open(ATLAS_JSON, encoding="utf-8"))
    hpa = json.load(open(HPA_JSON, encoding="utf-8"))
    id2sym = {str(atlas["orf_id"][i]): atlas["symbol"][i] for i in range(len(atlas["symbol"]))}

    targets = []
    for oid, v in hpa.items():
        if (v[0] > 0 or v[1] > 0) and (len(v[4]) == 0 and len(v[5]) == 0):
            sym = id2sym.get(oid)
            if sym:
                targets.append((oid, sym))

    print(f"Backfilling {len(targets)} HPA entries...")
    sym_to_oids = {}
    for oid, sym in targets:
        sym_to_oids.setdefault(sym, []).append(oid)

    matched = 0
    populated = 0
    cleared_stale = 0
    ensg_added = 0
    with ThreadPoolExecutor(max_workers=10) as ex:
        futs = [ex.submit(fetch_hpa, sym) for sym in sym_to_oids]
        for i, fut in enumerate(as_completed(futs), 1):
            sym, res = fut.result()
            if res is None:
                continue
            matched += 1
            ensg, fav, unfav, details = res
            for oid in sym_to_oids[sym]:
                v = hpa[oid]
                if ensg and not v[7]:
                    v[7] = ensg
                    ensg_added += 1
                v[0] = len(fav)
                v[1] = len(unfav)
                v[4] = fav
                v[5] = unfav
                v[6] = details
                if fav or unfav:
                    populated += 1
                else:
                    cleared_stale += 1
            if i % 50 == 0:
                print(f"  progress: {i}/{len(sym_to_oids)} (matched={matched}, populated={populated}, cleared={cleared_stale})")

    with open(HPA_JSON, "w", encoding="utf-8") as f:
        json.dump(hpa, f, separators=(",", ":"))

    print(f"DONE: matched={matched}/{len(sym_to_oids)}, populated={populated}, cleared_stale={cleared_stale}, ensg_added={ensg_added}")
    for check in ["PARP1", "KEAP1", "IRF2", "CXCR4"]:
        for oid, sym in targets:
            if sym == check:
                print(f"  {check} ({oid}): {hpa[oid]}")

if __name__ == "__main__":
    main()
