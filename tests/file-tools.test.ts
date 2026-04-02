import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { setMcpEndpointOverride } from '../src/core/config';
import { registerFileTools } from '../src/tools/file/index';
import { registerCreateFolderTool } from '../src/tools/file/create-folder';
import { registerCreateFileTool } from '../src/tools/file/create-file';
import { registerListNodesTool } from '../src/tools/file/list-nodes';
import { registerDownloadFileTool } from '../src/tools/file/download-file';
import { registerGetFileUploadInfoTool } from '../src/tools/file/get-file-upload-info';
import { registerCommitUploadedFileTool } from '../src/tools/file/commit-uploaded-file';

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

describe('file tools', () => {
  beforeEach(() => { setMcpEndpointOverride(TEST_ENDPOINT); });
  afterEach(() => { setMcpEndpointOverride(undefined); vi.restoreAllMocks(); });

  describe('registerFileTools', () => {
    it('registers all 6 file tools', () => {
      const api = createMockApi();
      registerFileTools(api as any);
      expect(api.registerTool).toHaveBeenCalledTimes(6);
      const names = api.registerTool.mock.calls.map((c: any) => c[0].name);
      expect(names).toContain('dingtalk_create_folder');
      expect(names).toContain('dingtalk_create_file');
      expect(names).toContain('dingtalk_list_nodes');
      expect(names).toContain('dingtalk_download_file');
      expect(names).toContain('dingtalk_get_file_upload_info');
      expect(names).toContain('dingtalk_commit_uploaded_file');
    });
  });

  describe('create_folder', () => {
    it('sends correct MCP params', async () => {
      const api = createMockApi();
      registerCreateFolderTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true,"nodeId":"folder1"}' }],
      });

      const tool = api._tools.get('dingtalk_create_folder')!;
      await tool.execute('tc-1', { name: 'Projects', workspaceId: 'ws1' });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.name).toBe('create_folder');
      expect(body.params.arguments).toEqual({ name: 'Projects', workspaceId: 'ws1' });
    });
  });

  describe('create_file', () => {
    it('sends name and type', async () => {
      const api = createMockApi();
      registerCreateFileTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true,"nodeId":"f1"}' }],
      });

      const tool = api._tools.get('dingtalk_create_file')!;
      await tool.execute('tc-1', { name: 'Budget', type: 'axls' });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.arguments).toEqual({ name: 'Budget', type: 'axls' });
    });
  });

  describe('list_nodes', () => {
    it('lists nodes with pagination', async () => {
      const api = createMockApi();
      registerListNodesTool(api as any);

      mockMcpResponse({
        content: [{ type: 'text', text: JSON.stringify({
          success: true,
          nodes: [{ nodeId: 'n1', name: 'Doc1', nodeType: 'file' }],
          hasMore: false,
        }) }],
      });

      const tool = api._tools.get('dingtalk_list_nodes')!;
      const result = await tool.execute('tc-1', { folderId: 'folder1', pageSize: 10 });
      expect(result.details.nodes).toHaveLength(1);
    });
  });

  describe('download_file', () => {
    it('sends nodeId', async () => {
      const api = createMockApi();
      registerDownloadFileTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true,"resourceUrl":"https://oss.example.com/file"}' }],
      });

      const tool = api._tools.get('dingtalk_download_file')!;
      const result = await tool.execute('tc-1', { nodeId: 'file1' });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.name).toBe('download_file');
      expect(result.details.resourceUrl).toBe('https://oss.example.com/file');
    });
  });

  describe('get_file_upload_info', () => {
    it('sends folderId', async () => {
      const api = createMockApi();
      registerGetFileUploadInfoTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true,"uploadKey":"uk1","resourceUrl":"https://oss.example.com/put"}' }],
      });

      const tool = api._tools.get('dingtalk_get_file_upload_info')!;
      await tool.execute('tc-1', { folderId: 'f1' });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.name).toBe('get_file_upload_info');
    });
  });

  describe('commit_uploaded_file', () => {
    it('sends uploadKey and name', async () => {
      const api = createMockApi();
      registerCommitUploadedFileTool(api as any);

      const spy = mockMcpResponse({
        content: [{ type: 'text', text: '{"success":true,"nodeId":"uploaded1"}' }],
      });

      const tool = api._tools.get('dingtalk_commit_uploaded_file')!;
      await tool.execute('tc-1', { uploadKey: 'uk1', name: 'report.xlsx', fileSize: 1024 });

      const body = JSON.parse(spy.mock.calls[0][1]?.body as string);
      expect(body.params.arguments).toEqual({ uploadKey: 'uk1', name: 'report.xlsx', fileSize: 1024 });
    });
  });
});
