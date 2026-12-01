# Complex Examples

This page collects patterns that go past a single `@UnleashToggle()`. Each one builds on [[Contexts|Contexts]] and [[Unleash Client Provider|Client-Provider]].

## Per-user rollout with your own guard

`@UnleashToggle()` cannot see the request, so it cannot split users. A guard of your own can. It builds the context from the request and also reads the decorator from the class, which closes the gap of the built-in one.

```typescript
import {
  applyDecorators,
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UnleashClientProvider } from '@alpha018/nestjs-unleash-client';

import { AuthenticatedRequest, toUnleashContext } from './unleash-context';

export const FEATURE_FLAG = 'app:feature-flag';

@Injectable()
export class FeatureFlagGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly unleash: UnleashClientProvider,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const flag = this.reflector.getAllAndOverride<string | undefined>(FEATURE_FLAG, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!flag) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return this.unleash.isEnabled(flag, toUnleashContext(request));
  }
}

export const FeatureFlag = (flag: string) =>
  applyDecorators(SetMetadata(FEATURE_FLAG, flag), UseGuards(FeatureFlagGuard));
```

Use it on a method, or on the whole controller:

```typescript
@FeatureFlag('beta-billing')
@Controller('billing')
export class BillingController {
  @Get('invoices')
  invoices() {}

  @Get('export')
  @FeatureFlag('billing-export') // The method flag wins over the class flag
  export() {}
}
```

Authentication must run before this guard, because the context needs `request.user`. Guards registered with `APP_GUARD` run before controller and route guards, so put your authentication guard there.

## Roll out by tenant

For a SaaS product, the unit of rollout is usually the tenant, not the user. Send the tenant as a property and set a constraint on it in Unleash:

```typescript
this.unleash.isEnabled('new-invoicing', {
  userId: user.id,
  properties: { tenantId: user.tenantId },
});
```

In Unleash, add a gradual rollout strategy with a constraint `tenantId IN [acme, globex]`. The flag opens for those tenants first, and you widen the list without a deploy.

## A/B test with variants

```typescript
@Controller('pricing')
export class PricingController {
  constructor(private readonly unleash: UnleashClientProvider) {}

  @Get()
  getPricing(@Req() req: AuthenticatedRequest) {
    const variant = this.unleash.unleashClient.getVariant('pricing-page', toUnleashContext(req));

    switch (variant.name) {
      case 'annual-first':
        return { layout: 'annual-first', highlight: 'annual' };
      case 'compact':
        return { layout: 'compact', highlight: 'monthly' };
      default:
        return { layout: 'default', highlight: 'monthly' };
    }
  }
}
```

Create the `annual-first` and `compact` variants on the toggle in Unleash and set the traffic split there. A user keeps the same variant between requests.

## Kill switch for a risky dependency

Wrap a call to a third party in a flag you can turn off during an incident, and fall back to a safe path:

```typescript
@Injectable()
export class RecommendationsService {
  private readonly logger = new Logger(RecommendationsService.name);

  constructor(
    private readonly unleash: UnleashClientProvider,
    private readonly mlService: MlRecommendationsClient,
    private readonly popular: PopularItemsRepository,
  ) {}

  async forUser(userId: string) {
    if (!this.unleash.isEnabled('ml-recommendations', { userId })) {
      return this.popular.top(10);
    }

    try {
      return await this.mlService.recommend(userId);
    } catch (error) {
      this.logger.warn(`ML recommendations failed, serving popular items: ${error}`);
      return this.popular.top(10);
    }
  }
}
```

The flag lets an operator stop the calls from the Unleash UI. The `catch` covers the failures you did not see coming.

## Shadow a new implementation

Before switching to a rewritten code path, run it next to the old one for a slice of traffic and compare the results. The caller still receives the old answer.

```typescript
async quote(input: QuoteInput, userId: string): Promise<Quote> {
  const current = await this.legacy.quote(input);

  if (this.unleash.isEnabled('quote-v2-shadow', { userId })) {
    // Not awaited on purpose: the shadow run must never slow down or break the response
    this.next
      .quote(input)
      .then((candidate) => {
        if (candidate.total !== current.total) {
          this.logger.warn(`Quote mismatch for ${userId}: ${current.total} vs ${candidate.total}`);
        }
      })
      .catch((error) => this.logger.warn(`Shadow quote failed: ${error}`));
  }

  return current;
}
```

Start the rollout at 1 percent, watch the mismatch logs, then raise it.

## Expose enabled flags to the frontend

Return the flags that matter for the current user, so a single page does not need its own Unleash client:

```typescript
@Controller('flags')
export class FlagsController {
  private static readonly PUBLIC_FLAGS = ['new-dashboard', 'dark-mode', 'express-checkout'];

  constructor(private readonly unleash: UnleashClientProvider) {}

  @Get()
  forCurrentUser(@Req() req: AuthenticatedRequest) {
    const context = toUnleashContext(req);

    return Object.fromEntries(
      FlagsController.PUBLIC_FLAGS.map((name) => [name, this.unleash.isEnabled(name, context)]),
    );
  }
}
```

Keep an explicit list. Never return every definition from the server, since flag names can reveal unreleased work.

## Combine with an authentication decorator

Toggles and authorization answer different questions. A route can need both: the caller must be signed in, and the feature must be on for them.

```typescript
@Get('beta-reports')
@Auth() // for example, from @alpha018/nestjs-firebase-auth
@UnleashToggle('beta-reports')
getBetaReports() {}
```

Register the authentication guard globally with `APP_GUARD` or check the order of the guards on the route. A request that fails authentication should be rejected before the flag decides anything.
