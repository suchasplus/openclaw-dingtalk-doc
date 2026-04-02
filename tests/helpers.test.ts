import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Type } from '@sinclair/typebox';
import { formatToolResult, formatToolError, registerDingtalkMcpTool } from '../src/tools/helpers';
import { setMcpEndpointOverride } from '../src/core/config';

describe('helpers', () => {
  describe('formatToolResult', () => {
    it('formats data as JSON text content', () => {
      const result = formatToolResult({ success: true, id: '123' });
      expect(result.content).toHaveLength(1);
      expect(result.content[0].type).toBe('text');
      expect(JSON.parse(result.content[0].text)).toEqual({ success: true, id: '123' });
      expect(result.details).toEqual({ success: true, id: '123' });
    });

    it('handles primitive values', () => {
      const result = formatToolResult('hello');
      expect(result.content[0].text).toBe('"hello"');
    });
  });

  describe('formatToolError', () => {
    it('formats Error object', () => {
      const result = formatToolError(new Error('something went wrong'));
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.error).toBe('something went wrong');
    });

    it('formats string error', () => {
      const result = formatToolError('bad request');
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.error).toBe('bad request');
    });

    it('includes context', () => {
      const result = formatToolError(new Error('fail'), { tool: 'create_document' });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.error).toBe('fail');
      expect(parsed.tool).toBe('create_document');
    });
  });

  describe('registerDingtalkMcpTool', () => {
    const TEST_ENDPOINT = 'https://test-mcp.example.com/mcp';

    beforeEach(() => {
      setMcpEndpointOverride(TEST_ENDPOINT);
    });

    afterEach(() => {
      setMcpEndpointOverride(undefined);
      vi.restoreAllMocks();
    });

    it('registers tool with correct name and schema', () => {
      const registeredTools: Array<{ name: string; description: string }> = [];
      const mockApi = {
        logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
        registerTool: vi.fn((tool: unknown) => {
          const t = tool as { name: string; description: string };
          registeredTools.push({ name: t.name, description: t.description });
        }),
      };

      const schema = Type.Object({
        name: Type.String({ description: 'Document name' }),
      });

      const result = registerDingtalkMcpTool(mockApi as any, {
        name: 'dingtalk_test_tool',
        mcpToolName: 'test_tool',
        label: 'DingTalk: Test Tool',
        description: 'A test tool',
        schema,
      });

      expect(result).toBe(true);
      expect(mockApi.registerTool).toHaveBeenCalledOnce();
      expect(registeredTools[0].name).toBe('dingtalk_test_tool');
      expect(registeredTools[0].description).toBe('A test tool');
    });

    it('calls MCP and returns result on execute', async () => {
      let registeredExecute: (toolCallId: string, params: any) => Promise<any>;
      const mockApi = {
        logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
        registerTool: vi.fn((tool: any) => {
          registeredExecute = tool.execute;
        }),
      };

      const mcpResponse = {
        jsonrpc: '2.0',
        id: 'tc-1',
        result: {
          content: [{ type: 'text', text: '{"success":true,"nodeId":"abc123"}' }],
        },
      };

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(mcpResponse), { status: 200 }),
      );

      registerDingtalkMcpTool(mockApi as any, {
        name: 'dingtalk_create_document',
        mcpToolName: 'create_document',
        label: 'DingTalk: Create Document',
        description: 'Create a document',
        schema: Type.Object({ name: Type.String() }),
      });

      const result = await registeredExecute!('tc-1', { name: 'Test Doc' });
      expect(result.content).toHaveLength(1);
      expect(result.content[0].type).toBe('text');
      expect(result.details).toEqual({ success: true, nodeId: 'abc123' });
    });

    it('returns error result on MCP failure', async () => {
      let registeredExecute: (toolCallId: string, params: any) => Promise<any>;
      const mockApi = {
        logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
        registerTool: vi.fn((tool: any) => {
          registeredExecute = tool.execute;
        }),
      };

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response('Server Error', { status: 500, statusText: 'Internal Server Error' }),
      );

      registerDingtalkMcpTool(mockApi as any, {
        name: 'dingtalk_create_document',
        mcpToolName: 'create_document',
        label: 'DingTalk: Create Document',
        description: 'Create a document',
        schema: Type.Object({ name: Type.String() }),
      });

      const result = await registeredExecute!('tc-2', { name: 'Test' });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.error).toContain('MCP HTTP 500');
    });

    it('runs validate before calling MCP', async () => {
      let registeredExecute: (toolCallId: string, params: any) => Promise<any>;
      const mockApi = {
        logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
        registerTool: vi.fn((tool: any) => {
          registeredExecute = tool.execute;
        }),
      };

      registerDingtalkMcpTool(mockApi as any, {
        name: 'dingtalk_test',
        mcpToolName: 'test',
        label: 'Test',
        description: 'Test',
        schema: Type.Object({ name: Type.String() }),
        validate: (params: any) => {
          if (!params.name) throw new Error('name is required');
        },
      });

      const fetchSpy = vi.spyOn(globalThis, 'fetch');

      const result = await registeredExecute!('tc-3', { name: '' });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.error).toBe('name is required');
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });
});
