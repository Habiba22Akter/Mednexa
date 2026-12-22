## Mednexa server guidance

- Use the official MongoDB Node.js driver; do not add Mongoose.
- Keep API modules organized as model → service → controller → route, and reuse the existing validation, auth, and error-handling patterns.
- Protect private endpoints with `requireAuth` and the appropriate `requireRoles(...)` guard. Never allow public registration to assign the Admin role.
- Keep credentials in the server environment only. Never expose API keys or secrets through client variables or responses.
- Keep Stripe Checkout disabled unless a legitimately eligible account, supported currency, and webhook are configured. Never use fictional provider, patient, or payment data as real information.
- Update this directory's README when server setup, environment variables, endpoints, or operational workflows change.
- Run `npm run typecheck` and `npm run build` from this directory after server changes.
