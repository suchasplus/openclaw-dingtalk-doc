import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

const CLI_PATH = join(import.meta.dirname, '..', 'bin', 'openclaw-dingtalk-doc.mjs');
const PLUGIN_ID = 'openclaw-dingtalk-doc';

describe('CLI install/uninstall', { timeout: 30_000 }, () => {
  let tempHome: string;
  let openclawDir: string;
  let configPath: string;

  beforeEach(() => {
    tempHome = join(tmpdir(), `openclaw-test-${Date.now()}`);
    openclawDir = join(tempHome, '.openclaw');
    configPath = join(openclawDir, 'openclaw.json');
    mkdirSync(join(openclawDir, 'extensions'), { recursive: true });
    writeFileSync(configPath, JSON.stringify({ plugins: {} }, null, 2));
  });

  afterEach(() => {
    if (existsSync(tempHome)) {
      rmSync(tempHome, { recursive: true, force: true });
    }
  });

  function runCli(command: string) {
    return execFileSync(process.execPath, [CLI_PATH, command], {
      env: { ...process.env, HOME: tempHome },
      encoding: 'utf8',
    });
  }

  it('shows usage without arguments', () => {
    const output = execFileSync(process.execPath, [CLI_PATH], { encoding: 'utf8' });
    expect(output).toContain('Usage:');
    expect(output).toContain('install');
    expect(output).toContain('uninstall');
  });

  it('install copies files to extensions dir', () => {
    const output = runCli('install');
    expect(output).toContain('Copied to');

    const installPath = join(openclawDir, 'extensions', PLUGIN_ID);
    expect(existsSync(join(installPath, 'package.json'))).toBe(true);
    expect(existsSync(join(installPath, 'dist', 'index.mjs'))).toBe(true);
    expect(existsSync(join(installPath, 'openclaw.plugin.json'))).toBe(true);
  });

  it('install updates openclaw.json', () => {
    runCli('install');

    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    expect(config.plugins.installs[PLUGIN_ID]).toBeDefined();
    expect(config.plugins.installs[PLUGIN_ID].source).toBe('path');
    expect(config.plugins.allow).toContain(PLUGIN_ID);
    expect(config.plugins.entries[PLUGIN_ID].enabled).toBe(true);
  });

  it('install is idempotent', () => {
    runCli('install');
    runCli('install');

    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    const allowCount = config.plugins.allow.filter((id: string) => id === PLUGIN_ID).length;
    expect(allowCount).toBe(1);
  });

  it('uninstall removes extension dir', () => {
    runCli('install');
    const installPath = join(openclawDir, 'extensions', PLUGIN_ID);
    expect(existsSync(installPath)).toBe(true);

    runCli('uninstall');
    expect(existsSync(installPath)).toBe(false);
  });

  it('uninstall cleans openclaw.json', () => {
    runCli('install');
    runCli('uninstall');

    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    expect(config.plugins.installs[PLUGIN_ID]).toBeUndefined();
    expect(config.plugins.allow).not.toContain(PLUGIN_ID);
    expect(config.plugins.entries[PLUGIN_ID]).toBeUndefined();
  });

  it('uninstall is safe when not installed', () => {
    const output = runCli('uninstall');
    expect(output).toContain('Done!');
  });
});
