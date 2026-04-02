/**
 * Phase 5: 集成测试
 * 验证插件加载、全部工具注册、端到端 MCP 调用
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { setMcpEndpointOverride } from '../src/core/config';

const TEST_ENDPOINT = 'https://test-mcp.example.com/mcp';

function createMockApi() {
  const tools = new Map<string, { name: string; execute: (id: string, params: any) => Promise<any> }>();
  const eventHandlers = new Map<string, Function[]>();
  return {
    config: { channels: { dingtalk: { mcpEndpoint: TEST_ENDPOINT } } },
    logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
    registerTool: vi.fn((tool: any, _opts?: any) => {
      tools.set(tool.name, tool);
    }),
    on: vi.fn((event: string, handler: Function) => {
      if (!eventHandlers.has(event)) eventHandlers.set(event, []);
      eventHandlers.get(event)!.push(handler);
    }),
    _tools: tools,
    _eventHandlers: eventHandlers,
  };
}

describe('plugin integration', () => {
  beforeEach(() => { setMcpEndpointOverride(TEST_ENDPOINT); });
  afterEach(() => { setMcpEndpointOverride(undefined); vi.restoreAllMocks(); });

  it('registers all 15 tools when plugin.register() is called', async () => {
    const plugin = (await import('../index')).default;
    const api = createMockApi();
    plugin.register(api as any);

    expect(api.registerTool).toHaveBeenCalledTimes(15);

    const toolNames = [...api._tools.keys()].sort();
    expect(toolNames).toEqual([
      'dingtalk_commit_uploaded_file',
      'dingtalk_create_document',
      'dingtalk_create_file',
      'dingtalk_create_folder',
      'dingtalk_delete_document_block',
      'dingtalk_download_file',
      'dingtalk_get_document_content',
      'dingtalk_get_document_info',
      'dingtalk_get_file_upload_info',
      'dingtalk_insert_document_block',
      'dingtalk_list_document_blocks',
      'dingtalk_list_nodes',
      'dingtalk_search_documents',
      'dingtalk_update_document',
      'dingtalk_update_document_block',
    ]);
  });

  it('registers before_tool_call and after_tool_call hooks', async () => {
    const plugin = (await import('../index')).default;
    const api = createMockApi();
    plugin.register(api as any);

    expect(api.on).toHaveBeenCalledWith('before_tool_call', expect.any(Function));
    expect(api.on).toHaveBeenCalledWith('after_tool_call', expect.any(Function));
  });

  it('before_tool_call hook logs dingtalk_ prefixed calls', async () => {
    const plugin = (await import('../index')).default;
    const api = createMockApi();
    plugin.register(api as any);

    const beforeHandlers = api._eventHandlers.get('before_tool_call')!;
    expect(beforeHandlers.length).toBeGreaterThan(0);

    // dingtalk_ prefixed - should log
    beforeHandlers[0]({ toolName: 'dingtalk_create_document', params: { name: 'Test' } });
    expect(api.logger.info).toHaveBeenCalled();

    api.logger.info.mockClear();

    // non-dingtalk_ prefixed - should not log
    beforeHandlers[0]({ toolName: 'feishu_fetch_doc', params: {} });
    expect(api.logger.info).not.toHaveBeenCalled();
  });

  it('after_tool_call hook logs errors', async () => {
    const plugin = (await import('../index')).default;
    const api = createMockApi();
    plugin.register(api as any);

    const afterHandlers = api._eventHandlers.get('after_tool_call')!;

    afterHandlers[0]({ toolName: 'dingtalk_create_document', error: 'timeout', durationMs: 5000 });
    expect(api.logger.error).toHaveBeenCalled();
  });

  it('end-to-end: register + execute a tool', async () => {
    const plugin = (await import('../index')).default;
    const api = createMockApi();
    plugin.register(api as any);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          jsonrpc: '2.0',
          id: 'e2e-1',
          result: {
            content: [{ type: 'text', text: JSON.stringify({
              success: true,
              documents: [
                { nodeId: 'n1', name: 'Meeting Notes', nodeType: 'file', docUrl: 'https://alidocs.dingtalk.com/i/nodes/n1' },
              ],
            }) }],
          },
        }),
        { status: 200 },
      ),
    );

    const searchTool = api._tools.get('dingtalk_search_documents')!;
    const result = await searchTool.execute('e2e-1', { keyword: 'Meeting' });

    expect(result.details.success).toBe(true);
    expect(result.details.documents).toHaveLength(1);
    expect(result.details.documents[0].name).toBe('Meeting Notes');

    // Verify the MCP request was well-formed
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(TEST_ENDPOINT);
    const body = JSON.parse(init?.body as string);
    expect(body.method).toBe('tools/call');
    expect(body.params.name).toBe('search_documents');
    expect(body.params.arguments).toEqual({ keyword: 'Meeting' });
  });

  it('plugin has correct metadata', async () => {
    const plugin = (await import('../index')).default;
    expect(plugin.id).toBe('openclaw-dingtalk-doc');
    expect(plugin.name).toBe('DingTalk Doc');
  });
});
