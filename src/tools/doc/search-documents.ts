/**
 * MCP tool: search_documents
 * 按关键词搜索文档
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const SearchDocumentsSchema = Type.Object({
  keyword: Type.Optional(
    Type.String({
      description: '搜索关键词，匹配文档标题和内容。不传则返回最近访问的文档列表。',
    }),
  ),
});

type SearchDocumentsParams = Static<typeof SearchDocumentsSchema>;

export function registerSearchDocumentsTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<SearchDocumentsParams>(api, {
    name: 'dingtalk_search_documents',
    mcpToolName: 'search_documents',
    label: 'AliDocs: 搜索钉钉文档',
    description:
      '根据关键词搜索当前用户在钉钉文档(AliDocs)中有权限访问的文档列表。' +
      '返回匹配的文档列表，包括节点 ID、标题、类型、最后更新时间和访问链接。',
    schema: SearchDocumentsSchema,
  });
}
