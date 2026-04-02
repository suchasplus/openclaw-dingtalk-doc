# openclaw-dingtalk-doc

OpenClaw plugin that integrates DingTalk Doc (钉钉文档 / AliDocs) MCP tools into OpenClaw agent workflows.

## Features

Wraps all 15 DingTalk Doc MCP tools as OpenClaw-registered tools:

**Document Tools**
- `create_document` — 创建在线文档
- `get_document_content` — 获取文档内容（Markdown）
- `get_document_info` — 获取文档元信息
- `update_document` — 更新文档内容
- `search_documents` — 搜索文档

**Block Tools**
- `list_document_blocks` — 列出文档 block
- `insert_document_block` — 插入 block
- `update_document_block` — 更新 block
- `delete_document_block` — 删除 block

**File Tools**
- `create_file` — 创建文件/文件夹
- `create_folder` — 创建文件夹
- `list_nodes` — 列出子节点
- `download_file` — 获取下载凭证
- `get_file_upload_info` — 获取上传凭证
- `commit_uploaded_file` — 提交上传文件

## Installation

```bash
npm install openclaw-dingtalk-doc
```

## Configuration

### Option 1: As MCP Server in OpenClaw

Add to your `openclaw.json`:

```json
{
  "mcp": {
    "servers": {
      "dingtalk-doc": {
        "transport": "streamable-http",
        "url": "YOUR_DINGTALK_DOC_MCP_ENDPOINT"
      }
    }
  }
}
```

### Option 2: As OpenClaw Plugin

Add to your `openclaw.json`:

```json
{
  "plugins": {
    "installs": {
      "openclaw-dingtalk-doc": {
        "source": "npm",
        "spec": "openclaw-dingtalk-doc"
      }
    }
  }
}
```

### Environment Variable

You can also set the MCP endpoint via environment variable:

```bash
export DINGTALK_DOC_MCP_URL="YOUR_DINGTALK_DOC_MCP_ENDPOINT"
```

## License

MIT
