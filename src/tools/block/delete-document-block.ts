/**
 * MCP tool: delete_document_block
 * 删除文档中指定块元素
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const DeleteDocumentBlockSchema = Type.Object({
  nodeId: Type.String({
    description: '目标文档的标识，支持传入文档链接 URL 或文档 ID（dentryUuid）。必填。',
  }),
  blockId: Type.String({
    description:
      '待删除块元素的唯一标识（由 list_document_blocks 返回的 blockId）。' +
      '目前仅支持根目录下的第一级块元素。必填。',
  }),
});

type DeleteDocumentBlockParams = Static<typeof DeleteDocumentBlockSchema>;

export function registerDeleteDocumentBlockTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<DeleteDocumentBlockParams>(api, {
    name: 'dingtalk_delete_document_block',
    mcpToolName: 'delete_document_block',
    label: 'AliDocs: 删除钉钉文档块元素',
    description: '在指定钉钉文档(AliDocs)中删除指定块元素。仅当调用者拥有编辑权限时生效。',
    schema: DeleteDocumentBlockSchema,
  });
}
