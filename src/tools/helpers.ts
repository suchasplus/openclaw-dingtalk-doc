/**
 * DingTalk Doc MCP Plugin - 工具注册与格式化辅助
 *
 * 提供统一的工具注册模式，将 MCP 工具包装为 OpenClaw 可调用工具。
 */

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
import type { TSchema } from '@sinclair/typebox';
import type { ToolLogger, ToolResult } from '../core/types';
import { callDingtalkMcpTool } from '../core/mcp-client';

// ---------------------------------------------------------------------------
// MCP 工具配置
// ---------------------------------------------------------------------------

export interface DingtalkMcpToolConfig<T = unknown> {
  /** OpenClaw 注册名（如 "dingtalk_create_document"） */
  name: string;
  /** MCP 工具名（如 "create_document"） */
  mcpToolName: string;
  /** 工具显示标签 */
  label: string;
  /** 工具描述 */
  description: string;
  /** TypeBox 参数 schema */
  schema: TSchema;
  /** 可选的参数校验函数 */
  validate?: (params: T) => void;
}

// ---------------------------------------------------------------------------
// 返回值格式化
// ---------------------------------------------------------------------------

export function formatToolResult(data: unknown, indent = 2): ToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(data, null, indent),
      },
    ],
    details: data,
  };
}

export function formatToolError(error: unknown, context?: Record<string, unknown>): ToolResult {
  const errorMsg = error instanceof Error ? error.message : String(error);
  return formatToolResult({ error: errorMsg, ...context });
}

// ---------------------------------------------------------------------------
// 日志辅助
// ---------------------------------------------------------------------------

export function createToolLogger(api: OpenClawPluginApi, toolName: string): ToolLogger {
  const prefix = `${toolName}:`;
  return {
    info: (msg: string) => api.logger.info?.(`${prefix} ${msg}`),
    warn: (msg: string) => api.logger.warn?.(`${prefix} ${msg}`),
    error: (msg: string) => api.logger.error?.(`${prefix} ${msg}`),
    debug: (msg: string) => api.logger.debug?.(`${prefix} ${msg}`),
  };
}

// ---------------------------------------------------------------------------
// isRecord 辅助
// ---------------------------------------------------------------------------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v != null;
}

// ---------------------------------------------------------------------------
// 通用 MCP 工具注册
// ---------------------------------------------------------------------------

/**
 * 注册一个钉钉文档 MCP 工具到 OpenClaw
 *
 * 处理流程：
 * 1. 参数校验（如果提供了 validate）
 * 2. 调用 MCP JSON-RPC
 * 3. 解析返回值为 OpenClaw ToolResult 格式
 * 4. 错误处理
 */
export function registerDingtalkMcpTool<T extends Record<string, unknown>>(
  api: OpenClawPluginApi,
  config: DingtalkMcpToolConfig<T>,
): boolean {
  const log = createToolLogger(api, config.name);

  api.registerTool(
    {
      name: config.name,
      label: config.label,
      description: config.description,
      parameters: config.schema,
      async execute(toolCallId, params) {
        const p = params as T;
        try {
          log.debug?.(`Calling ${config.mcpToolName} (toolCallId: ${toolCallId})`);
          const startTime = Date.now();

          config.validate?.(p);

          const result = await callDingtalkMcpTool(config.mcpToolName, p, toolCallId);

          const duration = Date.now() - startTime;
          log.debug?.(`${config.mcpToolName} succeeded in ${duration}ms`);

          // MCP tools/call 返回值已经是 { content: [{ type, text }] } 格式时直接透传
          if (isRecord(result) && Array.isArray((result as Record<string, unknown>).content)) {
            const mcpContent = (result as Record<string, unknown>).content as Array<{
              type: string;
              text: string;
            }>;
            let details: unknown = result;
            if (mcpContent.length === 1 && mcpContent[0]?.type === 'text') {
              try {
                details = JSON.parse(mcpContent[0].text);
              } catch {
                // text 不是 JSON，保留原始 result
              }
            }
            return {
              content: mcpContent.map((c) => ({
                type: 'text' as const,
                text: c.text,
              })),
              details,
            };
          }
          return formatToolResult(result);
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : String(err);
          log.error(`${config.mcpToolName} failed: ${errMsg}`);
          return formatToolError(err);
        }
      },
    },
    { name: config.name },
  );

  return true;
}
