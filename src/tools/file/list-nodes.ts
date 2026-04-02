/**
 * MCP tool: list_nodes
 * 列出文件夹或知识库下的子节点
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const ListNodesSchema = Type.Object({
  folderId: Type.Optional(
    Type.String({
      description:
        '要遍历的文件夹的节点 ID（dentryUuid），支持传入文件夹链接 URL 或 ID。' +
        '不传时：如果提供了 workspaceId 则列出该知识库根目录，否则列出用户"我的文档"根目录。',
    }),
  ),
  workspaceId: Type.Optional(
    Type.String({
      description: '知识库 ID。如果同时传了 folderId，则以 folderId 为准。',
    }),
  ),
  pageSize: Type.Optional(
    Type.Number({
      description: '每页返回的节点数量，默认 50，最大 50。',
    }),
  ),
  pageToken: Type.Optional(
    Type.String({
      description: '分页游标，从上一次请求的返回结果中获取 nextPageToken。首次请求不传。',
    }),
  ),
});

type ListNodesParams = Static<typeof ListNodesSchema>;

export function registerListNodesTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<ListNodesParams>(api, {
    name: 'dingtalk_list_nodes',
    mcpToolName: 'list_nodes',
    label: 'AliDocs: 列出钉钉文档子节点',
    description:
      '列出钉钉文档(AliDocs)指定文件夹或知识库下的直接子节点列表（文件夹/文档/文件等），支持分页。',
    schema: ListNodesSchema,
  });
}
