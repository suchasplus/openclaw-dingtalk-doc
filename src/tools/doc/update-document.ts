/**
 * MCP tool: update_document
 * 更新钉钉文档内容（覆盖 / 追加）
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const UpdateDocumentSchema = Type.Object({
  nodeId: Type.String({
    description:
      '目标文档的标识，支持传入文档链接 URL 或文档 ID（dentryUuid），系统自动识别。必填。',
  }),
  markdown: Type.String({
    description:
      '要写入的 Markdown 内容，必填。overwrite 模式下为完整的新文档内容，append 模式下为追加的内容。',
  }),
  mode: Type.Optional(
    Type.Union([Type.Literal('overwrite'), Type.Literal('append')], {
      description:
        '更新模式，默认 overwrite。overwrite：覆盖全文（会丢失原有内容）；append：追加到末尾。',
    }),
  ),
  index: Type.Optional(
    Type.Number({
      description:
        '插入位置（从 0 开始），仅在 mode=append 时生效。' +
        '指定将内容插入到文档第几个 block 之前。不传时追加到末尾。',
    }),
  ),
});

type UpdateDocumentParams = Static<typeof UpdateDocumentSchema>;

export function registerUpdateDocumentTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<UpdateDocumentParams>(api, {
    name: 'dingtalk_update_document',
    mcpToolName: 'update_document',
    label: 'AliDocs: 更新钉钉文档',
    description:
      '更新钉钉文档(AliDocs)的内容，支持两种模式：overwrite（覆盖全文）和 append（追加到末尾）。',
    schema: UpdateDocumentSchema,
  });
}
