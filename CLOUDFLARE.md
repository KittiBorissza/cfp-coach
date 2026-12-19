# Cloudflare Workers AI — zero-cost gated pilot (v0.9)

## Status
Code-ready and tested with mocked inference. **Not deployed until the account owner signs in, verifies Workers Free, sets a pilot secret and enables the gate.** No live provider responses yet, no empirical model rankings.

## Hard cost boundary
Use a dedicated **Workers Free** account. Cloudflare says the shared 10,000 Neurons/day quota resets at 00:00 UTC and further usage fails on Free. Never upgrade to Workers Paid, enable paid AI Gateway credits, or select a paid-only model. This Worker has no paid fallback and does not retry quota errors. The `FREE_PLAN_CONFIRMED` variable is a manual deployment interlock, not a billing API or proof of plan status. If the account is ever upgraded, disable the worker BEFORE upgrading; code does not prevent invoices on a paid account. Do not rely on rate limits to enforce billing. The free quota is shared with any other Workers AI activity on the account.

## Deploy
1. Sign in at https://dash.cloudflare.com/ and verify account plan is Workers Free; check billing/subscriptions, no paid inference product or credits. Use a separate Free account if already on Workers Paid.
2. Install official Wrangler 4.36+; authenticate locally with `npx wrangler login`. Select the specific Free account (set CLOUDFLARE_ACCOUNT_ID outside source). Never put credentials in the repo.
3. Deploy disabled configuration: `npx wrangler deploy --config wrangler.jsonc`. The AI and rate limit bindings are required; if missing, the endpoint fails closed.
4. Set a random high-entropy secret of at least 32 characters: `npx wrangler secret put PILOT_TOKEN --config wrangler.jsonc`. Do not commit the value or share it publicly. Keep FREE_PLAN_CONFIRMED=no unless plan was verified.
5. Update the deployed variable FREE_PLAN_CONFIRMED=yes only on that verified Free account. Keep `wrangler.jsonc` default off in source. Verify the deployment URL; test with the fictional fixture first.
6. In CFP Coach or benchmark.html, enter the Worker URL and pilot key, select model(s), and explicitly consent to sending draft/event text to Cloudflare. Credentials are in memory only. Browser export does not include them.

## Access / privacy
Pilot requires a secret, fixed HTTPS workers.dev endpoint, allowed origin, bounded JSON request, consent, server-side model allowlist, max 1600 output tokens, 12 requests/minute per IP/location (approximate, NOT global), disabled Worker observability, no server-side storage of prompts/results. Only model response/usage returned, no external tools, no paid fallback. The origin allowlist isn't authentication; the pilot key is not a public API key. Don't share it publicly. A future anonymous public launch needs Turnstile verification and quota-abuse protection; the public local mode remains free in the meantime. Cloudflare receives the proposal/event brief, not the reference scores, and the selected model pages identify zero data retention; check current provider policy and applicable permission before submitting. Private historical data is not in this repo.

## Benchmark protocol
Same 16 original proposals (private fixture) and v0.8 prompt/rubric; three cloud candidates: Gemma 4 26B, GLM 4.7 Flash, GPT-OSS 20B. 48 maximum requests, sequential, no automatic retries, stop on auth/quota/paid-plan errors. JSON mode plus identical appended schema for each cloud model; schema validated client-side. Temperature 0, seed 42 (best effort), max 1600 tokens. Record actual response, usage when provided, valid completion, MAE, unknown handling, runtime; inspect actionability and claims manually. Compare against previous single-assessor reference without sending it to the model. Quota verification and fictional smoke test precede real benchmark. No live measurements yet.

## References
- https://developers.cloudflare.com/workers-ai/platform/pricing/
- https://developers.cloudflare.com/workers-ai/platform/errors/
- https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/
- https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/
- https://developers.cloudflare.com/workers-ai/models/gpt-oss-20b/
