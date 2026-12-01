# Custom Strategies

Unleash ships strategies such as gradual rollout, user IDs, and IP lists. When none of them fits, write your own in code and register it with the client.

A custom strategy has two halves, and both must use the same name:

1. A class in your application that decides whether the flag is on.
2. A strategy of that name in Unleash, so you can attach it to a toggle in the admin UI.

## Write the strategy

Extend `Strategy` from `unleash-client` and implement `isEnabled`. This one turns a flag on for a list of plans:

```typescript
import { Strategy, Context } from 'unleash-client';

export class PlanStrategy extends Strategy {
  constructor() {
    super('planStrategy');
  }

  isEnabled(parameters: Record<string, unknown>, context: Context): boolean {
    const plan = context.properties?.plan;
    if (typeof plan !== 'string') {
      return false;
    }

    const allowed = String(parameters.plans ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);

    return allowed.includes(plan);
  }
}
```

## Register it

Pass an instance in the `strategies` option:

```typescript
UnleashClientModule.forRoot({
  config: {
    url: 'http://localhost:4242/api/',
    appName: 'my-nestjs-app',
    strategies: [new PlanStrategy()],
  },
  isGlobal: true,
});
```

The strategy class is created by you, outside Nest's container, so it cannot inject services. If it needs data, build it in `forRootAsync` and hand it to the constructor:

```typescript
UnleashClientModule.forRootAsync({
  imports: [TenantModule],
  inject: [TenantService],
  useFactory: (tenants: TenantService) => ({
    config: {
      url: process.env.UNLEASH_URL!,
      appName: 'my-nestjs-app',
      strategies: [new PlanStrategy(), new TenantAllowListStrategy(tenants)],
    },
  }),
  isGlobal: true,
});
```

## Create the strategy in Unleash

In the Unleash admin UI, open Strategies and create a custom strategy named `planStrategy` with one parameter, `plans`, of type list or string. Then add it to any toggle and set `plans` to `pro, enterprise`.

## Send the context it reads

The strategy above reads `context.properties.plan`, so every check needs to send it:

```typescript
this.unleash.isEnabled('advanced-exports', {
  userId: user.id,
  properties: { plan: user.plan },
});
```

See [[Contexts|Contexts]] for building that context in one place.

## Tips

- Return `false` when the context lacks the field you need. A missing value should not turn a flag on.
- Keep `isEnabled` fast and free of I/O. The SDK calls it on every check.
- Unit test the class directly. It has no Nest dependencies:

```typescript
describe('PlanStrategy', () => {
  const strategy = new PlanStrategy();

  it('enables the flag for a listed plan', () => {
    expect(strategy.isEnabled({ plans: 'pro, enterprise' }, { properties: { plan: 'pro' } })).toBe(true);
  });

  it('keeps the flag off for other plans', () => {
    expect(strategy.isEnabled({ plans: 'pro' }, { properties: { plan: 'free' } })).toBe(false);
  });

  it('keeps the flag off when the plan is missing', () => {
    expect(strategy.isEnabled({ plans: 'pro' }, {})).toBe(false);
  });
});
```
