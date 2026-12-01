# Contributing

Thank you for your interest in contributing to `nestjs-unleash-client`!

## Environment Setup

1. **Fork and clone the repository:**

   ```bash
   git clone https://github.com/<your-user>/nestjs-unleash-client.git
   cd nestjs-unleash-client
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

   Use Node.js 24 for development. Jest needs it to load NestJS 12.

3. **Create a branch** with a descriptive name, such as `feat/new-feature` or `fix/bug-fix`.

## Project Layout

| Path | Contents |
| :--- | :--- |
| `src/unleash/` | Module, guard, decorator, provider, interfaces, and constants. |
| `src/error/exceptions/` | `BaseException`, the error codes, and the Unleash exceptions. |
| `src/index.ts` | Public entry point. Everything exported here is part of the published API. |
| `test/` | End-to-end specs and the Jest e2e configuration. |
| `docs/wiki/` | The source of this wiki. |

## Running Tests

### Unit Tests

Specs live next to the code as `*.spec.ts`.

```bash
npm run test
```

Add a spec for every change. Mock `UnleashClientProvider` instead of reaching a real server.

### End-to-End Tests

```bash
npm run test:e2e
```

The e2e specs under `test/` use a minimal Nest application and do not need an Unleash server.

### Coverage

```bash
npm run test:cov
```

### Smoke Test

After a build, check that the compiled package loads and exports what it should:

```bash
npm run build
npm run smoke
```

## Local Unleash Server

To try the library against a real server, `docker-compose.yml` starts Unleash with Postgres. It reads its settings from a `.env` file with variables such as `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `UNLEASH_PORT`, and `DATABASE_URL`.

```bash
docker compose up -d
```

Keep `.env` out of commits.

## Pull Request Guidelines

1. **Open an issue first** for a new feature or a behavior change, so the idea can be discussed.
2. **Follow the code style.** The project uses Prettier and ESLint:

   ```bash
   npm run lint
   npm run format
   ```

3. **Add tests** for new behavior and bug fixes.
4. **Update the docs.** User facing changes belong in the README and in `docs/wiki/`.
5. **Write Conventional Commits.** The release tool reads them to choose the next version:
   - `fix:` publishes a patch release.
   - `feat:` publishes a minor release.
   - `feat!:` or a `BREAKING CHANGE:` footer publishes a major release.
   - `docs:`, `chore:`, and `ci:` do not publish a release.
6. **Open the pull request against `main`.**

The `pre-commit` hook runs `lint`, `format`, and `test`. Husky then stages everything with `git add .`, so check `git status` before you commit.

## Wiki

The wiki is written in `docs/wiki/`. Editing a page there and merging to `main` updates the GitHub wiki when the release workflow syncs it.

## Development Commands

- **Build**: `npm run build`
- **Lint**: `npm run lint`
- **Format**: `npm run format`
- **Unit tests**: `npm run test`
- **E2E tests**: `npm run test:e2e`
- **Smoke test**: `npm run smoke`
