/**
 * MCP tool: create_file
 * 创建各类文件（文档、表格、脑图、白板、多维表、文件夹）
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const CreateFileSchema = Type.Object({
  name: Type.String({ description: '新文件的名称，必填。' }),
  type: Type.String({
    description:
      '文件类型，必填。支持：adoc（钉钉在线文档）、axls（钉钉表格）、appt（钉钉演示）、' +
      'adraw（钉钉白板）、amind（钉钉脑图）、able（钉钉多维表）、folder（文件夹）。',
  }),
  folderId: Type.Optional(
    Type.String({
      description:
        '目标文件夹的节点 ID（dentryUuid），支持传入文件夹链接 URL 或 ID。不传时默认创建在用户"我的文档"根目录下。',
    }),
  ),
  workspaceId: Type.Optional(
    Type.String({
      description: '目标知识库的标识，支持知识库 ID 或知识库 URL。如果同时传了 folderId，则以 folderId 为准。',
    }),
  ),
});

type CreateFileParams = Static<typeof CreateFileSchema>;

export function registerCreateFileTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<CreateFileParams>(api, {
    name: 'dingtalk_create_file',
    mcpToolName: 'create_file',
    label: 'AliDocs: 创建钉钉文档文件',
    description:
      '在钉钉文档(AliDocs)指定目录下新增文件。支持创建在线文档、表格、演示、白板、脑图、多维表、文件夹等类型。',
    schema: CreateFileSchema,
  });
}
