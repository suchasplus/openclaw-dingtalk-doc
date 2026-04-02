import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { unwrapJsonRpcResult, callDingtalkMcpTool } from '../src/core/mcp-client';
import { setMcpEndpointOverride } from '../src/core/config';

describe('mcp-client', () => {
  describe('unwrapJsonRpcResult', () => {
    it('returns primitive values as-is', () => {
      expect(unwrapJsonRpcResult('hello')).toBe('hello');
      expect(unwrapJsonRpcResult(42)).toBe(42);
      expect(unwrapJsonRpcResult(null)).toBeNull();
      expect(unwrapJsonRpcResult(undefined)).toBeUndefined();
    });

    it('returns plain objects as-is', () => {
      const obj = { foo: 'bar' };
      expect(unwrapJsonRpcResult(obj)).toEqual({ foo: 'bar' });
    });

    it('unwraps JSON-RPC success envelope', () => {
      const envelope = { jsonrpc: '2.0', id: '1', result: { data: 'ok' } };
      expect(unwrapJsonRpcResult(envelope)).toEqual({ data: 'ok' });
    });

    it('throws on JSON-RPC error envelope', () => {
      const envelope = {
        jsonrpc: '2.0',
        id: '1',
        error: { code: -32600, message: 'Invalid request' },
      };
      expect(() => unwrapJsonRpcResult(envelope)).toThrow('Invalid request');
    });

    it('unwraps nested JSON-RPC envelopes', () => {
      const nested = {
        jsonrpc: '2.0',
        id: '1',
        result: {
          jsonrpc: '2.0',
          id: '2',
          result: { content: 'deep' },
        },
      };
      expect(unwrapJsonRpcResult(nested)).toEqual({ content: 'deep' });
    });

    it('unwraps bare { result: ... } wrapper', () => {
      const bare = { result: { data: 'wrapped' } };
      expect(unwrapJsonRpcResult(bare)).toEqual({ data: 'wrapped' });
    });
  });

  describe('callDingtalkMcpTool', () => {
    const TEST_ENDPOINT = 'https://test-mcp.example.com/mcp';

    beforeEach(() => {
      setMcpEndpointOverride(TEST_ENDPOINT);
    });

    afterEach(() => {
      setMcpEndpointOverride(undefined);
      vi.restoreAllMocks();
    });

    it('sends correct JSON-RPC request and parses response', async () => {
      const mockResponse = {
        jsonrpc: '2.0',
        id: 'call-1',
        result: {
          content: [{ type: 'text', text: '{"success": true}' }],
        },
      };

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await callDingtalkMcpTool('create_document', { name: 'Test' }, 'call-1');

      expect(fetch).toHaveBeenCalledOnce();
      const [url, init] = vi.mocked(fetch).mock.calls[0];
      expect(url).toBe(TEST_ENDPOINT);
      expect(init?.method).toBe('POST');

      const body = JSON.parse(init?.body as string);
      expect(body).toEqual({
        jsonrpc: '2.0',
        id: 'call-1',
        method: 'tools/call',
        params: {
          name: 'create_document',
          arguments: { name: 'Test' },
        },
      });

      expect(result).toEqual({
        content: [{ type: 'text', text: '{"success": true}' }],
      });
    });

    it('throws on HTTP error', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response('Internal Server Error', { status: 500, statusText: 'Internal Server Error' }),
      );

      await expect(
        callDingtalkMcpTool('create_document', { name: 'Test' }, 'call-2'),
      ).rejects.toThrow('MCP HTTP 500');
    });

    it('throws on MCP error response', async () => {
      const errorResp = {
        jsonrpc: '2.0',
        id: 'call-3',
        error: { code: -32601, message: 'Method not found' },
      };

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(errorResp), { status: 200 }),
      );

      await expect(
        callDingtalkMcpTool('nonexistent', {}, 'call-3'),
      ).rejects.toThrow('MCP error -32601: Method not found');
    });

    it('throws on non-JSON response', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response('<html>error</html>', { status: 200 }),
      );

      await expect(
        callDingtalkMcpTool('create_document', {}, 'call-4'),
      ).rejects.toThrow('MCP returned non-JSON');
    });
  });
});
