# UI E2E (Playwright)

Drives the real UI with a fake wallet (`src/lib/e2e/test-wallet-module.ts`, enabled by `NEXT_PUBLIC_E2E=true`) and every API call answered by `page.route()`. No API server or real wallet is needed.

```bash
npm run test:e2e        # starts its own dev server on port 3100
```

| Spec | Covers (QA scenario) |
|------|----------------------|
| `full-flow.spec.ts` | Wallet sign-in (1), escrow create + fund (2), seller delivery (3), buyer opens a dispute (4), admin split resolution (5) |
| `escrow-signing.spec.ts` | Release signing: approve, reject, expired XDR, wallet not connected |
| `post-job.spec.ts` | Posting a job with its scope at 390px, the budget minimum, and the locked edit form |
| `create-service.spec.ts` | Publishing a service with its package at 390px |

CI runs it on every pull request (`.github/workflows/e2e.yml`) and publishes a summary plus the HTML report as the `playwright-report` artifact.

If a dev server already runs on this checkout, Next's `.next/dev` lock stops the test server: stop it, or run the suite from a separate git worktree.

## Comparing a styling change

`visual/lifecycle.spec.ts` takes screenshots of the order, signing, payout, KYC, bank and settings screens at 1280px and 390px, in light and dark. Images depend on the machine, so they are not committed and CI skips the spec.

```bash
VISUAL=1 npx playwright test e2e/visual --update-snapshots   # on main
VISUAL=1 npx playwright test e2e/visual                      # on your branch
```

The second run fails for every screen that changed and writes the diff to `test-results/`.
