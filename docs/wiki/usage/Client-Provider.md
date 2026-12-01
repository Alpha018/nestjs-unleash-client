# Unleash Client Provider

`UnleashClientProvider` is an injectable wrapper around the Unleash SDK. Inject it wherever you need to read a flag.

```typescript
import { Injectable } from '@nestjs/common';
import { UnleashClientProvider } from '@alpha018/nestjs-unleash-client';

@Injectable()
export class PricingService {
  constructor(private readonly unleash: UnleashClientProvider) {}
}
```

## API

| Member | Returns | Description |
| :--- | :--- | :--- |
| `isEnabled(name, context?)` | `boolean` | Whether the flag is on for this context. Unknown flags return `false`. |
| `getFeatureToggleDefinition(name)` | `FeatureInterface \| undefined` | The raw definition of one toggle, with its strategies. |
| `unleashClient` | `Unleash` | The underlying SDK instance, for everything the wrapper does not cover. |

`unleashClient` is created in `onModuleInit`. Read it from request handlers and services, not from a constructor.

## Check a flag with context

```typescript
const enabled = this.unleash.isEnabled('volume-discount', {
  userId: user.id,
  properties: { country: user.country },
});
```

## Read a variant

Variants split users into groups that can carry a payload, which is how you run A/B tests.

```typescript
import { Injectable } from '@nestjs/common';
import { UnleashClientProvider } from '@alpha018/nestjs-unleash-client';

@Injectable()
export class CheckoutExperimentService {
  constructor(private readonly unleash: UnleashClientProvider) {}

  buttonLabel(userId: string): string {
    const variant = this.unleash.unleashClient.getVariant('checkout-button', { userId });

    if (!variant.enabled) {
      return 'Buy now';
    }
    return variant.payload?.value ?? 'Buy now';
  }
}
```

The same `userId` always lands in the same variant, so a user does not flip between versions.

## Use a fallback value

When Unleash is unreachable and no cached toggles exist yet, `isEnabled` answers `false`. If a flag should default to on, pass a fallback to the SDK method:

```typescript
const enabled = this.unleash.unleashClient.isEnabled('new-search', { userId }, true);
```

## Inspect your toggles

```typescript
@Get('flags')
listFlags() {
  return this.unleash.unleashClient
    .getFeatureToggleDefinitions()
    .map(({ name, enabled }) => ({ name, enabled }));
}
```

Keep a route like this behind your own authentication. It reveals what you are rolling out.

## Wait for the first sync

The SDK fetches toggles in the background. In the first moments after start, `isEnabled` can answer `false` only because nothing has loaded. `isSynchronized()` tells you when the data is in:

```typescript
@Injectable()
export class FlagsReadiness {
  constructor(private readonly unleash: UnleashClientProvider) {}

  get ready(): boolean {
    return this.unleash.unleashClient.isSynchronized();
  }
}
```

Combine this with a Nest health check so your orchestrator waits for the flags before sending traffic.

## React to changes

```typescript
this.unleash.unleashClient.on('changed', () => {
  this.logger.log('Feature toggles updated');
});
```

The provider already logs the SDK `error` and `warn` events through the Nest `Logger`. Other events, such as `ready`, `synchronized`, `changed`, and `impression`, are yours to subscribe to through `unleashClient`.
