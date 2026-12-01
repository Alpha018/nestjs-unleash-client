# Basic Usage

## Protecting a Route

Add `@UnleashToggle('flag-name')` to a handler. When the flag is on, the request goes through. When it is off, Nest answers `403 Forbidden`.

```typescript
import { Controller, Get } from '@nestjs/common';
import { UnleashToggle } from '@alpha018/nestjs-unleash-client';

@Controller('reports')
export class ReportsController {
  @Get('legacy')
  getLegacyReport() {
    // No decorator, always available
    return { version: 1 };
  }

  @Get('new')
  @UnleashToggle('new-report-engine')
  getNewReport() {
    // Only reachable while `new-report-engine` is enabled in Unleash
    return { version: 2 };
  }
}
```

The decorator applies `UnleashGuard` for you. There is no need to add `@UseGuards()`.

What a disabled flag returns:

```json
{ "message": "Forbidden resource", "error": "Forbidden", "statusCode": 403 }
```

## Checking a Flag in Code

Routes are not the only place to branch on a flag. Inject `UnleashClientProvider` into a service or controller:

```typescript
import { Controller, Get } from '@nestjs/common';
import { UnleashClientProvider } from '@alpha018/nestjs-unleash-client';

@Controller('checkout')
export class CheckoutController {
  constructor(private readonly unleash: UnleashClientProvider) {}

  @Get('summary')
  getSummary() {
    if (this.unleash.isEnabled('express-checkout')) {
      return { flow: 'express' };
    }
    return { flow: 'classic' };
  }
}
```

Use the decorator when a whole endpoint should disappear behind a flag. Use the provider when the same endpoint behaves differently, or when the answer depends on the user.

## Which One to Choose

| Situation | Use |
| :--- | :--- |
| Hide a new endpoint until it is ready | `@UnleashToggle()` |
| Same endpoint, two behaviors | `UnleashClientProvider.isEnabled()` |
| Decision depends on the current user or tenant | `UnleashClientProvider.isEnabled(name, context)`. See [[Contexts|Contexts]]. |
| A/B test with several variants | `unleashClient.getVariant()`. See [[Unleash Client Provider|Client-Provider]]. |

## Next Steps

- [[Decorators|Decorators]] explains what the decorator reads and its limits.
- [[Complex Examples|Complex-Examples]] shows rollouts, variants, and kill switches.
