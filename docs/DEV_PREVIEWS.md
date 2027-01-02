# Hosted development

Start feature branches from `dev` and open PRs into `dev`. Use synthetic data and
addresses ending in `@example.test`. These URLs are public. Never enter personal
data or reuse a real password.

| Target | Frontend | Backend |
| --- | --- | --- |
| Trusted PR into dev | Numbered Cloudflare Preview linked in the Actions job summary | Render PR instance when verified, otherwise the shared dev API |
| dev | [Writable test site](https://dev-laxiriir-expert.xxyzz.workers.dev) | Free Render service `laxiriir-dev`, using Neon `laxiriir_dev` |
| main | [Public browsing preview](https://laxiriir-expert.xxyzz.workers.dev) | Separate read-only API |

The dependency audit and validation must pass before GitHub Actions publishes
a preview. Forks and Dependabot run checks without deployment credentials.
For trusted repo PRs into dev, Actions applies the `render-preview` label.
Render needs GitHub App access to this repository to respond to the label.
The Actions summary identifies the actual API used. If Render was unavailable,
rerun CI after its preview is live to reconnect the frontend.

PR instances use the **same test database** as dev. Closing a PR removes its
temporary deployment, but test records remain. Render free services share
the workspace quota and can take time to wake up.

Keep Render's `render-dev.yaml` Blueprint sync manual. The service itself
tracks `dev` with **After CI Checks Pass**. Apply infrastructure changes
separately after reviewing the Render plan. Never put the public database
credentials in this Blueprint.

Before promoting changes, verify login, dashboards, and a booking on desktop
and mobile. Open a separate PR into `main` for review. Never promote a test
build by changing the public Worker's traffic or database.
