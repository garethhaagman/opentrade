# Live vs. sandbox mode switch

## The problem this solves

Deployments already carry their own `environment: sandbox | live` field (see [order-lifecycle.md](./order-lifecycle.md), [sandbox-environment.md](./sandbox-environment.md)), and that per-deployment model doesn't change here. What's missing without this doc: when the owner is looking at the web or mobile app, nothing tells them, loudly and unambiguously, whether the screen they're looking at and the actions they're about to take are happening against real money or fake money. A per-deployment badge buried in a table row is not enough given the cost of getting this wrong even once.

## The design: a global, session-level mode, not just a filter

The app has one prominent, always-visible mode switch (web: persistent header element; mobile: persistent header element, also enforced as a full-screen confirmation on app open if the last session was in live mode), with two states: **Live** and **Sandbox**. This is a *viewing and acting* context, not a data filter:

- In **Sandbox mode**, every screen (dashboard, strategy catalogue, deployment controls) shows and acts on sandbox deployments only. Any "create order", "deploy", "pause" action taken while in Sandbox mode is scoped to `environment: sandbox`, full stop, regardless of what a strategy's own config says.
- In **Live mode**, the equivalent screens show and act on live deployments only. **Entering Live mode itself requires re-authentication** (re-enter password or 2FA step, even with an existing valid session, see [../standards/auth.md](../standards/auth.md)) if more than a short idle window (e.g. 15 minutes) has passed since the last live-mode action, the same step-up pattern a banking app uses before a money-movement screen.
- There is no "both" or "all" mode. Seeing live and sandbox deployments side by side (useful for the divergence comparison in [sandbox-environment.md](./sandbox-environment.md)) is a distinct, explicitly-labeled comparison view, not the default or an easy accidental state, and that comparison view is read-only: no order/deployment action is reachable from it.

## Why not just a filter/badge

A filter that defaults to "show everything" or that's easy to toggle without friction is exactly the design that leads to clicking "pause" or "deploy" on the wrong row because the owner forgot which filter was active. Making live/sandbox a full modal context (the whole screen changes, not just a filter chip) means the owner's spatial/visual memory of "what does live mode look like" becomes a second line of defense beyond reading labels carefully, the same reasoning that leads banking apps to use a distinct visual theme for "real transfer" vs. a sandbox/demo account.

## Visual design requirement

Sandbox mode and live mode must be visually distinct in a way that doesn't rely on reading text: a persistent, high-contrast color treatment (e.g. a colored border/banner, consistently themed, see [../research/visualization.md](../research/visualization.md)'s broader color-convention guidance) that's visible in peripheral vision, not just a small label in a corner. Color alone isn't sufficient (accessibility), so pair it with a persistent text label ("LIVE — real money" / "SANDBOX — no real money") that never scrolls out of view.

## How this maps to the API

The mode switch is a client-side (web/mobile) concept layered over the existing per-deployment `environment` field and the existing scope separation between `orders:write` (live) and `orders:write:sandbox` (see [../standards/api/permissions.md](../standards/api/permissions.md)); it doesn't introduce a new API concept. What it changes is: the owner's session, once in Live mode, is the thing that's allowed to call live-scoped endpoints at all from the UI, implemented as a short-lived, re-confirmed client-side flag that's checked before rendering any live-mode action, not as a new server-side permission tier (the server-side permission model, owner session vs. scoped API key, is unchanged and already enforces the real security boundary; this is a UX safety layer on top of it, not a replacement for it).

## Mobile-specific consideration

Given the mobile app is explicitly a monitoring + control surface likely to be used quickly and in passing (see [../system_architecture/overview.md](../system_architecture/overview.md)), the step-up re-authentication requirement before Live mode actions matters even more there than on web: a phone is more likely to be picked up absentmindedly than a laptop mid-focused-session. Biometric re-auth (Face ID/Touch ID/fingerprint, wherever the platform and Better Auth's mobile integration supports it) is an acceptable substitute for a typed credential at this step, but the step itself is never skippable.
