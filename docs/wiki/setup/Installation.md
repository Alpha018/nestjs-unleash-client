# Installation

## Prerequisites

- Node.js 22.12 or newer. NestJS 12 requires it.
- NestJS 12.
- A running Unleash server and a client API token. Create the token in the Unleash admin UI (API access) and give it access to the project and environment your application uses.

> **Coming from an older version?** The library now builds on NestJS 12, which changes the Node.js requirement and how Jest loads NestJS. See [[Upgrading to NestJS 12|Migrations]].

## Steps

1. Install the package with npm:

```bash
npm install @alpha018/nestjs-unleash-client
```

or yarn:

```bash
yarn add @alpha018/nestjs-unleash-client
```

The package brings `unleash-client` with it, so you do not install the SDK separately.

2. Keep the Unleash URL and token out of your source code. Environment variables are the usual choice:

```bash
UNLEASH_URL=http://localhost:4242/api/
UNLEASH_APP_NAME=my-nestjs-app
UNLEASH_API_TOKEN=<your client token>
```

3. Register the module. See [[Configuration|Configuration]].

## Run Unleash locally

If you do not have a server yet, the Unleash image and a Postgres database are enough to try the library:

```yaml
services:
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: unleash
      POSTGRES_PASSWORD: unleash
      POSTGRES_DB: unleash
  unleash:
    image: unleashorg/unleash-server:latest
    depends_on:
      - db
    ports:
      - "4242:4242"
    environment:
      DATABASE_URL: postgres://unleash:unleash@db/unleash
      DATABASE_SSL: "false"
```

Open `http://localhost:4242`, create a feature toggle, and generate a client token under API access.
