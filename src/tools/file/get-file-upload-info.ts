/**
 * MCP tool: get_file_upload_info
 * 获取文件上传凭证（三步上传流程第一步）
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const GetFileUploadInfoSchema = Type.Object({
  folderId: Type.Optional(
    Type.String({
      description:
        '目标文件夹的节点 ID（dentryUuid），支持传入文件夹链接 URL 或 ID。' +
        '不传时默认上传到用户"我的文档"根目录下。folderId 优先级高于 workspaceId。',
    }),
  ),
  workspaceId: Type.Optional(
    Type.String({
      description: '目标知识库的标识。如果同时传了 folderId，则以 folderId 为准。',
    }),
  ),
});

type GetFileUploadInfoParams = Static<typeof GetFileUploadInfoSchema>;

export function registerGetFileUploadInfoTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<GetFileUploadInfoParams>(api, {
    name: 'dingtalk_get_file_upload_info',
    mcpToolName: 'get_file_upload_info',
    label: 'AliDocs: 获取钉钉文档上传凭证',
    description:
      '获取将文件上传到钉钉文档(AliDocs)或知识库所需的上传凭证（OSS 上传地址和签名 headers）。三步上传流程的第一步。',
    schema: GetFileUploadInfoSchema,
  });
}
