/**
 * DingTalk Doc MCP Plugin - MCP JSON-RPC 客户端
 *
 * 通过标准 MCP JSON-RPC 2.0 协议调用钉钉文档 MCP 工具。
 * 钉钉 MCP 使用 URL 内嵌 key 鉴权，无需额外的 UAT/OAuth header。
 */

import type { McpRpcResponse } from './types';
import { getMcpEndpoint } from './config';

// ---------------------------------------------------------------------------
// JSON-RPC result 解包
// ---------------------------------------------------------------------------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v != null;
}

/**
 * 部分 MCP 网关会在 result 内再次包一层 JSON-RPC envelope，
 * 递归解包，确保返回纯 result JSON。
 */
export function unwrapJsonRpcResult(v: unknown): unknown {
  if (!isRecord(v)) return v;

  const hasJsonRpc = typeof v.jsonrpc === 'string';
  const hasResult = 'result' in v;
  const hasError = 'error' in v;

  if (hasJsonRpc && (hasResult || hasError)) {
    if (hasError) {
      const err = v.error;
      if (isRecord(err) && typeof err.message === 'string') {
        throw new Error(err.message);
      }
      throw new Error('MCP returned error but could not parse message');
    }
    return unwrapJsonRpcResult(v.result);
  }

  // 某些实现只包 { result: ... } 而没有 jsonrpc 字段
  if (!hasJsonRpc && !('id' in v) && hasResult && !hasError) {
    return unwrapJsonRpcResult(v.result);
  }

  return v;
}

// ---------------------------------------------------------------------------
// MCP 工具调用
// ---------------------------------------------------------------------------

/**
 * 调用钉钉文档 MCP 工具
 *
 * @param name - MCP 工具名称（如 "create_document"）
 * @param args - 工具参数
 * @param toolCallId - OpenClaw 工具调用 ID
 * @returns MCP 工具返回的解包结果
 */
export async function callDingtalkMcpTool(
  name: string,
  args: Record<string, unknown>,
  toolCallId: string,
): Promise<unknown> {
  const endpoint = getMcpEndpoint();

  const body = {
    jsonrpc: '2.0',
    id: toolCallId,
    method: 'tools/call',
    params: {
      name,
      arguments: args,
    },
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`MCP HTTP ${res.status} ${res.statusText}: ${text.slice(0, 4000)}`);
  }

  let data: McpRpcResponse;
  try {
    data = JSON.parse(text) as McpRpcResponse;
  } catch {
    throw new Error(`MCP returned non-JSON response: ${text.slice(0, 4000)}`);
  }

  if ('error' in data) {
    throw new Error(`MCP error ${data.error.code}: ${data.error.message}`);
  }

  return unwrapJsonRpcResult(data.result);
}
