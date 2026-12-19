# AI architecture: free to use, no maintainer inference bill

## Implemented
- Static web app + deterministic preflight and manual five-dimension rubric. No account or server.
- Optional browser-native Chrome Prompt API (Gemini Nano), with availability check after explicit user action, model download progress, cancellation, policy and permission gate, structured output validation, source-gated unknown scores, stale-result rejection, advisory display. It does not change manual scores. Inference stays on-device; model download is handled by the browser. The browser and user's device supply compute, storage and electricity. Unsupported devices get a normal fallback rather than silently calling a paid API.
- Copyable structured prompt: paste into an AI service of the user's choice if allowed by the organizer and the user has rights to share the material. Free usage quotas and privacy terms depend on provider. Manual review works without an AI service.

## Next adapters, in order
| Adapter | Maintainer inference cost | User requirements | Status |
|---|---|---|---|
| Browser Prompt API | None | Compatible desktop Chrome and sufficient hardware/storage | Experimental adapter implemented, not live-inference validated |
| WebLLM | None | Compatible WebGPU browser; downloadable model, RAM/VRAM/storage; model license | Candidate; assess smaller instruction model in benchmark |
| Ollama | None | User installs local runner and model; local network access / explicitly allowed origin | Candidate; desktop and advanced users, no remote server |
| Copy prompt | None | Optional free external account and quota, permission to share | Implemented |
| Hosted shared inference API | Potential metered costs, abuse and rate limits | Internet access | Not planned without guaranteed subsidy |

Do not put a shared API token into static JavaScript. No cloud billing account, proxy, anonymous public AI relay or automatic upload. Host only static files on GitHub Pages within its limits; do not host model weights there. GitHub Pages is free for public repositories but usage limits apply. All inference is optional. Not every device can run automated AI for free: compatibility, performance and first-time downloads constrain availability; a truly universal managed free model cannot be guaranteed.

## Benchmark before claiming quality
Use original synthetic or consented proposal/event fixtures (including strong, weak, near-neighbor, incomplete, non-English and misleading claims). Freeze same rubric and official source context. Compare browser model and WebLLM candidate against two independent human raters, measure rating agreement by dimension, actionability, unsupported claims, unknown handling, format conflicts, time and memory. Repeat on low-memory devices. Record model/quantization/version, not API brand alone. No third-party historical raw texts in public fixtures. No acceptance-prediction claims. Prototype JSON validator tests are not model quality tests.

## Primary references
- Chrome Prompt API: https://developer.chrome.com/docs/ai/prompt-api
- WebLLM: https://github.com/mlc-ai/web-llm
- WebLLM docs: https://webllm.mlc.ai/docs/user/get_started.html
- Ollama local runtime FAQ: https://docs.ollama.com/faq
- GitHub Pages limitations: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
