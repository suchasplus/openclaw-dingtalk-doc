/**
 * MCP tool: update_document_block
 * 更新文档中指定块元素的内容或样式
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const UpdateDocumentBlockSchema = Type.Object({
  nodeId: Type.String({
    description: '目标文档的标识，支持传入文档链接 URL 或文档 ID（dentryUuid）。必填。',
  }),
  blockId: Type.String({
    description: '待更新块元素的唯一标识（由 list_document_blocks 返回的 blockId）。必填。',
  }),
  element: Type.Object(
    {
      blockType: Type.String({
        description: '块元素类型：paragraph/heading/blockquote/callout/columns/orderedList/unorderedList/table 等。',
      }),
    },
    {
      additionalProperties: true,
      description: '更新后的块元素内容，必须包含 blockType 及对应类型的属性对象。',
    },
  ),
});

type UpdateDocumentBlockParams = Static<typeof UpdateDocumentBlockSchema>;

export function registerUpdateDocumentBlockTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<UpdateDocumentBlockParams>(api, {
    name: 'dingtalk_update_document_block',
    mcpToolName: 'update_document_block',
    label: 'AliDocs: 更新钉钉文档块元素',
    description:
      '更新指定钉钉文档(AliDocs)的指定块元素内容或样式。需要提供文档 ID、块元素 ID 与新的块元素内容。',
    schema: UpdateDocumentBlockSchema,
  });
}
