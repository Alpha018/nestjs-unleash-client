# Configuration

Import `UnleashClientModule` into your root `AppModule`. The module creates one Unleash client for the whole application and starts it when the module initializes.

## Synchronous Configuration

`forRoot` is enough for simple setups and for tests.

```typescript
import { Module } from '@nestjs/common';
import { UnleashClientModule } from '@alpha018/nestjs-unleash-client';

@Module({
  imports: [
    UnleashClientModule.forRoot({
      config: {
        url: 'http://localhost:4242/api/',
        appName: 'my-nestjs-app',
        customHeaders: { Authorization: '<your client token>' },
      },
      isGlobal: true,
    }),
  ],
})
export class AppModule {}
```

## Asynchronous Configuration

For real applications, read the settings from `ConfigService` with `forRootAsync`.

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UnleashClientModule } from '@alpha018/nestjs-unleash-client';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    UnleashClientModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        config: {
          url: configService.getOrThrow<string>('UNLEASH_URL'),
          appName: configService.getOrThrow<string>('UNLEASH_APP_NAME'),
          environment: configService.get<string>('NODE_ENV', 'development'),
          customHeaders: {
            Authorization: configService.getOrThrow<string>('UNLEASH_API_TOKEN'),
          },
        },
      }),
      isGlobal: true,
    }),
  ],
})
export class AppModule {}
```

## Why `isGlobal: true`

`@UnleashToggle()` attaches `UnleashGuard` to the route. Nest creates that guard inside the module that declares the controller, and the guard needs `UnleashClientProvider`. Making the module global means every controller can resolve it, and the whole application shares one client.

`forRoot` types `isGlobal` as required, so pass it explicitly. Without it, import the module in every module that has toggled routes, and each import creates its own client.

## Options Reference

| Option | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `config` | `UnleashConfig` | Yes | Passed to the Unleash SDK as is. See below. |
| `isGlobal` | `boolean` | `forRoot`: yes. `forRootAsync`: no | Registers the module globally. |
| `imports` | `ModuleMetadata['imports']` | No | `forRootAsync` only. Modules the factory needs. |
| `inject` | `any[]` | No | `forRootAsync` only. Providers passed to `useFactory`. |
| `useFactory` | `(...args) => { config } \| Promise<{ config }>` | Yes, for `forRootAsync` | Returns the same object `forRoot` takes, without `isGlobal`. |

### Unleash config (`config`)

Everything under `config` goes to the Unleash SDK. These are the options you will use most often. The [official SDK documentation](https://docs.getunleash.io/reference/sdks/node) is the full reference.

| Option | Type | Description |
| :--- | :--- | :--- |
| `url` | `string` | Unleash API URL. Required. |
| `appName` | `string` | Name of your application. Required. |
| `customHeaders` | `object` | Extra HTTP headers. Use `Authorization` for the client token. |
| `customHeadersFunction` | `() => Promise<object>` | Builds the headers on each request, for tokens that rotate. |
| `environment` | `string` | Environment sent to Unleash and exposed in the context. |
| `instanceId` | `string` | Identifier for this running instance. |
| `projectName` | `string` | Only fetch toggles from one project. |
| `namePrefix` | `string` | Only fetch toggles whose name starts with this prefix. |
| `tags` | `Array<{ name, value }>` | Only fetch toggles with these tags. |
| `refreshInterval` | `number` | Milliseconds between toggle refreshes. |
| `metricsInterval` | `number` | Milliseconds between metrics reports. |
| `disableMetrics` | `boolean` | Stop sending usage metrics. |
| `timeout` | `number` | HTTP request timeout in milliseconds. |
| `strategies` | `Strategy[]` | Custom activation strategies. See [[Custom Strategies|Custom-Strategies]]. |
| `bootstrap` | `object` | Initial toggle data, used before the first fetch or when the server is down. |
| `backupPath` | `string` | Directory where the SDK keeps a local copy of the toggles. |
| `disableAutoStart` | `boolean` | Do not start polling automatically. |

## What the module provides

| Export | Purpose |
| :--- | :--- |
| `UnleashClientProvider` | Injectable wrapper around the Unleash client. See [[Unleash Client Provider|Client-Provider]]. |
| `UNLEASH_CLIENT_CONFIG` | Injection token that holds the configuration you passed. |
| `Reflector` | Re-exported so the guard can read route metadata. |

## Lifecycle

- The Unleash client is created in `onModuleInit` of `UnleashClientProvider`.
- SDK `error` events are logged through the Nest `Logger` at error level, and `warn` events at warn level.
- The client is destroyed in `onModuleDestroy`. Call `app.enableShutdownHooks()` so a `SIGTERM` closes the client cleanly.
