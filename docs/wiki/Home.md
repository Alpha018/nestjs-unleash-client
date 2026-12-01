# Welcome to the nestjs-unleash-client Wiki

**nestjs-unleash-client** connects a NestJS application to [Unleash](https://www.getunleash.io), the open source feature flag platform. It wraps the official `unleash-client` in a dynamic module, so you can switch routes on and off with a decorator or check a flag from any service.

## ✨ Key Features

- **Easy Integration**: A dynamic module with `forRoot` and `forRootAsync`, plus an optional global scope.
- **Route Toggles**: Protect a route with `@UnleashToggle('flag-name')`. A disabled flag answers `403 Forbidden`.
- **Injectable Client**: Inject `UnleashClientProvider` to check flags, read variants, and inspect toggle definitions.
- **Context Support**: Pass an Unleash context (user, properties, environment) from the decorator or from your own code.
- **Custom Strategies**: Register your own activation strategies through the `strategies` option.
- **Typed Exceptions**: Library errors extend `HttpException` and carry a `code` you can branch on.
- **Lifecycle Aware**: The client starts with the module and is destroyed on shutdown.

---

## 🏠 Overview

- [[Home|Home]]

## 🚀 Getting Started

- [[Installation|Installation]]
- [[Configuration|Configuration]]

## 🛠 Usage

- [[Basic Usage|Basic-Usage]]
- [[Decorators|Decorators]]
- [[Unleash Client Provider|Client-Provider]]
- [[Contexts|Contexts]]
- [[Custom Strategies|Custom-Strategies]]
- [[Error Handling|Error-Handling]]
- [[Testing|Testing]]
- [[Complex Examples|Complex-Examples]]

## 📚 Guides

- [[Upgrading to NestJS 12|Migrations]]

## 🫂 Community

- [[Contributing|Contributing]]

---

## Quick Links

* [GitHub Repository](https://github.com/Alpha018/nestjs-unleash-client)
* [NPM Package](https://www.npmjs.com/package/@alpha018/nestjs-unleash-client)
* [Unleash Node SDK documentation](https://docs.getunleash.io/reference/sdks/node)
