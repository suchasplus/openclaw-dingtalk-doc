/**
 * OpenClaw DingTalk Doc plugin entry point.
 *
 * Registers all DingTalk document MCP tools into OpenClaw AgentTurn:
 * - Doc tools: create, read, update, search, get info
 * - Block tools: list, insert, update, delete
 * - File tools: folder, file create, list, upload, download
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import { emptyPluginConfigSchema } from 'openclaw/plugin-sdk';
import { extractMcpUrlFromConfig, setMcpEndpointOverride } from './src/core/config';
import { registerDocTools } from './src/tools/doc/index';
import { registerBlockTools } from './src/tools/block/index';
import { registerFileTools } from './src/tools/file/index';

const PLUGIN_PREFIX = 'dingtalk_';

const plugin = {
  id: 'openclaw-dingtalk-doc',
  name: 'DingTalk Doc',
  description: 'DingTalk document tools via MCP (search/create/read/edit/block-ops/file-mgmt)',
  configSchema: emptyPluginConfigSchema(),
  register(api: OpenClawPluginApi): void {
    // 从 openclaw 配置中提取 MCP endpoint 并缓存
    if (api.config) {
      const mcpEndpoint = extractMcpUrlFromConfig(api.config);
      setMcpEndpointOverride(mcpEndpoint);
    }

    // 注册文档操作工具
    registerDocTools(api);

    // 注册 Block 操作工具
    registerBlockTools(api);

    // 注册文件管理工具
    registerFileTools(api);

    // 工具调用追踪 hooks
    api.on('before_tool_call', (event) => {
      if (!event.toolName.startsWith(PLUGIN_PREFIX)) return;
      api.logger.info?.(`tool call: ${event.toolName} params=${JSON.stringify(event.params)}`);
    });

    api.on('after_tool_call', (event) => {
      if (!event.toolName.startsWith(PLUGIN_PREFIX)) return;
      if (event.error) {
        api.logger.error?.(`tool fail: ${event.toolName} ${event.error} (${event.durationMs ?? 0}ms)`);
      } else {
        api.logger.info?.(`tool done: ${event.toolName} ok (${event.durationMs ?? 0}ms)`);
      }
    });
  },
};

export default plugin;
