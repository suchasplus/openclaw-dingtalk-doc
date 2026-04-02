/**
 * MCP tool: download_file
 * 获取文件下载凭证
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const DownloadFileSchema = Type.Object({
  nodeId: Type.String({
    description:
      '文件节点 ID，支持文档链接 URL 或 dentryUuid。必须指向文件节点（非文件夹）。',
  }),
});

type DownloadFileParams = Static<typeof DownloadFileSchema>;

export function registerDownloadFileTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<DownloadFileParams>(api, {
    name: 'dingtalk_download_file',
    mcpToolName: 'download_file',
    label: 'AliDocs: 下载钉钉文档文件',
    description:
      '获取钉钉文档(AliDocs)文件下载凭证（resourceUrl + headers），供 AI Agent 自行发起 HTTP GET 请求下载文件内容。',
    schema: DownloadFileSchema,
  });
}
