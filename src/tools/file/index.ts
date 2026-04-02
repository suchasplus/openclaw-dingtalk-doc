/**
 * DingTalk Doc MCP Plugin - 文件管理工具集注册入口
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { registerCreateFolderTool } from './create-folder';
import { registerCreateFileTool } from './create-file';
import { registerListNodesTool } from './list-nodes';
import { registerDownloadFileTool } from './download-file';
import { registerGetFileUploadInfoTool } from './get-file-upload-info';
import { registerCommitUploadedFileTool } from './commit-uploaded-file';

export function registerFileTools(api: OpenClawPluginApi): void {
  const registered: string[] = [];

  if (registerCreateFolderTool(api)) registered.push('dingtalk_create_folder');
  if (registerCreateFileTool(api)) registered.push('dingtalk_create_file');
  if (registerListNodesTool(api)) registered.push('dingtalk_list_nodes');
  if (registerDownloadFileTool(api)) registered.push('dingtalk_download_file');
  if (registerGetFileUploadInfoTool(api)) registered.push('dingtalk_get_file_upload_info');
  if (registerCommitUploadedFileTool(api)) registered.push('dingtalk_commit_uploaded_file');

  if (registered.length > 0) {
    api.logger.debug?.(`dingtalk_file: Registered ${registered.join(', ')}`);
  }
}
