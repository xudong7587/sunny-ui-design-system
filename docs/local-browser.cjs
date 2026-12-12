const path = require('node:path');
const os = require('node:os');

// Use the project's Playwright installation or the local Codex runtime. No network installs.
function dependency(name) {
  try { return require(name); } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    const runtime = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
    return require(path.join(runtime, name === 'playwright' ? 'playwright-core' : name));
  }
}
module.exports = {
  dependency, chromium: dependency('playwright').chromium,
  launchOptions: { headless:true, ...(process.env.SUNNY_CHROMIUM ? { executablePath:process.env.SUNNY_CHROMIUM } : {}) },
};
