/**
 * MCP tool: create_document
 * 创建一篇新的钉钉在线文档
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const CreateDocumentSchema = Type.Object({
  name: Type.String({
    description: '新文档的标题，必填。',
  }),
  folderId: Type.Optional(
    Type.String({
      description:
        '目标文件夹的节点 ID（dentryUuid），支持传入文件夹链接 URL 或 ID。' +
        '不传时：如果提供了 workspaceId 则创建在该知识库根目录下，否则创建在用户"我的文档"根目录下。',
    }),
  ),
  workspaceId: Type.Optional(
    Type.String({
      description: '目标知识库的 ID。如果同时传了 folderId，则以 folderId 为准。',
    }),
  ),
  markdown: Type.Optional(
    Type.String({
      description:
        '文档的初始 Markdown 内容。不传则创建空文档。' +
        '注意：markdown 参数中的换行必须使用真实换行符（Unicode U+000A），' +
        '而不是字面量字符串 \\n。',
    }),
  ),
});

type CreateDocumentParams = Static<typeof CreateDocumentSchema>;

export function registerCreateDocumentTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<CreateDocumentParams>(api, {
    name: 'dingtalk_create_document',
    mcpToolName: 'create_document',
    label: 'AliDocs: 创建钉钉文档',
    description:
      '创建一篇新的钉钉文档(AliDocs)在线文档。支持创建空文档或带有初始 Markdown 内容的文档。' +
      '可指定文件夹或知识库位置。',
    schema: CreateDocumentSchema,
  });
}
