import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  extractMcpUrlFromConfig,
  setMcpEndpointOverride,
  setDefaultMcpEndpoint,
  getMcpEndpoint,
} from '../src/core/config';

describe('config', () => {
  beforeEach(() => {
    setMcpEndpointOverride(undefined);
    setDefaultMcpEndpoint(undefined);
  });

  describe('extractMcpUrlFromConfig', () => {
    it('extracts mcpEndpoint from channels.dingtalk', () => {
      const cfg = {
        channels: {
          dingtalk: {
            mcpEndpoint: 'https://mcp-gw.dingtalk.com/server/abc',
          },
        },
      };
      expect(extractMcpUrlFromConfig(cfg)).toBe('https://mcp-gw.dingtalk.com/server/abc');
    });

    it('falls back to mcp_url legacy field', () => {
      const cfg = {
        channels: {
          dingtalk: {
            mcp_url: 'https://legacy.url/mcp',
          },
        },
      };
      expect(extractMcpUrlFromConfig(cfg)).toBe('https://legacy.url/mcp');
    });

    it('prefers mcpEndpoint over mcp_url', () => {
      const cfg = {
        channels: {
          dingtalk: {
            mcpEndpoint: 'https://primary.url',
            mcp_url: 'https://legacy.url',
          },
        },
      };
      expect(extractMcpUrlFromConfig(cfg)).toBe('https://primary.url');
    });

    it('returns undefined for missing config', () => {
      expect(extractMcpUrlFromConfig(null)).toBeUndefined();
      expect(extractMcpUrlFromConfig({})).toBeUndefined();
      expect(extractMcpUrlFromConfig({ channels: {} })).toBeUndefined();
      expect(extractMcpUrlFromConfig({ channels: { dingtalk: {} } })).toBeUndefined();
    });

    it('returns undefined for empty string', () => {
      const cfg = { channels: { dingtalk: { mcpEndpoint: '  ' } } };
      expect(extractMcpUrlFromConfig(cfg)).toBeUndefined();
    });
  });

  describe('getMcpEndpoint', () => {
    it('uses runtime override first', () => {
      setMcpEndpointOverride('https://override.url');
      setDefaultMcpEndpoint('https://default.url');
      expect(getMcpEndpoint()).toBe('https://override.url');
    });

    it('falls back to env variable', () => {
      const original = process.env.DINGTALK_DOC_MCP_URL;
      process.env.DINGTALK_DOC_MCP_URL = 'https://env.url';
      try {
        expect(getMcpEndpoint()).toBe('https://env.url');
      } finally {
        if (original === undefined) {
          delete process.env.DINGTALK_DOC_MCP_URL;
        } else {
          process.env.DINGTALK_DOC_MCP_URL = original;
        }
      }
    });

    it('falls back to default endpoint', () => {
      setDefaultMcpEndpoint('https://default.url');
      expect(getMcpEndpoint()).toBe('https://default.url');
    });

    it('throws when no endpoint configured', () => {
      expect(() => getMcpEndpoint()).toThrow('DingTalk Doc MCP endpoint not configured');
    });
  });
});
