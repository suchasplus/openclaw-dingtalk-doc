/**
 * MCP tool: get_document_content
 * 获取钉钉文档内容（Markdown 格式）
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const GetDocumentContentSchema = Type.Object({
  nodeId: Type.String({
    description:
      '目标文档的标识，支持两种格式：' +
      '1) 文档链接 URL，如 https://alidocs.dingtalk.com/i/nodes/{dentryUuid}；' +
      '2) 文档 ID（dentryUuid），32 位字母数字字符串。系统自动识别格式。',
  }),
});

type GetDocumentContentParams = Static<typeof GetDocumentContentSchema>;

export function registerGetDocumentContentTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<GetDocumentContentParams>(api, {
    name: 'dingtalk_get_document_content',
    mcpToolName: 'get_document_content',
    label: 'AliDocs: 获取钉钉文档内容',
    description:
      '获取钉钉文档(AliDocs)的内容，以 Markdown 格式返回。' +
      '通过 nodeId 定位文档，支持传入文档链接 URL 或文档 ID。' +
      '仅限用户对文档具备"下载"权限时可获取。',
    schema: GetDocumentContentSchema,
  });
}
