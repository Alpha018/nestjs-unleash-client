# Upgrading to NestJS 12

The library now builds on NestJS 12. Its own API did not change: the module, `@UnleashToggle()`, `UnleashClientProvider`, and the exceptions work as before. What changes is the platform around them.

This guide applies to the first release built on NestJS 12 and to every release after it.

## What changed

| Area | Before | Now |
| :--- | :--- | :--- |
| NestJS packages | `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express` 11 | 12 |
| Node.js | The version NestJS 11 supported | 22.12 or newer, which NestJS 12 requires |
| Module format of NestJS | CommonJS | ES modules |
| Unleash SDK | `unleash-client` 6 | `unleash-client` 6, unchanged |

## Steps

1. Upgrade the NestJS packages of your application to 12. The library resolves `@nestjs/*` from its own dependencies, and mixing majors in one app breaks dependency injection.
2. Run on Node.js 22.12 or newer, in development, CI, and your container image.
3. Update the library:

```bash
npm install @alpha018/nestjs-unleash-client@latest
```

4. Adjust Jest if your tests import NestJS (see below).

No code changes are needed for `UnleashClientModule`, `@UnleashToggle()`, or `UnleashClientProvider`.

## Jest

NestJS 12 is published as ES modules, and Jest loads it through `require(esm)`. You have two options:

- Run the tests on Node.js 24.9 or newer.
- Start Jest with the experimental VM modules flag:

```json
{
  "scripts": {
    "test": "NODE_OPTIONS='--experimental-vm-modules' jest"
  }
}
```

If a suite fails with `Must use import to load ES Module: .../@nestjs/common/index.js`, this is the cause.

## Continuous integration

Run unit and end-to-end tests on Node.js 24, where Jest can load NestJS 12. If you must also support Node.js 22, add a separate job that builds the project and loads the compiled output, instead of running Jest there.

## Checking a build

A quick way to confirm the compiled package loads on your Node.js version:

```bash
node -e "console.log(Object.keys(require('@alpha018/nestjs-unleash-client')))"
```

It should list `UnleashClientModule`, `UnleashClientProvider`, `UnleashGuard`, and `UnleashToggle` among the exports.
