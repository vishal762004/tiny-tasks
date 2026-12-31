# Code style

- Use two spaces for indentation and UTF-8 with LF line endings.
- Use descriptive names and keep functions focused on one responsibility.
- Prefer early returns for invalid input and error states.
- Keep Firestore access inside service modules; keep route components focused on UI and interaction.
- Add comments to explain security boundaries, non-obvious business rules and important trade-offs. Do not comment obvious syntax.
- Keep queries bounded when the UI only needs a fixed number of records.
- Never treat browser-side validation as an authorization control. Enforce access in Firestore Security Rules.
- Do not log passwords, tokens, service-account data or private user content.
- Update tests and documentation whenever behavior or deployment configuration changes.
