# MVP scope

Follow the [three-PR finish plan](docs/PRODUCT_DECISIONS.md#mvp-finish-plan). Keep #31 to essential functionality, #32 to UI and mobile polish, and #33 to testing, security and bug fixes. Freeze features after #33 and defer new ideas until after launch unless the owner changes the plan.

# Preview before production

- Run a fresh `pnpm audit --audit-level=high` before pushing or deploying changes. Report high or critical findings immediately and resolve them before deployment.

- Deploy changes to a preview first. Verify the affected flows on desktop and mobile, then share the preview link and test results with the user before releasing to production.
- The current Cloudflare Worker and Render service are the public browsing preview. Passing CI on `main` updates that preview. Keep production promotion separate and wait for the user's approval.
- Continue development without a custom domain or Resend for now. Keep the public preview read-only. Use local or isolated test data for account and booking flows.
- If production is later connected to `main`, verify a separate preview before merging.
- Start feature branches from `dev` and target `dev` for feature PRs. Check the PR preview link and API target in the Actions summary. If the API fell back to dev, do not claim that backend changes were tested on the PR.
- Keep the writable dev site on its separate Render service and Neon database `laxiriir_dev`. Use only synthetic identities and test passwords. Never give this service the main database URL.
- Let GitHub Actions publish Cloudflare previews on the non-SPI account and Render deploy the backend after checks on `dev`. Verify both deployed the expected commit. Keep `render-dev.yaml` separate from the public Blueprint.
