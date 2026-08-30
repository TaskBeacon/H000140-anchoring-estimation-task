# Reproduce validation
Place canonical T000140 and H000140 repositories beside a shared runtime checkout named psyflow-web-task140. Runtime tested at4d866ff003f6d3dc5bca3409b2c73b53f622d884 (published origin/main, not a divergent working checkout). Install runtime dependencies there. T is needed only for canonical config byte equality; native schedule fixtures are versioned here.

From the workspace parent:
```
node psyflow-web-task140/node_modules/typescript/bin/tsc --noEmit -p H000140-anchoring-estimation-task/references/validation/tsconfig.scoped.json
node psyflow-web-task140/node_modules/vitest/vitest.mjs run --config H000140-anchoring-estimation-task/references/validation/vitest.config.mjs
```
The scoped config explicitly includes ALL current task source and owned TypeScript tests; runtime aliases target the same checkout. Vitest's filesystem allow covers the workspace, and its cache is outside H and shared node_modules. Scope does not hide owned errors; full graph14unrelated diagnostics remain documented in tsc-full-graph.log.

Browser: production Vite build of shared runner, select H000140 on own port4200. Full9item count, unchanged deadlines. Synthetic participant ID140; export actual reduced JSON/CSV and raw JSONL. Export data are artificial test responses, not participant measurements. Logs and files provide software evidence only, not physical timing or clinical validation.
