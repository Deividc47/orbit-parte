# Orbit Parte

## Web pilot 1.0

[Try in English](https://orbit-parte-dc.vercel.app/?lang=en) · [Demo en español](https://orbit-parte-dc.vercel.app/?lang=es) · [Open in the Orbi Suite service case](https://orbi-suite-dc.vercel.app/tools/orbit-parte/?lang=en)

Review the source excerpts for the unit, issue and next action. Try the two-unit example to see when a note needs clarification. Web extraction uses rules. The optional AI engine runs locally.

Use fictional data. Each domain keeps its own results in the browser. To combine all six summaries and download the case as JSON, open the tool inside Orbi Suite.

Build with Node.js 22.23.4, `npm ci` and `npm run build:web`. Deploy only `dist-web/`. Run `npm test` to verify the rules. The guide below covers the full local installation.

<img src="docs/web-1-en.png" alt="Orbit Parte web pilot" width="340">

[![GitHub Actions](https://github.com/Deividc47/orbit-parte/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/Deividc47/orbit-parte/actions/workflows/check.yml) · [Español](README.md) · [Try the demo](#try-the-demo) · [Evaluation in Spanish](docs/aceptacion.md) · [Mobile view](docs/img/parte-movil.png)

**Local AI for HVAC service reports.** At the end of a visit, a technician pastes Spanish field notes and checks the equipment, reported fault and outstanding work. Each field highlights the exact words that support it, even without cell coverage.

![Orbit Parte compares rules and Qwen. Selecting pending work highlights “Queda revisar desagüe” in the original note.](docs/img/parte.png)

## What still needs doing?

> Queda revisar desagüe. Split de 12,000 BTU. Gotea por el frente. Se lavó el filtro.

The technician still needs to check the drain. The filter has already been washed. Remove the first sentence and the app requests review. Mention two units with one reported fault and it asks for separate notes. The technician makes the final decision.

Orbit Parte is a standalone Orbit module designed for field service in the Dominican Republic. After initial setup, inference runs on the technician’s machine without API keys or an external inference service.

## What the model added

Both methods processed the same [25 synthetic notes](eval/notes.json). A report counted as correct only if all three quotes and their exact positions matched the [independent answer key](eval/key.json). A second pass reversed the order.

| Method | Correct reports per pass | Complete notes sent for review | Improper drafts on 10 ambiguous cases | p95 latency |
| --- | ---: | ---: | ---: | ---: |
| Spanish rules | 2/25 | 23 | 0 | 0.18 ms |
| Local Qwen2.5 1.5B | **25/25** | **0** | **0** | **768 ms** |

The rules requested review on 23 cases that Qwen resolved. This measures coverage against this particular rule set. The interface still requests human review when the methods disagree.

The initial JSON phrase selector scored 11/25 on a different set, which then became development data. The fragment classifier was evaluated on a fresh, independently annotated set. The table shows results for that second set on an **Apple M1 Max with 64 GiB and Metal**. With networking blocked, accuracy held and p95 was 849 ms. Time saved on real visits remains unmeasured. [Method, resource use and limitations](docs/aceptacion.md)

## Try the demo

With Git, Node.js 22.23.4 and npm 10.9.9, start with the rules alone to skip the model download.

```sh
git clone https://github.com/Deividc47/orbit-parte.git
cd orbit-parte
npm ci --omit=optional
npm start
```

Open [127.0.0.1:4324](http://127.0.0.1:4324). **Modelo no disponible** is expected with this setup.

1. Choose **Visita completa** and **Preparar parte**. Select **Trabajo pendiente** to highlight “Queda revisar desagüe”.
2. Try **Sin pendiente** and **Dos equipos**. Check why each note requires review.
3. Edit the note during inference or select **Limpiar**. The app discards stale results.

### Enable Qwen

Stop the server. Connect once to install the runtime and prepare [Qwen2.5-1.5B-Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9). The [downloader](scripts/model.mjs) verifies file size and SHA-256 before storing 1.12 GB under `.models/`.

```sh
npm ci --include=optional
npm run model
node scripts/smoke.mjs
npm start
```

Wait for **Modelo listo** and repeat the visit. The runtime uses Metal on Apple Silicon and requests CPU elsewhere. A compatible `node-llama-cpp` binary is required. If the worker stops or exceeds 30 seconds, the rules remain available. Check the installation, restart the server and reload the tab to recover inference.

## How a report is built

| Stage | Engineering decision |
| --- | --- |
| [Segmentation](src/parts.mjs) | Preserve the original string and UTF-16 offsets. Keep quantities such as “12,000” intact. |
| [Rules](src/rules.mjs) and [model](src/engine.mjs) | Rules match Spanish service terms. A separate worker scores each fragment as equipment, incident, pending work or other with a fresh context per note. |
| [Validation](src/extract.mjs) | Require three distinct valid indices. Reconstruct quotes from the original and reject ambiguous assignments or completed work proposed as pending. |
| [Review](public/app.mjs) | Each selection highlights its source. A literal quote can still be misclassified, so the technician checks the draft. |

The [server](src/http.mjs) listens on `127.0.0.1`. **Norte** enables Parte, **Sur** enables several modules and **Este** disables Parte. Stop the current server before trying `node server.mjs sur` or `node server.mjs este`. Este returns 404. Changing installations invalidates existing tabs.

Use synthetic data, one unit per note and one phrase per fact. Limits are 1,200 UTF-16 code units and 24 fragments. Profiles simulate module selection. The pilot has no production authentication, keeps no history and never updates orders.

## A regression GitHub blocked

[Controlled pull request #1](https://github.com/Deividc47/orbit-parte/pull/1) removed a validation step. “Se cambió correa” (the belt was replaced) became pending work. [Three tests failed](https://github.com/Deividc47/orbit-parte/actions/runs/50697574705/job/156438807508) and GitHub blocked the merge. The pull request was closed without merging. The [baseline](https://github.com/Deividc47/orbit-parte/actions/runs/50697513434/job/156438622144) passed 25 tests and four Chromium journeys.

The [required GitHub Actions check](.github/workflows/check.yml) covers contracts, rules and desktop and mobile UI flows with a test double. After installation, run the same checks locally.

```sh
npm test
npm run check
npx playwright install chromium
npm run test:ui
```

### Evaluate with real weights

With the full installation and the demo stopped, run the live test and save the ordinary benchmark before repeating it under network isolation.

```sh
npm run test:live
npm run bench
cp runs/real.json runs/real-sin-traza.json
npm run verify:offline
```

Acceptance requires 22/25 correct reports on each pass, p95 at or below 8 seconds and zero improper drafts across ten controls. Verification uses `sandbox-exec` on macOS. The Linux path requires `unshare` and `strace` and awaits validation on Linux. Reports stay in `runs/` outside Git. The `check`, `bench` and `verify:offline` commands return `0` on success, `1` for a regression or missed threshold and `2` for incomplete evidence.
