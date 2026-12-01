# Decorators

The library exports one decorator, `@UnleashToggle()`.

## `@UnleashToggle(toggleName, context?)`

| Parameter | Type | Description |
| :--- | :--- | :--- |
| `toggleName` | `string` | Name of the feature toggle in Unleash. |
| `context` | `Context` | Optional Unleash context sent with the check. Fixed when the app starts. See [[Contexts|Contexts]]. |

Under the hood it does three things:

1. Stores `toggleName` as route metadata under `UNLEASH_TOGGLE_KEY`.
2. Stores `context` under `UNLEASH_TOGGLE_CONTEXT`.
3. Applies `UnleashGuard` with `@UseGuards()`.

`UnleashGuard` reads that metadata from the route handler and asks `UnleashClientProvider.isEnabled(toggleName, context)`. It returns the answer, so a disabled flag becomes a `403 Forbidden`.

## Pass a static context

```typescript
@Get('pro-dashboard')
@UnleashToggle('pro-dashboard', { properties: { plan: 'pro' } })
getProDashboard() {
  return { dashboard: 'pro' };
}
```

The object is created once, when the class is defined. It is the same for every request. Use it for values that belong to the route, not to the caller.

## Limits

### Use it on methods

The guard reads metadata from the handler only. A class-level decorator stores the name on the class, the guard never sees it, and the check runs without your toggle name. Put the decorator on each method instead:

```typescript
@Controller('beta')
export class BetaController {
  @Get('a')
  @UnleashToggle('beta-a')
  a() {}

  @Get('b')
  @UnleashToggle('beta-b')
  b() {}
}
```

To gate a whole controller behind one flag, write a small guard of your own. See [[Complex Examples|Complex-Examples]].

### The context is not per request

The decorator cannot read the request, so it cannot pass `userId` or the caller's plan. For per-user rollouts, call the provider from a service or a custom guard. See [[Contexts|Contexts]].

### Errors become 500

If the Unleash client throws while the guard evaluates a flag, the guard raises `UnexpectedUnleashException`. See [[Error Handling|Error-Handling]].

## Keep toggle names in one place

A typo in a toggle name looks like a disabled flag. Keep the names in a constant:

```typescript
export const Flags = {
  NEW_REPORT_ENGINE: 'new-report-engine',
  EXPRESS_CHECKOUT: 'express-checkout',
} as const;

@Get('new')
@UnleashToggle(Flags.NEW_REPORT_ENGINE)
getNewReport() {}
```

## Exported constants

| Constant | Value | Use |
| :--- | :--- | :--- |
| `UNLEASH_TOGGLE_KEY` | `'UnleashToggleName'` | Reading the toggle name with `Reflector` in your own guard. |
| `UNLEASH_TOGGLE_CONTEXT` | `'UnleashToggleContext'` | Reading the static context. |
| `UNLEASH_CLIENT_CONFIG` | `'UNLEASH_CLIENT_CONFIG'` | Injecting the module configuration. |
| `UNLEASH_CLIENT_MODULE_OPTIONS` | `'UNLEASH_CLIENT_MODULE_OPTIONS'` | Options token used by `forRootAsync`. |
