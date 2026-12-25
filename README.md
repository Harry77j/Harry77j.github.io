# Harry77j.github.io

Personal academic homepage and interactive **BOGO Proteome-Wide Gain-of-Function Perturbation Atlas** for **Kyeong Beom (Harry) Jo** (Ph.D. Student, McGill University & RI-MUHC, [Dae-Kyum Kim Lab](https://kimlab.us/)).

## Live Pages
- **Academic Home:** `https://harry77j.github.io/`
- **Interactive BOGO Story & Data Atlas:** `https://harry77j.github.io/publications/bogo/`

## Architecture
- Zero-build static site (`.nojekyll`, semantic HTML5, OKLCH CSS design system, modular ES6 JavaScript).
- Dual theme (`dark` slate-navy matching `github.com/Harry77j` banner / `light` warm editorial paper) and bilingual `EN | 한국어` toggle.
- Deterministic SVG `SimulationFigure` engine (`js/bogo-sim.js`) inspired by `joonanlab.github.io/publications/nocap-ai`.
- HiDPI Canvas interactive explorer (`js/bogo-explorer.js`) rendering all 14,506 ORFs × 16 drugs and 11,597 ForceAtlas2 network nodes preprocessed from `Additional_file3.xlsx` (`scripts/build_bogo_data.py`).

## Updating Data
```bash
python scripts/build_bogo_data.py
```
This regenerates `data/bogo_summary.json` and `data/bogo_atlas_full.json`.
