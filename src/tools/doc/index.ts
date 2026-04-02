/**
 * DingTalk Doc MCP Plugin - 文档工具集注册入口
 *
 * 包含：create_document, get_document_content, get_document_info,
 *       update_document, search_documents
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { registerCreateDocumentTool } from './create-document';
import { registerGetDocumentContentTool } from './get-document-content';
import { registerGetDocumentInfoTool } from './get-document-info';
import { registerUpdateDocumentTool } from './update-document';
import { registerSearchDocumentsTool } from './search-documents';

export function registerDocTools(api: OpenClawPluginApi): void {
  const registered: string[] = [];

  if (registerCreateDocumentTool(api)) registered.push('dingtalk_create_document');
  if (registerGetDocumentContentTool(api)) registered.push('dingtalk_get_document_content');
  if (registerGetDocumentInfoTool(api)) registered.push('dingtalk_get_document_info');
  if (registerUpdateDocumentTool(api)) registered.push('dingtalk_update_document');
  if (registerSearchDocumentsTool(api)) registered.push('dingtalk_search_documents');

  if (registered.length > 0) {
    api.logger.debug?.(`dingtalk_doc: Registered ${registered.join(', ')}`);
  }
}
