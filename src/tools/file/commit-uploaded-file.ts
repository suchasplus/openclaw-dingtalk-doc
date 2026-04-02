/**
 * MCP tool: commit_uploaded_file
 * 提交已上传的文件，完成文件入库（三步上传流程第三步）
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const CommitUploadedFileSchema = Type.Object({
  uploadKey: Type.String({
    description: 'get_file_upload_info 返回的 uploadKey，用于关联本次 OSS 上传记录。必填。',
  }),
  name: Type.String({
    description: '文件最终展示名称，含后缀（如 Q1 Report.xlsx）。必填。',
  }),
  folderId: Type.Optional(
    Type.String({
      description: '目标文件夹的节点 ID，必须与调用 get_file_upload_info 时传入的一致。',
    }),
  ),
  workspaceId: Type.Optional(
    Type.String({
      description: '目标知识库的标识。如果同时传了 folderId，则以 folderId 为准。',
    }),
  ),
  fileSize: Type.Optional(
    Type.Number({
      description: '文件大小（字节）。填写后服务端会校验与实际上传内容是否一致。',
    }),
  ),
  convertToOnlineDoc: Type.Optional(
    Type.Boolean({
      description: '是否将上传的 Office 文件转换为钉钉在线文档。默认 false。',
    }),
  ),
});

type CommitUploadedFileParams = Static<typeof CommitUploadedFileSchema>;

export function registerCommitUploadedFileTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<CommitUploadedFileParams>(api, {
    name: 'dingtalk_commit_uploaded_file',
    mcpToolName: 'commit_uploaded_file',
    label: 'AliDocs: 提交钉钉文档上传文件',
    description:
      '提交已上传的文件到钉钉文档(AliDocs)，完成文件入库。三步上传流程的第三步（最后一步）。' +
      '前置条件：必须已调用 get_file_upload_info 并通过 HTTP PUT 上传成功。',
    schema: CommitUploadedFileSchema,
  });
}
