# Contexts

An Unleash **context** is the information the SDK uses to decide whether a flag is on for a given caller. Strategies such as gradual rollout, user IDs, and constraints all read from it.

## Context fields

| Field | Type | Typical use |
| :--- | :--- | :--- |
| `userId` | `string` | Gradual rollout, `userWithId` strategy, stable variants. |
| `sessionId` | `string` | Rollout for anonymous visitors. |
| `remoteAddress` | `string` | IP based strategies. |
| `environment` | `string` | Overrides the environment from the configuration. |
| `appName` | `string` | Overrides the application name. |
| `currentTime` | `Date` | Time based constraints, and tests that need a fixed clock. |
| `properties` | `Record<string, string \| number>` | Anything else: tenant, plan, country, role. |

The `Context` type comes from `unleash-client`.

## Two ways to pass a context

### Static, from the decorator

```typescript
@Get('pro-dashboard')
@UnleashToggle('pro-dashboard', { properties: { plan: 'pro' } })
getProDashboard() {}
```

The object is built once and reused for every request. It suits values that describe the route.

### Dynamic, from the provider

```typescript
@Get('dashboard')
getDashboard(@Req() req: Request) {
  const enabled = this.unleash.isEnabled('new-dashboard', {
    userId: req.user.id,
    remoteAddress: req.ip,
    properties: { tenantId: req.user.tenantId, plan: req.user.plan },
  });

  return enabled ? this.newDashboard() : this.oldDashboard();
}
```

This is the form to use for rollouts by user or tenant. The decorator cannot read the request.

## Build the context in one place

Repeating the same mapping in every handler leads to drift. Write one function and reuse it:

```typescript
import { Context } from 'unleash-client';
import { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user?: { id: string; tenantId: string; plan: string };
}

export function toUnleashContext(req: AuthenticatedRequest): Context {
  return {
    userId: req.user?.id,
    remoteAddress: req.ip,
    properties: {
      tenantId: req.user?.tenantId,
      plan: req.user?.plan,
    },
  };
}
```

```typescript
this.unleash.isEnabled('new-dashboard', toUnleashContext(req));
```

Anonymous requests have no `userId`. A percentage rollout then falls back to the strategy's own rules, so decide what an anonymous caller should see.

## Match the context to the Unleash side

The names you send must match what you configured in Unleash:

- A **constraint** on `plan` only works if you send `properties.plan`.
- A **gradual rollout** with stickiness on `userId` only splits users if you send `userId`.
- A custom context field defined in Unleash is read from `properties`.

If a flag never turns on for the people you expect, compare the context you send with the constraints on the strategy before anything else.
