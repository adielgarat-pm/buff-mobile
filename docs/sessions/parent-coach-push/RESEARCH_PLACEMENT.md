# Push opt-in placement — research + recommendation (Phase 0)

> pkg/parent-coach-push. CC, 2026-12-16. Consulted: permission-priming literature (product-marketing/onboarding) + successful-app patterns + BUFF's own funnel data.

## The question
Push reaches ~4 of 118 parents. Where/when do we ask the parent for push so reach actually climbs?

## Audit — why reach is near-zero (production, 2026-12-16)
Two causes, both evidenced (not device topology — all 102 token-less parents have `last_seen_at`, i.e. they opened the app):
1. **Token mint fails ~65%.** `push_funnel_step` `get_token`: 15 error / 8 success. Cause: `getExpoPushTokenAsync()` called with no `projectId` on an EAS build → throws. **Fixed Phase 0** (`src/lib/pushTokens.ts`).
2. **The ask rarely reaches parents.** Most of the 118 onboarded before the current asks existed, and the only re-ask is a passive 7-day re-pop that needs the parent to open the app (100 are dormant 30d+).

Also found: the VAPID web-push bug is already fixed in code (`resolveVapidPublicKey` fallback); no web push subscriptions exist for parents anyway.

## What the research says (permission priming)
Consistent across Braze, OneSignal, Airship, CleverTap, and developer field reports:
- **Use a soft pre-prompt before the OS dialog** — the native dialog fires once; a decline is terminal (esp. iOS). (BUFF already does this: `PushPermissionPrePrompt`.)
- **Tie the ask to a specific benefit / completed action, not "stay engaged."** Contextual timing is reported to roughly triple opt-ins vs a first-launch prompt (vendor claim — directional).
- **Don't ask on first launch / before value is understood.** Cold prompts opt in <20% in one field report; Duolingo has been criticised for asking too early.
- **Persist the dismissal; don't re-nag; link to settings when denied.** (BUFF already does: `usePushPromptDismiss` + denial banner.)
- **Measure the soft-ask funnel separately** (shown → accepted → OS granted). (BUFF already does: `pushTelemetry`.)

## Finding: BUFF's placement is already best-practice — with one gap
Existing asks are well-built: soft pre-prompt, contextual slot after `first_task_complete` (`OnboardingRoutinePushAsk`), a fallback at onboarding Complete, a 7-day re-ask, a denial-recovery banner, and funnel telemetry. The gap is not the mechanism — it's that **no ask is tied to the single strongest recurring benefit moment: a kid win.** The onboarding asks are one-time; the re-pop is generic.

## Recommendation (built in Phase 0)
Keep everything, and **add a win-anchored re-ask**: on a winning-yesterday dashboard, offer the parent a heads-up on their kid's good days — *"Want a heads-up on the good days?"* This is the "tie the ask to the concrete benefit the notification delivers" principle applied to our best moment, and it doubles as the entry to the coach loop.

Implementation (collision-safe): a new `coach-optin` nudge in the existing Nudge Manager (one slot, one winner), priority 15 — below install (convert a web parent to the native app first, which also fixes their push reach) and above rate (reach beats a rating; push can only be asked while undecided). Reuses the tested `PushPermissionPrePrompt` + `usePushRegistration`; shares `usePushPromptDismiss`'s weekly clock so a parent asked at onboarding isn't re-asked within the week.

## Sources
- [Braze — What's a Push Primer?](https://www.braze.com/resources/articles/whats-a-push-primer)
- [OneSignal — Prompt for push permissions](https://documentation.onesignal.com/docs/en/prompt-for-push-permissions)
- [Airship — Getting the opt-in](https://www.airship.com/blog/mobile-app-marketing-how-to-series-getting-the-opt-in)
- [CleverTap — Register for push / push primer](https://docs.clevertap.com/docs/register-for-push)
- [Appcues — Mobile permission priming](https://www.appcues.com/blog/mobile-permission-priming)
- [ngrow.ai — Decoding Duolingo's push strategy](https://www.ngrow.ai/blog/decoding-duolingo-analyzing-the-effectiveness-of-their-push-notification-strategy)
- [DEV — When to ask for push notification permission (and when not to)](https://dev.to/pykero/when-to-ask-for-push-notification-permission-and-when-not-to-42a3)
