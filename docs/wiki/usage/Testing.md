# Testing

Tests should not talk to a real Unleash server. Replace `UnleashClientProvider` with a fake that answers from a map of flags, and the guard and your services work as in production.

## A reusable fake

```typescript
import { UnleashClientProvider } from '@alpha018/nestjs-unleash-client';

export function fakeUnleash(flags: Record<string, boolean> = {}) {
  return {
    provide: UnleashClientProvider,
    useValue: {
      isEnabled: jest.fn((name: string) => flags[name] ?? false),
      getFeatureToggleDefinition: jest.fn(),
      unleashClient: {
        getVariant: jest.fn(() => ({ name: 'disabled', enabled: false })),
        isSynchronized: jest.fn(() => true),
      },
    },
  };
}
```

The fake mirrors the members of the provider your code uses. Add the ones you need.

## Test a route behind `@UnleashToggle()`

Declare the controller and the fake in a testing module. The decorator's guard resolves `UnleashClientProvider` from there, so no real module and no network are involved.

```typescript
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { ReportsController } from './reports.controller';
import { fakeUnleash } from './fake-unleash';

describe('ReportsController', () => {
  let app: INestApplication;

  async function createApp(flags: Record<string, boolean>) {
    const moduleRef = await Test.createTestingModule({
      controllers: [ReportsController],
      providers: [fakeUnleash(flags)],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  }

  afterEach(() => app.close());

  it('serves the new report when the flag is on', async () => {
    await createApp({ 'new-report-engine': true });

    await request(app.getHttpServer()).get('/reports/new').expect(200);
  });

  it('answers 403 when the flag is off', async () => {
    await createApp({ 'new-report-engine': false });

    await request(app.getHttpServer()).get('/reports/new').expect(403);
  });
});
```

## Check the context the decorator sends

```typescript
it('sends the route context to Unleash', async () => {
  const unleash = fakeUnleash({ 'pro-dashboard': true });
  const moduleRef = await Test.createTestingModule({
    controllers: [DashboardController],
    providers: [unleash],
  }).compile();
  app = moduleRef.createNestApplication();
  await app.init();

  await request(app.getHttpServer()).get('/dashboard/pro').expect(200);

  expect(unleash.useValue.isEnabled).toHaveBeenCalledWith('pro-dashboard', {
    properties: { plan: 'pro' },
  });
});
```

## Test a service that injects the provider

```typescript
describe('CheckoutService', () => {
  async function build(flags: Record<string, boolean>) {
    const moduleRef = await Test.createTestingModule({
      providers: [CheckoutService, fakeUnleash(flags)],
    }).compile();

    return moduleRef.get(CheckoutService);
  }

  it('uses the express flow when the flag is on', async () => {
    const service = await build({ 'express-checkout': true });

    expect(service.flow('user-1')).toBe('express');
  });

  it('keeps the classic flow otherwise', async () => {
    const service = await build({});

    expect(service.flow('user-1')).toBe('classic');
  });
});
```

## Test the failure path

Make `isEnabled` throw to confirm the guard reports a `500`:

```typescript
it('answers 500 when the client fails', async () => {
  const unleash = fakeUnleash();
  unleash.useValue.isEnabled.mockImplementation(() => {
    throw new Error('client crashed');
  });

  const moduleRef = await Test.createTestingModule({
    controllers: [ReportsController],
    providers: [unleash],
  }).compile();
  app = moduleRef.createNestApplication();
  await app.init();

  await request(app.getHttpServer()).get('/reports/new').expect(500);
});
```

## Running Jest with NestJS 12

NestJS 12 ships as ES modules, and Jest loads them through `require(esm)`. Run the tests on Node.js 24.9 or newer, or start Jest with `NODE_OPTIONS=--experimental-vm-modules`. See [[Upgrading to NestJS 12|Migrations]].
