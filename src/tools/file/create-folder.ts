/**
 * MCP tool: create_folder
 * 创建文件夹
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { type Static, Type } from '@sinclair/typebox';
import { registerDingtalkMcpTool } from '../helpers';

const CreateFolderSchema = Type.Object({
  name: Type.String({ description: '新文件夹的名称，必填。' }),
  folderId: Type.Optional(
    Type.String({
      description:
        '父文件夹的节点 ID，支持传入 URL 或 ID。不传时：如果提供了 workspaceId 则创建在该知识库根目录下，否则创建在用户"我的文档"根目录下。',
    }),
  ),
  workspaceId: Type.Optional(
    Type.String({
      description: '目标知识库的 ID。如果同时传了 folderId，则以 folderId 为准。',
    }),
  ),
});

type CreateFolderParams = Static<typeof CreateFolderSchema>;

export function registerCreateFolderTool(api: OpenClawPluginApi): boolean {
  return registerDingtalkMcpTool<CreateFolderParams>(api, {
    name: 'dingtalk_create_folder',
    mcpToolName: 'create_folder',
    label: 'AliDocs: 创建钉钉文档文件夹',
    description: '在钉钉文档(AliDocs)指定位置创建一个新的文件夹。支持在文件夹下或知识库下创建子文件夹。',
    schema: CreateFolderSchema,
  });
}
