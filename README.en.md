# Orbit Parte

[Español](README.md) · [Pilot results in Spanish](docs/aceptacion.md) · [Mobile view](docs/img/parte-movil.png)

**Turn Spanish HVAC field notes into a verifiable visit report.** A technician compares a rule-based draft with a local Qwen classifier. Selecting a field highlights the exact words in the original note. Once prepared, the app works without Internet access.

![Orbit Parte highlights the pending task in the note alongside both drafts](docs/img/parte.png)

## Try it in 90 seconds

Use Node.js 22.23.4, npm 10.9.9 and Git. To try the rules without downloading weights, run these commands at the repository root.

```sh
npm ci --omit=optional
npm start
```

Open [Orbit Parte on this machine](http://127.0.0.1:4324). The default profile is Norte. Rules remain available when the model is missing.

1. Choose **Visita completa** and **Preparar parte**. Select **Trabajo pendiente**. The note should highlight “Queda revisar desagüe”. The filter was already cleaned.
2. Choose **Sin pendiente** and run it again. The missing task calls for human review.
3. Try **Dos equipos**. The app asks for separate notes to avoid attributing a fault to the wrong unit.
4. Edit the note during inference. Stale results disappear. **Limpiar** clears the note and drafts.

## Compare with local AI

Stop the server. Connect once to install the runtime and download [Qwen2.5-1.5B-Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9). The 1.12 GB file is stored under `.models/`. The [loader](src/weights.mjs) checks file size and SHA-256. Normal startup uses the installed binary and weights.

```sh
npm ci --include=optional
npm run model
node scripts/smoke.mjs
npm start
```

Wait for **Modelo listo**. The runtime uses Metal on Apple Silicon and requests CPU elsewhere. A compatible `node-llama-cpp` binary is required. If inference stops, check the installation, restart the server and reload the tab. Each inference request has a 30-second timeout.

## How the pilot works

- The [server](src/http.mjs) binds to `127.0.0.1` and validates the company, origin and running instance. Run `node server.mjs sur` for a multi-module company or `node server.mjs este` to check the disabled module returns 404. Use one profile per process. Reload old tabs after restart.
- The [splitter](src/parts.mjs) preserves UTF-16 offsets and quantities such as “12,000”. Use one unit per note and one phrase per fact. Limits are 1,200 UTF-16 code units and 24 fragments.
- The [rules](src/rules.mjs) look for Spanish service terms. A separate [worker](src/engine.mjs) scores each phrase as equipment, incident, pending work or other. It selects three distinct indices or requests review. The API reconstructs the quotes directly from the input.
- Literal evidence establishes provenance. A quote can still be misclassified. Check the result even when both methods agree. The app uses synthetic examples, has no production authentication and keeps no history. It does not transmit notes externally, diagnose faults or update orders.

## Local result

On an Apple M1 Max, Qwen matched all three fields on **25/25 notes** in both passes, with a **768 ms p95**. The rules completed 2/25 and requested review for the other 23. Both methods abstained on all ten controls. This is a single synthetic sample. The [evaluation record](docs/aceptacion.md) describes the first iteration, controls and limits.

## Reproduce the evaluation

```sh
npm test
npm run check
npx playwright install chromium
npm run test:ui
```

The [CI workflow](.github/workflows/check.yml) covers contracts, rules and Chromium with a test double. For a real evaluation, use the full installation and stop the demo before measuring.

```sh
npm run test:live
npm run bench
cp runs/real.json runs/real-sin-traza.json
npm run verify:offline
```

The offline check repeats the benchmark and overwrites `runs/real.json`. On macOS it uses `sandbox-exec` with local controls. Linux requires `unshare`, enabled user and network namespaces and `strace`. Browser traffic is tested separately. Reports under `runs/` stay out of Git.

The `check`, `bench` and `verify:offline` commands return **0** on success, **1** for a regression or missed threshold, **2** for incomplete evidence. Acceptance requires 22 out of 25 complete reports on both passes, p95 at or below 8 seconds and zero improper drafts across ten control cases. See the [acceptance record](docs/aceptacion.md) for the measured hardware and limitations.
