/**
 * MCP tool: list_document_blocks
 * 查询文档的一级块元素列表
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const ListDocumentBlocksSchema = Type.Object({
  nodeId: Type.String({
    description:
      '目标文档的标识，支持文档链接 URL 或文档 ID（dentryUuid）。系统自动识别格式。',
  }),
  startIndex: Type.Optional(
    Type.Number({
      description: '起始位置（≥ 0 的整数）。从根节点 children 的第 startIndex 个块开始查询。不传时默认从头开始。',
    }),
  ),
  endIndex: Type.Optional(
    Type.Number({
      description: '终止位置（≥ 0 的整数）。查询到根节点 children 的第 endIndex 个块为止（含）。不传时默认查询到末尾。',
    }),
  ),
  blockType: Type.Optional(
    Type.String({
      description: '按块类型过滤。不传时返回所有类型。',
    }),
  ),
});

type ListDocumentBlocksParams = Static<typeof ListDocumentBlocksSchema>;

export function registerListDocumentBlocksTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<ListDocumentBlocksParams>(api, {
    name: 'dingtalk_list_document_blocks',
    mcpToolName: 'list_document_blocks',
    label: 'AliDocs: 列出钉钉文档块元素',
    description:
      '查询指定钉钉文档(AliDocs)下的一级块元素列表。支持按起始/终止位置范围及块类型过滤。',
    schema: ListDocumentBlocksSchema,
  });
}
