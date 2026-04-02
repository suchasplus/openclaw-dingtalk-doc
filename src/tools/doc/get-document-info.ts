/**
 * MCP tool: get_document_info
 * 获取钉钉文档元信息
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const GetDocumentInfoSchema = Type.Object({
  nodeId: Type.String({
    description: '目标文档的标识，支持传入 URL 或 ID。必填。',
  }),
});

type GetDocumentInfoParams = Static<typeof GetDocumentInfoSchema>;

export function registerGetDocumentInfoTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<GetDocumentInfoParams>(api, {
    name: 'dingtalk_get_document_info',
    mcpToolName: 'get_document_info',
    label: 'AliDocs: 获取钉钉文档信息',
    description:
      '获取钉钉文档(AliDocs)的元信息，包括文档标题、类型、创建者、创建时间、最后编辑时间、' +
      '权限信息等。不返回文档内容。',
    schema: GetDocumentInfoSchema,
  });
}
