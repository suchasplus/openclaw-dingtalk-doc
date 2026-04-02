/**
 * DingTalk Doc MCP Plugin - Block 操作工具集注册入口
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { registerListDocumentBlocksTool } from './list-document-blocks';
import { registerInsertDocumentBlockTool } from './insert-document-block';
import { registerUpdateDocumentBlockTool } from './update-document-block';
import { registerDeleteDocumentBlockTool } from './delete-document-block';

export function registerBlockTools(api: OpenClawPluginApi): void {
  const registered: string[] = [];

  if (registerListDocumentBlocksTool(api)) registered.push('dingtalk_list_document_blocks');
  if (registerInsertDocumentBlockTool(api)) registered.push('dingtalk_insert_document_block');
  if (registerUpdateDocumentBlockTool(api)) registered.push('dingtalk_update_document_block');
  if (registerDeleteDocumentBlockTool(api)) registered.push('dingtalk_delete_document_block');

  if (registered.length > 0) {
    api.logger.debug?.(`dingtalk_block: Registered ${registered.join(', ')}`);
  }
}
