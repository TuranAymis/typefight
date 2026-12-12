@AGENTS.md

## Project identity

- GitHub project code: `TFIGHT`. Issue title: `[TFIGHT] [No] - Short task` (repo `TuranAymis/typefight`, GitHub Project "Otonom Yazılım Merkezi" #2, machine = Windows).
- Task tracking lives only in GitHub Projects and Issues; Trello and Notion are not used (old records are archived in `docs/PRODUCT_ANALYSIS.md`).
- Root rules (GitHub Projects flow, autonomous git flow, decision gates, dependency rule): the workspace root `CLAUDE.md` → `otonom-merkez/claude/ortak-kurallar.md`. This project's stricter rule applies: every new npm package needs approval (`AGENTS.md` §9).
- Merge safety: `deploy-staging.yml` runs on every push to `main` (staging D1 migrations + staging deploy) → PRs are not merged by the agent; the card goes to `Karar Bekliyor`.
- Public repository: no local paths, personal e-mail addresses or legal discussion in issues, PRs or files.
