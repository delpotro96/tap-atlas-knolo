# Tap Atlas | A letterboxed canvas tap trace reader
A museum kiosk reports row 1, column 1 when a visitor taps its top black bar. Did the input actually reach a tile? This small synthetic lab gives an agent three defensible answers: HIT, MISS, or ABSTAIN because the event and geometry do not describe the same frame.

## Try it
Open **trace-reader.html** directly (no web server, JavaScript library or internet). Choose one of 12 synthetic traces or click/tap the diagram. The example's board is a centered aspect-fit canvas, not a real device trace. An unknown unit, unsupported geometry, or stale layout is deliberately not guessed. On the diagram, a stale trace shows the *available* rectangle, not where the tap actually landed. The geometry uses half-open rectangles: left/top are included, right/bottom excluded. Grid coordinates are zero based.

For a terminal run, Node 20+:
- `node src/demo.mjs` prints all 12 trace decisions.
- `node --test src/atlas.test.mjs` checks the cases, an independent forward-projection oracle, pixel-density invariance, boundaries, and invalid input.
- `node tools/make-view.mjs` rebuilds the self-contained reader from the same fixtures and resolver.

## What Knolo proves
Three original notes live under `pack/`. Each is indexed in the local V5 Knowledge Image. For each query we start the official read-only MCP service on stdio, search the skills mount, assert the top rule matches, read that rule at the returned state root, export a caller-redacted receipt and use the official verify and cite commands. The pin identifies the bytes; it does **not** validate the truth of a geometry calculation. The independent forward oracle and test fixtures validate the separate geometric claims. No hosts are contacted when using the built evidence with installed dependencies. No Hub publish or online mount is involved.

**Portable replay** (Node 20+, Python 3.9+, network for the first dependency install only):
1. `npm ci --ignore-scripts --no-audit --no-fund`
2. `python3 tools/proof.py --replay evidence`
3. `python3 tools/proof.py --build atlas-rebuilt` (new empty destination, private temporary homes).
4. Compare `evidence/pins.json` with `atlas-rebuilt/pins.json`. Query receipt metadata is not a build hash. See `evidence/searches.json` and `*.verify.json` / `*.cite.json`.

You can also check one query directly:
```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify evidence/bars.receipt.json --pack evidence/atlas.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite evidence/bars.receipt.json --pack evidence/atlas.v5
```

## Limits & provenance
All 12 test inputs, 3 rules, code and visualization were created for this experiment by an AI assistant. No game source, account data, client projects, third-party images or logs were used. It is *not* an implementation of arbitrary CSS transforms, borders, CSS object-position, multi-layer overlapping targets, real browser event sampling or game-engine viewport transforms. CSS geometry and bitmap resolution are different concepts: context [Chrome for Developers](https://developer.chrome.com/docs/web-platform/html-in-canvas/concepts); local-package workflow [upstream guide](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md). No external text was copied into the rules.

## License and disclosure
Apache-2.0; see LICENSE. AI assistance: an OpenAI coding agent created the original synthetic fixtures, rule text, coordinate resolver, viewer and checks, and executed the reported Knolo replay and geometry tests. No human-only authorship or physical-device measurement is claimed. Third-party dependency packages are not bundled; the lock file pins their public npm distributions, and each retains its own license. This software is independent of the Knolo maintainers and is not an endorsement or certification by them.
