#!/usr/bin/env node

import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkgRoot = dirname(__dirname);
const pkg = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8'));

const PLUGIN_ID = 'openclaw-dingtalk-doc';
const PACKAGE_NAME = 'openclaw-dingtalk-doc';
const OPENCLAW_DIR = join(process.env.HOME || homedir(), '.openclaw');
const EXTENSIONS_DIR = join(OPENCLAW_DIR, 'extensions');
const INSTALL_PATH = join(EXTENSIONS_DIR, PLUGIN_ID);
const CONFIG_PATH = join(OPENCLAW_DIR, 'openclaw.json');

const command = process.argv[2];

if (command === 'install') {
  install();
} else if (command === 'uninstall') {
  uninstall();
} else {
  console.log(`openclaw-dingtalk-doc v${pkg.version}`);
  console.log('');
  console.log('Usage:');
  console.log('  openclaw-dingtalk-doc install     Install plugin into OpenClaw');
  console.log('  openclaw-dingtalk-doc uninstall    Remove plugin from OpenClaw');
  process.exit(command ? 1 : 0);
}

function getOpenclawCommand() {
  return process.platform === 'win32' ? 'openclaw.cmd' : 'openclaw';
}

function runCommand(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf8', stdio: 'pipe' });
}

function runCommandInherit(cmd, args) {
  execFileSync(cmd, args, { stdio: 'inherit' });
}

function getOpenclawVersion() {
  try {
    const output = runCommand(getOpenclawCommand(), ['--version']);
    const lines = output.split('\n').map(l => l.trim()).filter(Boolean);
    const lastLine = lines[lines.length - 1];
    const match = lastLine ? lastLine.match(/(?:OpenClaw\s+)?(\d+\.\d+\.\d+)/) : null;
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function compareVersions(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

// OpenClaw >= 2026.3.7 supports local tarball install via `openclaw plugins install <tarball>`
const LOCAL_PACK_MIN_VERSION = '2026.3.7';

function install() {
  const openclawCmd = getOpenclawCommand();

  // 1. Check openclaw is available
  const version = getOpenclawVersion();
  if (!version) {
    console.error('Error: OpenClaw is not installed or not in PATH.');
    console.error('Please install OpenClaw first: https://openclaw.com');
    process.exit(1);
  }

  if (compareVersions(version, '2026.3.22') < 0) {
    console.error(`Error: OpenClaw >= 2026.3.22 required, found ${version}. Please upgrade.`);
    process.exit(1);
  }

  console.log(`Installing ${PLUGIN_ID} v${pkg.version} (OpenClaw ${version}) ...`);

  // 2. Install plugin via openclaw CLI
  const useLocalPack = compareVersions(version, LOCAL_PACK_MIN_VERSION) >= 0;

  if (useLocalPack) {
    // Pack the npm package locally, then install via openclaw plugins install <tarball>
    const tmpDir = mkdtempSync(join(tmpdir(), 'openclaw-dingtalk-doc-'));
    try {
      const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
      const packOutput = runCommand(npmCmd, ['pack', `${PACKAGE_NAME}@${pkg.version}`, '--pack-destination', tmpDir]);
      const tarballName = packOutput.split('\n').pop().trim();
      const tarballPath = join(tmpDir, tarballName);

      console.log(`  Installing plugin from local package...`);
      runCommandInherit(openclawCmd, ['plugins', 'install', tarballPath]);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  } else {
    console.log(`  Installing plugin from npm...`);
    runCommandInherit(openclawCmd, ['plugins', 'install', `${PACKAGE_NAME}@${pkg.version}`]);
  }

  // 3. Update openclaw.json - ensure plugin is allowed and enabled
  if (existsSync(CONFIG_PATH)) {
    try {
      const config = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'));

      if (!config.plugins) config.plugins = {};

      // plugins.allow
      if (!config.plugins.allow) config.plugins.allow = [];
      if (!config.plugins.allow.includes(PLUGIN_ID)) {
        config.plugins.allow.push(PLUGIN_ID);
      }

      // plugins.entries
      if (!config.plugins.entries) config.plugins.entries = {};
      if (!config.plugins.entries[PLUGIN_ID]) {
        config.plugins.entries[PLUGIN_ID] = { enabled: true };
      } else {
        config.plugins.entries[PLUGIN_ID].enabled = true;
      }

      writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + '\n');
      console.log(`  Updated ${CONFIG_PATH}`);
    } catch {
      console.error(`  Warning: Failed to update ${CONFIG_PATH}`);
    }
  }

  // 4. Restart gateway
  console.log('');
  try {
    try {
      runCommandInherit(openclawCmd, ['gateway', 'install']);
    } catch {
      // Older versions may not support 'gateway install'
    }
    runCommandInherit(openclawCmd, ['gateway', 'restart']);
    console.log('Done! Plugin installed and OpenClaw restarted.');
  } catch {
    console.log('Done! Restart OpenClaw to load the plugin:');
    console.log('  openclaw gateway restart');
  }
}

function uninstall() {
  console.log(`Uninstalling ${PLUGIN_ID} ...`);

  // 1. Remove extension directory
  if (existsSync(INSTALL_PATH)) {
    rmSync(INSTALL_PATH, { recursive: true, force: true });
    console.log(`  Removed ${INSTALL_PATH}`);
  }

  // 2. Update openclaw.json
  if (existsSync(CONFIG_PATH)) {
    try {
      const config = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'));

      if (config.plugins?.installs?.[PLUGIN_ID]) {
        delete config.plugins.installs[PLUGIN_ID];
      }
      if (config.plugins?.allow) {
        config.plugins.allow = config.plugins.allow.filter(id => id !== PLUGIN_ID);
      }
      if (config.plugins?.entries?.[PLUGIN_ID]) {
        delete config.plugins.entries[PLUGIN_ID];
      }

      writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + '\n');
      console.log(`  Updated ${CONFIG_PATH}`);
    } catch {
      console.error(`  Warning: Failed to update ${CONFIG_PATH}`);
    }
  }

  // 3. Restart gateway
  console.log('');
  try {
    const openclawCmd = getOpenclawCommand();
    runCommandInherit(openclawCmd, ['gateway', 'restart']);
    console.log('Done! Plugin uninstalled and OpenClaw restarted.');
  } catch {
    console.log('Done! Restart OpenClaw to apply:');
    console.log('  openclaw gateway restart');
  }
}
