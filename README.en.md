# Orbit Parte

[Español](README.md)

Paste a fictional Spanish HVAC field note. Review the unit, reported issue and outstanding work against the original excerpts. This temporary draft never authorizes repairs or updates service orders.

With Node 22.23.4 and Git, run `npm ci --omit=optional` for rules and `npm start` to serve http://127.0.0.1:4324. To compare with Qwen2.5-1.5B-Instruct Q4_K_M, stop the server and run `npm ci --include=optional`, `npm run model` and `node scripts/smoke.mjs` while online. The weights are about 1.12 GB. Restart with `npm start` and check model readiness.

Run `npm test` and `npm run check`. Install Chromium with `npx playwright install chromium` and run `npm run test:ui`. Use `npm run bench` for real measurements and `npm run verify:offline` for the isolated Linux check. Keep untraced measurements separately. CI covers rules and test doubles. It cannot certify model performance or offline operation.
