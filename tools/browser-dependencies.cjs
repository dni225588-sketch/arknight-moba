'use strict';
// Shared by optional browser QA. Prefer the collaborator's project dependency;
// the desktop agent can reuse its bundled runtime without copying node_modules.
const path = require('node:path');
const os = require('node:os');
const candidates = ['playwright', path.join(os.homedir(), '.cache', 'codex-runtimes',
  'codex-primary-runtime', 'dependencies', 'node', 'node_modules', 'playwright')];
let api;
for (const name of candidates) {
  try { api = require(name); break; }
  catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
}
if (!api) throw Error('Browser QA requires Playwright. Install it as a project dev dependency, then run this check again.');
module.exports = api;
