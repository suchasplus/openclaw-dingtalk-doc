import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { setMcpEndpointOverride } from '../src/core/config';
import { registerBlockTools } from '../src/tools/block/index';
import { registerListDocumentBlocksTool } from '../src/tools/block/list-document-blocks';
import { registerInsertDocumentBlockTool } from '../src/tools/block/insert-document-block';
import { registerUpdateDocumentBlockTool } from '../src/tools/block/update-document-block';
import { registerDeleteDocumentBlockTool } from '../src/tools/block/delete-document-block';

const TEST_ENDPOINT = 'https://test-mcp.example.com/mcp';

function createMockApi() {
  const tools = new Map<string, { execute: (id: string, params: any) => Promise<any> }>();
  return {
    logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
    registerTool: vi.fn((tool: any) => { tools.set(tool.name, tool); }),
    _tools: tools,
  };
}

function mockMcpResponse(result: unknown) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    new Response(JSON.stringify({ jsonrpc: '2.0', id: 'tc-1', result }), { status: 200 }),
  );
}

describe('block tools', () => {
  beforeEach(() => { setMcpEndpointOverride(TEST_ENDPOINT); });
  afterEach(() => { setMcpEndpointOverride(undefined); vi.restoreAllMocks(); });

  describe('registerBlockTools', () => {
    it('registers all 4 block tools', () => {
      const api = createMockApi();
      registerBlockTools(api as any);
      expect(api.registerTool).toHaveBeenCalledTimes(4);
      const names = api.registerTool.mock.calls.map((c: any) => c[0].name);
      expect(names).toContain('dingtalk_list_document_blocks');
      expect(names).toContain('dingtalk_insert_document_block');
      expect(names).toContain('dingtalk_update_document_block');
      expect(names).toContain('dingtalk_delete_document_block');
    });
  });

  describe('list_document_blocks', () => {
    it('sends correct params with range filter', async () => {
      const api = createMockApi();
      registerListDocumentBlocksTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true,"blocks":[],"totalCount":0}' }],
      });

      const tool = api._tools.get('dingtalk_list_document_blocks')!;
      await tool.execute('tc-1', { nodeId: 'doc1', startIndex: 0, endIndex: 5 });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.name).toBe('list_document_blocks');
      expect(body.params.arguments).toEqual({ nodeId: 'doc1', startIndex: 0, endIndex: 5 });
    });
  });

  describe('insert_document_block', () => {
    it('sends element with blockType', async () => {
      const api = createMockApi();
      registerInsertDocumentBlockTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true,"blockId":"blk1"}' }],
      });

      const tool = api._tools.get('dingtalk_insert_document_block')!;
      await tool.execute('tc-1', {
        nodeId: 'doc1',
        element: { blockType: 'paragraph', paragraph: { text: 'Hello' } },
        where: 'before',
        index: 2,
      });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.arguments.element.blockType).toBe('paragraph');
      expect(body.params.arguments.where).toBe('before');
    });
  });

  describe('update_document_block', () => {
    it('sends nodeId, blockId and element', async () => {
      const api = createMockApi();
      registerUpdateDocumentBlockTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true}' }],
      });

      const tool = api._tools.get('dingtalk_update_document_block')!;
      await tool.execute('tc-1', {
        nodeId: 'doc1',
        blockId: 'blk1',
        element: { blockType: 'heading', heading: { text: 'New Title', level: 1 } },
      });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.arguments.blockId).toBe('blk1');
      expect(body.params.arguments.element.heading.level).toBe(1);
    });
  });

  describe('delete_document_block', () => {
    it('sends nodeId and blockId', async () => {
      const api = createMockApi();
      registerDeleteDocumentBlockTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true,"blockId":"blk1"}' }],
      });

      const tool = api._tools.get('dingtalk_delete_document_block')!;
      await tool.execute('tc-1', { nodeId: 'doc1', blockId: 'blk1' });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.name).toBe('delete_document_block');
      expect(body.params.arguments).toEqual({ nodeId: 'doc1', blockId: 'blk1' });
    });
  });
});
