# Engineering standards and reference projects

Tiny Tasks uses the following public engineering references as guidance. The project does not copy their application code; it adopts general practices appropriate to this React and Firebase codebase.

## React component quality

- [Primer React contribution guidelines](https://github.com/primer/react/blob/main/.github/instructions/typescript-react.instructions.md): use functional components and hooks consistently, keep components focused, and lint changed files.
- [eslint-plugin-react](https://github.com/jsx-eslint/eslint-plugin-react): use React-aware static analysis to catch common JSX and component mistakes when linting is added to the project toolchain.

## Maintainable JavaScript

- [Microsoft Code with Engineering Playbook — JavaScript and TypeScript reviews](https://github.com/microsoft/code-with-engineering-playbook/blob/main/docs/code-reviews/recipes/javascript-and-typescript.md): use consistent formatting, automated analysis and reviewable changes.
- [TypeScript & React Style Guide](https://github.com/gibbok/typescript-react-style-guide): organize code by responsibility, prefer focused functions and keep conventions consistent.

## Frontend security

- [JetBrains React web security guidance](https://github.com/JetBrains/skills/blob/main/security-best-practices/references/javascript-typescript-react-web-frontend-security.md): treat browser input as untrusted, never ship private credentials in frontend bundles, retain dependency lockfiles and avoid unsafe DOM sinks.

## Project rules

- Keep Firebase authorization in Firestore Security Rules; UI checks are not security boundaries.
- Keep Firestore reads bounded when the interface needs only a small recent subset.
- Keep environment-specific configuration out of committed local files.
- Prefer clear names and small functions over clever abstractions.
- Add comments for security boundaries, non-obvious behavior and operational constraints.
- Update tests, indexes and documentation together when data access changes.

The current project has no dedicated ESLint or Prettier dependency. Add automated linting and formatting in a separate reviewed change rather than silently changing the dependency lockfile without a successful install and verification run.
