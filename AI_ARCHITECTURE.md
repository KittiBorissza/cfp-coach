# AI architecture: free to use, no maintainer inference bill

## Implemented
- Static web app + deterministic preflight and manual five-dimension rubric. No account or server.
- Optional browser-native Chrome Prompt API (Gemini Nano), with availability check after explicit user action, model download progress, cancellation, policy and permission gate, structured output validation, source-gated unknown scores, stale-result rejection, advisory display. It does not change manual scores. Inference stays on-device; model download is handled by the browser. The browser and user's device supply compute, storage and electricity. Unsupported devices get a normal fallback rather than silently calling a paid API.
- Copyable structured prompt: paste into an AI service of the user's choice if allowed by the organizer and the user has rights to share the material. Free usage quotas and privacy terms depend on provider. Manual review works without an AI service.

## Adapters
| Adapter | Maintainer inference cost | User requirements | Status |
|---|---|---|---|
| Browser Prompt API | None | Compatible desktop Chrome and sufficient hardware/storage | Experimental adapter implemented, not live-inference validated |
| WebLLM | None | Compatible WebGPU browser; downloadable model, RAM/VRAM/storage; model license | Experimental adapter implemented; GPU inference not validated |
| Ollama | None | User installs local runner and model; local network access / explicitly allowed origin | Candidate; desktop and advanced users, no remote server |
| Copy prompt | None | Optional free external account and quota, permission to share | Implemented |
| Hosted shared inference API | Potential metered costs, abuse and rate limits | Internet access | Not planned without guaranteed subsidy |

Do not put a shared API token into static JavaScript. No cloud billing account, proxy, anonymous public AI relay or automatic upload. Host only static files on GitHub Pages within its limits; do not host model weights there. GitHub Pages is free for public repositories but usage limits apply. All inference is optional. Not every device can run automated AI for free: compatibility, performance and first-time downloads constrain availability; a truly universal managed free model cannot be guaranteed.

## Benchmark before claiming quality
Use original synthetic or consented proposal/event fixtures (including strong, weak, near-neighbor, incomplete, non-English and misleading claims). Freeze same rubric and official source context. Compare browser model and WebLLM candidate against two independent human raters, measure rating agreement by dimension, actionability, unsupported claims, unknown handling, format conflicts, time and memory. Repeat on low-memory devices. Record model/quantization/version, not API brand alone. No third-party historical raw texts in public fixtures. No acceptance-prediction claims. Prototype JSON validator tests are not model quality tests.

## WebLLM v0.8
Pinned WebLLM 0.2.79, 4-bit q4f32_1 variants: Qwen2.5 1.5B (estimated 1.89 GB VRAM), Qwen2.5 3B (2.89 GB), Llama 3.2 3B (2.95 GB), Phi 3.5 mini (5.48 GB); estimates from the pinned model configuration, not measured nor total device memory. Context 4096; lengthy inputs may fail rather than be truncated silently. Local worker is terminated on cancel or after review; downloaded artifacts may remain in browser cache. Library and model hosts receive download requests/metadata, not proposal data by design. The pinned CDN and model artifacts are still trusted third-party code/data; integrity and external hosting availability are not guaranteed. Model licenses are separate from MIT project code.

The benchmark runs the same shared prompt, structure and rubric, with 0 temperature and seed 42 for WebLLM (Chrome's underlying settings/model version may vary). Records setup latency, per-case review time, raw output/errors, valid case count, reference coverage, exact matches, MAE and unknown preservation. References are kept out of the model prompt. No automatic winner. The previous historical single-assessor scores are a provisional reference, not gold standard.

Status: runtime/fixture/metric logic tests only. No actual model inference was possible in the current environment (Chromium executable missing, no GPU device). No empirical performance or quality ranking claimed.

## Primary references
- Chrome Prompt API: https://developer.chrome.com/docs/ai/prompt-api
- WebLLM: https://github.com/mlc-ai/web-llm
- WebLLM docs: https://webllm.mlc.ai/docs/user/get_started.html
- Ollama local runtime FAQ: https://docs.ollama.com/faq
- GitHub Pages limitations: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits

## Cloudflare v0.9 gated pilot

Optional authenticated cloud adapter, three Cloudflare-hosted candidates. Free plan is a required deployment condition, not inferred automatically. See [CLOUDFLARE.md](CLOUDFLARE.md). No live deployment or benchmark results claimed. Local modes remain unchanged.
