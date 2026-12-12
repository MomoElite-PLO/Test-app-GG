# Parallel workflow
1. Merge architecture PR only after validation. Create integration/next from approved main.
2. Branch each task from the same approved baseline, e.g. feature/weapons-workbench, feature/map-districts, feature/vehicles-handling. Own only assigned lane and scoped assets.
3. PRs target integration/next. Integrator reviews diffs, contracts and tests; merges sequentially and retests. Sync later branches as needed; never force push shared branches.
4. Combined integration -> main PR requires owner approval. Deploy only main. Use separate worktrees and preview ports if agents run locally together.
5. Configure main branch protection/ruleset with required PRs and checks when available; Markdown rules do not enforce this. Do not enable paid services.
6. Roll back via revert, not rewriting history.
