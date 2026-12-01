# Error Handling

The library reports its own errors through exceptions that extend `HttpException`. Nest turns them into HTTP responses without extra work, and you can catch them with a standard exception filter.

## What the guard does when something fails

| Situation | Result |
| :--- | :--- |
| The flag is enabled | The request continues. |
| The flag is disabled, or unknown to Unleash | `403 Forbidden` with Nest's default body. |
| The client throws while the guard evaluates the flag | `UnexpectedUnleashException`, `500`. |

An unreachable Unleash server does not throw. The SDK keeps answering from the last toggles it loaded, or from `false` if it never loaded any. Connection problems show up as `error` and `warn` log lines from the provider.

## Exception hierarchy

All library exceptions extend `UnleashException`, which extends `BaseException`, which extends `HttpException`.

| Exception | `code` | Status | Message |
| :--- | :--- | :--- | :--- |
| `UnexpectedUnleashException` | `UNEXPECTED_UNLEASH_ERROR` | 500 | Unexpected error in Unleash Service |
| `StrategyMissingParameterException` | `STRATEGY_MISSING_PARAMETER` | 400 | Strategy parameter is missing |
| `StrategyInvalidParameterException` | `STRATEGY_INVALID_PARAMETER` | 400 | Strategy parameter is invalid |
| `NotFoundUnleashException` | `NOT_FOUND_UNLEASH_ERROR` | 404 | Not found feature in Unleash |

The guard raises only `UnexpectedUnleashException`. The other three are there for your own code, for example a custom strategy that validates its parameters, or a service that must fail when a toggle is not defined. The codes are also exported as the `UnleashErrorCode` enum.

## Response body

```json
{
  "message": "Unexpected error in Unleash Service",
  "code": "UNEXPECTED_UNLEASH_ERROR"
}
```

Clients can branch on `code` instead of parsing the message.

## Catch library errors in one place

```typescript
import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { Response } from 'express';
import { UnleashException } from '@alpha018/nestjs-unleash-client';

@Catch(UnleashException)
export class UnleashExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(UnleashExceptionFilter.name);

  catch(exception: UnleashException, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = exception.getStatus();

    this.logger.error(`Feature flag failure: ${exception.message}`, exception.stack);

    response.status(status).json({
      statusCode: status,
      ...(exception.getResponse() as object),
    });
  }
}
```

Register it globally in `main.ts`:

```typescript
app.useGlobalFilters(new UnleashExceptionFilter());
```

## Fail open or fail closed

When flag evaluation breaks, a route behind `@UnleashToggle()` answers `500`. That is the safe default for features that must not leak. For a flag that only enhances an existing page, you may prefer to keep serving the old behavior. Evaluate it yourself and decide:

```typescript
private isNewSearchEnabled(userId: string): boolean {
  try {
    return this.unleash.isEnabled('new-search', { userId });
  } catch (error) {
    this.logger.warn(`Could not evaluate new-search, using the old search: ${error}`);
    return false;
  }
}
```

## Make a missing flag loud

`isEnabled` returns `false` for a flag that does not exist, which hides typos. To catch them, check that your toggles exist once the SDK has loaded its data:

```typescript
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { UnleashClientProvider } from '@alpha018/nestjs-unleash-client';

const REQUIRED_FLAGS = ['new-report-engine', 'express-checkout'];

@Injectable()
export class FlagChecks implements OnApplicationBootstrap {
  private readonly logger = new Logger(FlagChecks.name);

  constructor(private readonly unleash: UnleashClientProvider) {}

  onApplicationBootstrap() {
    this.unleash.unleashClient.once('synchronized', () => {
      const missing = REQUIRED_FLAGS.filter(
        (name) => !this.unleash.getFeatureToggleDefinition(name),
      );

      if (missing.length > 0) {
        this.logger.warn(`Feature toggles not defined in Unleash: ${missing.join(', ')}`);
      }
    });
  }
}
```

Wait for the `synchronized` event first. Right after startup the SDK has not fetched anything, so every flag looks missing. A warning is enough here. If you prefer to stop the deploy, throw `NotFoundUnleashException` from your own startup check instead.
