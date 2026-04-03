#!/usr/bin/env node

import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkgRoot = dirname(__dirname);
const pkg = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8'));

const PLUGIN_ID = 'openclaw-dingtalk-doc';
const OPENCLAW_DIR = process.env.OPENCLAW_STATE_DIR || join(process.env.HOME || homedir(), '.openclaw');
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

function install() {
  console.log(`Installing ${PLUGIN_ID} v${pkg.version} ...`);

  // 1. Copy package to ~/.openclaw/extensions/openclaw-dingtalk-doc/
  if (existsSync(INSTALL_PATH)) {
    rmSync(INSTALL_PATH, { recursive: true, force: true });
  }
  mkdirSync(INSTALL_PATH, { recursive: true });

  // Copy essential files
  const filesToCopy = ['package.json', 'openclaw.plugin.json', 'LICENSE', 'README.md', 'README.en.md'];
  for (const file of filesToCopy) {
    const src = join(pkgRoot, file);
    if (existsSync(src)) {
      cpSync(src, join(INSTALL_PATH, file));
    }
  }

  // Copy dist/
  const distSrc = join(pkgRoot, 'dist');
  if (existsSync(distSrc)) {
    cpSync(distSrc, join(INSTALL_PATH, 'dist'), { recursive: true });
  }

  // Install production dependencies in the target directory
  try {
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    execFileSync(npmCmd, ['install', '--omit=dev', '--no-package-lock'], {
      cwd: INSTALL_PATH,
      stdio: 'pipe',
    });
    console.log(`  Installed dependencies`);
  } catch (err) {
    // Fallback: copy node_modules from source if npm install fails
    const nmSrc = join(pkgRoot, 'node_modules');
    if (existsSync(nmSrc)) {
      cpSync(nmSrc, join(INSTALL_PATH, 'node_modules'), { recursive: true });
      console.log(`  Copied node_modules from source`);
    } else {
      console.error(`  Warning: Failed to install dependencies. Plugin may not work.`);
    }
  }

  console.log(`  Copied to ${INSTALL_PATH}`);

  // 2. Update openclaw.json
  let config = {};
  if (existsSync(CONFIG_PATH)) {
    try {
      config = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'));
    } catch {
      console.warn(`  Warning: Failed to parse ${CONFIG_PATH}, creating new config`);
    }
  }

  // plugins.installs
  if (!config.plugins) config.plugins = {};
  if (!config.plugins.installs) config.plugins.installs = {};
  config.plugins.installs[PLUGIN_ID] = {
    source: 'path',
    installPath: INSTALL_PATH,
    version: pkg.version,
    installedAt: new Date().toISOString(),
  };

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

  // tools.alsoAllow — ensure all dingtalk tools are allowed
  const DINGTALK_TOOLS = [
    'dingtalk_create_document',
    'dingtalk_get_document_content',
    'dingtalk_get_document_info',
    'dingtalk_update_document',
    'dingtalk_search_documents',
    'dingtalk_list_document_blocks',
    'dingtalk_insert_document_block',
    'dingtalk_update_document_block',
    'dingtalk_delete_document_block',
    'dingtalk_create_file',
    'dingtalk_create_folder',
    'dingtalk_list_nodes',
    'dingtalk_download_file',
    'dingtalk_get_file_upload_info',
    'dingtalk_commit_uploaded_file',
  ];
  if (!config.tools) config.tools = {};
  if (!config.tools.alsoAllow) config.tools.alsoAllow = [];
  for (const tool of DINGTALK_TOOLS) {
    if (!config.tools.alsoAllow.includes(tool)) {
      config.tools.alsoAllow.push(tool);
    }
  }

  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + '\n');
  console.log(`  Updated ${CONFIG_PATH}`);

  // 3. Try to restart gateway
  console.log('');
  try {
    const openclawCmd = getOpenclawCommand();
    const safeOpts = { stdio: 'inherit', cwd: homedir() };
    try {
      execFileSync(openclawCmd, ['gateway', 'install'], safeOpts);
    } catch {
      // Older versions may not support 'gateway install'
    }
    execFileSync(openclawCmd, ['gateway', 'restart'], safeOpts);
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

      // Remove dingtalk tools from tools.alsoAllow
      if (config.tools?.alsoAllow) {
        config.tools.alsoAllow = config.tools.alsoAllow.filter(t => !t.startsWith('dingtalk_'));
      }

      writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + '\n');
      console.log(`  Updated ${CONFIG_PATH}`);
    } catch {
      console.warn(`  Warning: Failed to update ${CONFIG_PATH}`);
    }
  }

  // 3. Try to restart gateway
  console.log('');
  try {
    const openclawCmd = getOpenclawCommand();
    execFileSync(openclawCmd, ['gateway', 'restart'], { stdio: 'inherit', cwd: homedir() });
    console.log('Done! Plugin uninstalled and OpenClaw restarted.');
  } catch {
    console.log('Done! Restart OpenClaw to apply:');
    console.log('  openclaw gateway restart');
  }
}
