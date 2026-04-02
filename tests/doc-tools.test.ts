import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { setMcpEndpointOverride } from '../src/core/config';
import { registerDocTools } from '../src/tools/doc/index';
import { registerCreateDocumentTool } from '../src/tools/doc/create-document';
import { registerGetDocumentContentTool } from '../src/tools/doc/get-document-content';
import { registerGetDocumentInfoTool } from '../src/tools/doc/get-document-info';
import { registerUpdateDocumentTool } from '../src/tools/doc/update-document';
import { registerSearchDocumentsTool } from '../src/tools/doc/search-documents';

const TEST_ENDPOINT = 'https://test-mcp.example.com/mcp';

function createMockApi() {
  const tools = new Map<string, { execute: (id: string, params: any) => Promise<any> }>();
  return {
    logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
    registerTool: vi.fn((tool: any) => {
      tools.set(tool.name, tool);
    }),
    _tools: tools,
  };
}

function mockMcpResponse(result: unknown) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    new Response(
      JSON.stringify({ jsonrpc: '2.0', id: 'tc-1', result }),
      { status: 200 },
    ),
  );
}

describe('doc tools', () => {
  beforeEach(() => {
    setMcpEndpointOverride(TEST_ENDPOINT);
  });

  afterEach(() => {
    setMcpEndpointOverride(undefined);
    vi.restoreAllMocks();
  });

  describe('registerDocTools', () => {
    it('registers all 5 doc tools', () => {
      const api = createMockApi();
      registerDocTools(api as any);
      expect(api.registerTool).toHaveBeenCalledTimes(5);

      const names = api.registerTool.mock.calls.map((c: any) => c[0].name);
      expect(names).toContain('dingtalk_create_document');
      expect(names).toContain('dingtalk_get_document_content');
      expect(names).toContain('dingtalk_get_document_info');
      expect(names).toContain('dingtalk_update_document');
      expect(names).toContain('dingtalk_search_documents');
    });
  });

  describe('create_document', () => {
    it('registers with correct name', () => {
      const api = createMockApi();
      const result = registerCreateDocumentTool(api as any);
      expect(result).toBe(true);
      expect(api._tools.has('dingtalk_create_document')).toBe(true);
    });

    it('sends correct MCP params', async () => {
      const api = createMockApi();
      registerCreateDocumentTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true,"nodeId":"abc"}' }],
      });

      const tool = api._tools.get('dingtalk_create_document')!;
      await tool.execute('tc-1', { name: 'Test Doc', markdown: '# Hello' });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.name).toBe('create_document');
      expect(body.params.arguments).toEqual({ name: 'Test Doc', markdown: '# Hello' });
    });
  });

  describe('get_document_content', () => {
    it('registers and calls MCP correctly', async () => {
      const api = createMockApi();
      registerGetDocumentContentTool(api as any);
      expect(api._tools.has('dingtalk_get_document_content')).toBe(true);

      mockMcpResponse({
        content: [{ type: 'text', text: '{"title":"Doc","markdown":"# Content"}' }],
      });

      const tool = api._tools.get('dingtalk_get_document_content')!;
      const result = await tool.execute('tc-1', { nodeId: 'abc123' });
      expect(result.details).toEqual({ title: 'Doc', markdown: '# Content' });
    });
  });

  describe('get_document_info', () => {
    it('registers and calls MCP correctly', async () => {
      const api = createMockApi();
      registerGetDocumentInfoTool(api as any);
      expect(api._tools.has('dingtalk_get_document_info')).toBe(true);

      mockMcpResponse({
        content: [{ type: 'text', text: '{"name":"Report","nodeType":"file"}' }],
      });

      const tool = api._tools.get('dingtalk_get_document_info')!;
      const result = await tool.execute('tc-1', { nodeId: 'xyz789' });
      expect(result.details).toEqual({ name: 'Report', nodeType: 'file' });
    });
  });

  describe('update_document', () => {
    it('registers with correct name', () => {
      const api = createMockApi();
      registerUpdateDocumentTool(api as any);
      expect(api._tools.has('dingtalk_update_document')).toBe(true);
    });

    it('sends mode and markdown params', async () => {
      const api = createMockApi();
      registerUpdateDocumentTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true}' }],
      });

      const tool = api._tools.get('dingtalk_update_document')!;
      await tool.execute('tc-1', {
        nodeId: 'doc1',
        markdown: '## Updated',
        mode: 'append',
      });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.arguments).toEqual({
        nodeId: 'doc1',
        markdown: '## Updated',
        mode: 'append',
      });
    });

    it('sends index param in append mode', async () => {
      const api = createMockApi();
      registerUpdateDocumentTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true}' }],
      });

      const tool = api._tools.get('dingtalk_update_document')!;
      await tool.execute('tc-1', {
        nodeId: 'doc1',
        markdown: 'new block',
        mode: 'append',
        index: 3,
      });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.arguments.index).toBe(3);
    });
  });

  describe('search_documents', () => {
    it('registers with correct name', () => {
      const api = createMockApi();
      registerSearchDocumentsTool(api as any);
      expect(api._tools.has('dingtalk_search_documents')).toBe(true);
    });

    it('searches with keyword', async () => {
      const api = createMockApi();
      registerSearchDocumentsTool(api as any);

      const spy = mockMcpResponse({
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              documents: [{ nodeId: 'n1', name: 'Q3 Plan' }],
            }),
          },
        ],
      });

      const tool = api._tools.get('dingtalk_search_documents')!;
      const result = await tool.execute('tc-1', { keyword: 'Q3' });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.arguments).toEqual({ keyword: 'Q3' });
      expect(result.details.documents).toHaveLength(1);
    });

    it('returns recent docs when no keyword', async () => {
      const api = createMockApi();
      registerSearchDocumentsTool(api as any);

      mockMcpResponse({
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              documents: [{ nodeId: 'n2', name: 'Recent Doc' }],
            }),
          },
        ],
      });

      const tool = api._tools.get('dingtalk_search_documents')!;
      const result = await tool.execute('tc-1', {});
      expect(result.details.documents).toHaveLength(1);
    });
  });

  describe('error handling', () => {
    it('returns error result on MCP failure', async () => {
      const api = createMockApi();
      registerCreateDocumentTool(api as any);

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response('Server Error', { status: 500, statusText: 'Internal Server Error' }),
      );

      const tool = api._tools.get('dingtalk_create_document')!;
      const result = await tool.execute('tc-err', { name: 'Fail' });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.error).toContain('MCP HTTP 500');
    });

    it('returns error result on network failure', async () => {
      const api = createMockApi();
      registerGetDocumentContentTool(api as any);

      vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network timeout'));

      const tool = api._tools.get('dingtalk_get_document_content')!;
      const result = await tool.execute('tc-net', { nodeId: 'abc' });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.error).toBe('Network timeout');
    });
  });
});
