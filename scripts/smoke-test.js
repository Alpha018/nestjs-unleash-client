'use strict';

const assert = require('assert');
const path = require('path');

const distPath = path.join(__dirname, '..', 'dist', 'index.js');

const EXPECTED_EXPORTS = [
  'UnleashClientProvider',
  'UnleashClientModule',
  'UnleashGuard',
  'UnleashToggle',
  'UNLEASH_TOGGLE_KEY',
  'UNLEASH_TOGGLE_CONTEXT',
  'UNLEASH_CLIENT_MODULE_OPTIONS',
  'UNLEASH_CLIENT_CONFIG',
  'BaseException',
  'UnleashException',
  'UnexpectedUnleashException',
  'StrategyMissingParameterException',
  'StrategyInvalidParameterException',
  'NotFoundUnleashException',
  'UnleashErrorCode',
];

const lib = require(distPath);

EXPECTED_EXPORTS.forEach((name) => {
  assert.ok(lib[name], `missing export from the published entry point: ${name}`);
});

assert.strictEqual(
  typeof lib.UnleashClientProvider,
  'function',
  'UnleashClientProvider should be a constructor',
);

console.log(
  `smoke test passed on Node ${process.versions.node} (${EXPECTED_EXPORTS.length} exports verified)`,
);
