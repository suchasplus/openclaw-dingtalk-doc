/**
 * MCP tool: insert_document_block
 * 在文档中插入块元素
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const InsertDocumentBlockSchema = Type.Object({
  nodeId: Type.String({
    description: '目标文档的标识，支持传入文档链接 URL 或文档 ID（dentryUuid）。必填。',
  }),
  element: Type.Object(
    {
      blockType: Type.String({
        description:
          '块元素类型：paragraph/heading/blockquote/callout/columns/orderedList/unorderedList/table 等。',
      }),
    },
    {
      additionalProperties: true,
      description:
        '待插入的块元素，必须包含 blockType 及对应类型的属性对象。' +
        '最精简示例：{"blockType": "paragraph", "paragraph": {}}。',
    },
  ),
  referenceBlockId: Type.Optional(
    Type.String({
      description: '参照块的唯一标识（由 list_document_blocks 返回的 blockId）。优先级高于 index。',
    }),
  ),
  index: Type.Optional(
    Type.Number({
      description: '参照位置索引（从 0 开始）。当 referenceBlockId 未指定时使用。两者均未指定时默认插入到文档末尾。',
    }),
  ),
  where: Type.Optional(
    Type.Union([Type.Literal('before'), Type.Literal('after')], {
      description: '插入方向：before（参照位置之前）或 after（参照位置之后）。默认为 after。',
    }),
  ),
});

type InsertDocumentBlockParams = Static<typeof InsertDocumentBlockSchema>;

export function registerInsertDocumentBlockTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<InsertDocumentBlockParams>(api, {
    name: 'dingtalk_insert_document_block',
    mcpToolName: 'insert_document_block',
    label: 'AliDocs: 插入钉钉文档块元素',
    description:
      '将一个新的块元素插入指定的钉钉文档(AliDocs)。支持段落、标题、表格、高亮块、列表等多种块类型。',
    schema: InsertDocumentBlockSchema,
  });
}
