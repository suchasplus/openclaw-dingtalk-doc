import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

const CLI_PATH = join(import.meta.dirname, '..', 'bin', 'openclaw-dingtalk-doc.mjs');
const PLUGIN_ID = 'openclaw-dingtalk-doc';

describe('CLI', () => {
  it('shows usage without arguments', () => {
    const output = execFileSync(process.execPath, [CLI_PATH], { encoding: 'utf8' });
    expect(output).toContain('Usage:');
    expect(output).toContain('install');
    expect(output).toContain('uninstall');
  });

  it('shows version in usage', () => {
    const pkg = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8'));
    const output = execFileSync(process.execPath, [CLI_PATH], { encoding: 'utf8' });
    expect(output).toContain(pkg.version);
  });

  it('exits with code 1 for unknown commands', () => {
    try {
      execFileSync(process.execPath, [CLI_PATH, 'unknown'], { encoding: 'utf8' });
      expect.unreachable('should have thrown');
    } catch (err: any) {
      expect(err.status).toBe(1);
    }
  });
});

describe('CLI uninstall', { timeout: 30_000 }, () => {
  let tempHome: string;
  let openclawDir: string;
  let configPath: string;

  beforeEach(() => {
    tempHome = join(tmpdir(), `openclaw-test-${Date.now()}`);
    openclawDir = join(tempHome, '.openclaw');
    configPath = join(openclawDir, 'openclaw.json');
    mkdirSync(join(openclawDir, 'extensions', PLUGIN_ID), { recursive: true });

    // Simulate an installed plugin
    const config = {
      plugins: {
        allow: [PLUGIN_ID],
        entries: { [PLUGIN_ID]: { enabled: true } },
        installs: {
          [PLUGIN_ID]: {
            source: 'path',
            installPath: join(openclawDir, 'extensions', PLUGIN_ID),
            version: '0.2.0',
          },
        },
      },
    };
    writeFileSync(configPath, JSON.stringify(config, null, 2));
    writeFileSync(join(openclawDir, 'extensions', PLUGIN_ID, 'package.json'), '{}');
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
      // uninstall may fail on gateway restart (openclaw not available), capture stderr
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  }

  it('removes extension directory', () => {
    const installPath = join(openclawDir, 'extensions', PLUGIN_ID);
    expect(existsSync(installPath)).toBe(true);

    runCli('uninstall');
    expect(existsSync(installPath)).toBe(false);
  });

  it('cleans openclaw.json', () => {
    runCli('uninstall');

    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    expect(config.plugins.installs[PLUGIN_ID]).toBeUndefined();
    expect(config.plugins.allow).not.toContain(PLUGIN_ID);
    expect(config.plugins.entries[PLUGIN_ID]).toBeUndefined();
  });

  it('is safe when not installed', () => {
    // Remove the extension dir first
    rmSync(join(openclawDir, 'extensions', PLUGIN_ID), { recursive: true, force: true });
    // Reset config to empty
    writeFileSync(configPath, JSON.stringify({ plugins: {} }, null, 2));

    const output = runCli('uninstall');
    expect(output).toContain('Done!');
  });
});
