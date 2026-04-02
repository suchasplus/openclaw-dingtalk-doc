/**
 * DingTalk Doc MCP Plugin - 公共类型定义
 */

// ---------------------------------------------------------------------------
// MCP JSON-RPC 类型
// ---------------------------------------------------------------------------

export interface McpRpcSuccess {
  jsonrpc: '2.0';
  id: number | string;
  result: unknown;
}

export interface McpRpcError {
  jsonrpc: '2.0';
  id: number | string | null;
  error: { code: number; message: string; data?: unknown };
}

export type McpRpcResponse = McpRpcSuccess | McpRpcError;

// ---------------------------------------------------------------------------
// 工具返回值
// ---------------------------------------------------------------------------

export interface ToolResult {
  content: Array<{ type: 'text'; text: string }>;
  details: unknown;
}

// ---------------------------------------------------------------------------
// 工具日志记录器
// ---------------------------------------------------------------------------

export interface ToolLogger {
  info: (msg: string) => void;
  warn: (msg: string) => void;
  error: (msg: string) => void;
  debug: (msg: string) => void;
}
