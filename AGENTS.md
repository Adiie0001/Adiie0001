# 🤖 REPOSITORY AGENT GUIDE — `Adiie0001` (Public GitHub Profile)

## 1. Repository Purpose
Public GitHub profile repository for Aditya Maisuriya, featuring self-hosted language telemetry and dynamic calendar-accurate experience synchronization.

## 2. Key Files & Automation
- `README.md` — Public developer profile, project highlights, and career targeting.
- `.github/scripts/sync-profile.mjs` — Aggregates public repo byte stats via GitHub REST API (`repos` endpoint), renders self-hosted `assets/top-langs.svg` (zero fragile external stats cards), and updates the `<!-- EXP_START --> ... <!-- EXP_END -->` YOE block dynamically.
- `.github/workflows/profile-sync.yml` — Scheduled (`35 0 1 * *`, `15 1 * * 0`) + `workflow_dispatch` automation updating `README.md` and `assets/top-langs.svg`.

## 3. Non-Negotiable Invariants
- Never cite external fragile stat cards that break offline/402; keep `assets/top-langs.svg` self-hosted and deterministic.
- Never hardcode secrets or personal sensitive IDs (`this repository is Public`).
- **Human-Engineered Craftsmanship (Zero AI-Slop):** Maintain authentic, concise senior-engineer copy, visual telemetry, and automation free of generic template clichés or inflated claims.
- Verify JS syntax (`node --check .github/scripts/sync-profile.mjs`) before committing script updates, and sync commits across configured Git remotes.
