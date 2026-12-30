# GOF Atlas — External DB & Feature Notes

## 2026-12-30
- **Medscape Drug Interaction Checker** (`https://reference.medscape.com/drug-interactionchecker`): **Not integrated into the webpage** (kept here for future reference only). Reason: proprietary commercial site focused on clinical safety / adverse drug–drug interactions (PK/PD toxicity, CYP450, QT prolongation) rather than anticancer efficacy synergy; scraping/redistribution is inappropriate.
- **DrugComb** (`https://drugcomb.fimm.fi/`): Replaced with **DrugCombDB** (`http://drugcombdb.denglab.org/`) and **CDCDB** (`https://icc.ise.bgu.ac.il/medical_ai/CDCDB/`) due to `ERR_CONNECTION_REFUSED`.
- **BioGRID 5.0.264** (*Homo sapiens*): Downloaded and compiled into `data/bogo_sl.json` (`1,679` genes, `55.7 KB`) covering curated `Synthetic Lethality`, `Dosage Lethality`, `Synthetic Growth Defect`, and `Synthetic Rescue` interactions.
- **Live APIs**: `STRING v12` (PPI & co-expression `ascore`), `DGIdb v5` (GraphQL), `Open Targets Platform v4` (GraphQL `drugAndClinicalCandidates`).
