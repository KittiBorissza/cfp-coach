# CFP Coach — v0.9

[Try CFP Coach](https://kittiborissza.github.io/cfp-coach/) · [Open the benchmark](https://kittiborissza.github.io/cfp-coach/benchmark.html) · [Stagefit](https://kittiborissza.github.io/Stagefit/)

I built this toolkit to answer two questions about a conference proposal. Does the draft meet the event’s published rules? Which claims still need an example from the speaker’s own work?

**Open source · Local-first · Technical speakers · MIT · Experimental local + cloud pilot**

## How the review works

Speaking opportunities are hard to navigate. CFP Coach separates actual event requirements, firsthand speaker evidence and unknowns so both humans and AI can review a draft without pretending to know what a programme committee will decide.

| Layer | Job |
| --- | --- |
| Rules | Check sourced constraints deterministically |
| Evidence | Record five independent rubric dimensions |
| AI | Optional local or cloud pilot review, only with policy permission |
| Benchmark | Compare model outputs, failures and agreement against consented fixtures |

**[Meet Stagefit, the speaker-facing MVP](https://github.com/KittiBorissza/Stagefit) · [AI architecture](AI_ARCHITECTURE.md) · [Benchmark](benchmark.html)**

Built by **[Kitti Borissza](https://kitti.borissza.com)**.


A free, local-first toolkit for technical speakers. Find a relevant event, check the submission rules, build an evidence-based proposal and prepare focused review questions. It does not predict acceptance or submit on your behalf.

## Run
Open `index.html` in a recent browser. No backend, account, API key, external JavaScript dependency, tracking or paid service is required for the manual workflow. For built-in AI, serve over HTTPS or localhost on a supported browser. Start with **Enter another event** or import an event list via Data. `example-event.json` is fictional and only demonstrates the import schema.

## Features
- Search imported event profiles; compare official theme, audience and programme evidence.
- Build a reusable draft and save named event-specific variants on the device.
- Five independent 0–3 rubric dimensions with explicit Unknown, anchored evidence notes and no aggregate.
- Source-dependent deterministic preflight (format, time, character limits, required fields). The source is manually supplied, not independently fetched or verified by the app.
- A prioritized local completeness checklist and claim/evidence notes.
- Optional copyable structured review prompt only after documenting an organizer policy permitting relevant AI assistance. Optional free on-device AI review (Chrome Prompt API or WebLLM on compatible WebGPU devices, English recommended) and copyable review prompt. Third-party AI services may charge or collect data. Manual and local adapters use no hosted model API; an optional authenticated Cloudflare pilot is separately configurable.
- Export private draft as JSON. Browser storage may be cleared or accessible to other users of the same browser profile; export regularly. No automatic transmission. Cloud mode explicitly sends the selected draft to Cloudflare.

## Development
Static HTML, vanilla JavaScript/CSS, optional Chrome/WebLLM adapters, embedded event data empty by design. The import format is an array of event objects, each with a unique id and name. Optional source-specific fields include city, country, start, deadline, cfpUrl, criteria, requirements, programme, programmeSource and policyEvidence. Use truthful event data with documented permission and verify dates/CFP rules.

## Method
The rubric has five separate evidence-anchored dimensions: event fit, audience value, firsthand credibility, differentiating angle, format and feasibility. Unknown is not a low score. Historical precedent is not current overlap. Do not equate draft readiness with accepted/rejected outcomes. Local checklist is deterministic and does not infer semantic quality. Strict constraints only produce conflicts when the user enters a source and exact restriction; the app does not validate the source itself. Character counting uses Unicode code points and may differ from organisers' form counters.

## Privacy and release boundary
No actual historical proposals, speaker identities, competitor source code, private event list, or private research results are bundled. Do not bundle third-party submissions or proprietary datasets without rights. The synthetic fixture uses example.org and is not real. External prompts are optional and should never contain material the user is not allowed to share.

## License and publication
MIT-licensed original application code and documentation; see LICENSE. No rights to third-party proposal text, event datasets or model weights are granted here.

## Test status
Node syntax and mocked DOM/logic tests passed on the private sibling build, including rubric integrity, preflight unknown/conflict statuses, Unicode counts, prompt gating, variant save/restore and historical fixtures. The public build was separately checked with synthetic fixture data and no private data. No live on-device model quality benchmark has been run yet; the execution environment lacked a working browser binary and GPU. The local adapter validates output structure, score bounds and missing-evidence gates; it never replaces manual scores. A browser without the API retains the manual workflow.

Run local rule tests with `node test.js` and AI output validator tests with `node test-ai.js`, and benchmark metric tests with `node test-benchmark.js`.


## Zero-maintainer-cost AI architecture

See [AI architecture](AI_ARCHITECTURE.md) for the trade-offs, fallback paths, and benchmark plan. The optional evaluator uses Chrome's built-in Gemini Nano Prompt API or a selected WebLLM model on compatible hardware. WebLLM code is loaded from a version-pinned CDN in a worker; model weights and WASM are downloaded from model hosts only after opting in. The manual workflow does not load them. No proposal is sent to a hosted model by this adapter. Confirm CFP AI policy and consent before using it. English is the initial tested-language target, not a proven language-quality claim. Outputs are suggestions, not factual verification, organizer scores or probability estimates.

## Model benchmark

Open [benchmark.html](benchmark.html) over HTTPS. Import a consented fixture following [example-benchmark.json](example-benchmark.json), choose models and run sequentially. Same prompt and rubric, no reference answers in the prompt. Download raw output, timing, failures and agreement metrics. Unknown coverage must be considered alongside MAE; qualitative actionability and claim fabrication require human review. Outputs are private unless you share them. No historical proposals or reference results in this repo. Model selection is not a quality ranking.


## Cloudflare Workers AI (optional pilot)

See [CLOUDFLARE.md](CLOUDFLARE.md) for deployment, free-plan verification and model benchmark protocol. Disabled by default; not a public shared inference relay. The application remains usable without an account. No paid fallback or embedded credentials. `node test-cloud.mjs` runs mocked safety/adapter tests (not an inference benchmark).


## Mini case study

- **Starting point:** Proposal review can conflate formatting rules, subjective quality and predictions about acceptance.
- **What I built:** Separate deterministic checks, independent evidence-anchored rubric dimensions and optional policy-gated AI review, supported by a benchmark interface.
- **Design rationale:** The separation makes unknowns and evidence explicit and lets reviewers compare approaches without claiming an acceptance probability.
