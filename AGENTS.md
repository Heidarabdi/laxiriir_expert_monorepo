# Preview before production

- Run a fresh `pnpm audit --audit-level=high` before pushing or deploying changes. Report high or critical findings immediately and resolve them before deployment.

- Deploy changes to a preview first. Verify the affected flows on desktop and mobile, then share the preview link and test results with the user before releasing to production.
- The current Cloudflare Worker and Render service are the public browsing preview. Passing CI on `main` updates that preview. Keep production promotion separate and wait for the user's approval.
- Continue development without a custom domain or Resend for now. Keep the public preview read-only. Use local or isolated test data for account and booking flows.
- If production is later connected to `main`, verify a separate preview before merging.
- Keep the writable hosted dev site on its separate Render service and Neon database `laxiriir_dev`. Use only synthetic identities and test passwords. Never give this service the main database URL. Deploy the Cloudflare dev frontend using `cf previews deploy` on the non-SPI account.
