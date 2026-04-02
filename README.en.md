# openclaw-dingtalk-doc

Unofficial DingTalk Doc - OpenClaw plugin that integrates DingTalk Doc (AliDocs) MCP tools into OpenClaw Agent workflows.

## Why This Project

DingTalk claims to have developed a CLI, but the most commonly used DingTalk Doc still has no support!

Cursor / Claude Code / Codex can all use DingTalk MCP directly out of the box!

But OpenClaw can't make it work!

OpenClaw since version 2026.3.31 already supports MCP Client integration, however:

- MCP server configured successfully only means OpenClaw recognizes the MCP endpoint
- Whether MCP tools can be called by the main agent depends on whether they are registered as tools and pass the global/agent allow-deny rules
- Whether MCP tools can be called by subagents requires passing an additional layer of `tools.subagents.tools.allow/deny`

The most direct way to confirm the final tool name is not `openclaw mcp get`, but the `/tools` output in the current session. Because `openclaw mcp get` only shows the registration definitions in `mcp.servers`; the official docs clearly state that `/mcp` just writes the MCP server definition into config. What tools the current agent can actually use in this session is shown by `/tools`, which displays the runtime-reachable tools, not the static config.

So although DingTalk Doc MCP was "registered in the config", it was not discovered and injected as callable tools at runtime. That's why `/tools` doesn't show them — it's not that you didn't find the right name, they were simply never loaded into the model's tool surface.

Therefore, following the openclaw-lark pattern, this plugin was developed to expose and inject tools into the OpenClaw Agent Turn, enabling OpenClaw to perform DingTalk Doc automation tasks.

[DingTalk Doc MCP Page](https://aihub.dingtalk.com/#/detail?instanceId=377958&detailType=instanceMcpDetail&mcpId=9629)

## Features

Wraps all 15 DingTalk Doc MCP tools and registers them as OpenClaw tools:

**Document Tools**
- `create_document` — Create an online document
- `get_document_content` — Get document content (Markdown)
- `get_document_info` — Get document metadata
- `update_document` — Update document content
- `search_documents` — Search documents

**Block Tools**
- `list_document_blocks` — List document blocks
- `insert_document_block` — Insert a block
- `update_document_block` — Update a block
- `delete_document_block` — Delete a block

**File Tools**
- `create_file` — Create a file or folder
- `create_folder` — Create a folder
- `list_nodes` — List child nodes
- `download_file` — Get download credentials
- `get_file_upload_info` — Get upload credentials
- `commit_uploaded_file` — Commit an uploaded file

## Installation

Requires OpenClaw version 2026.3.31 or later, along with MCP configuration (see below).

Configure MCP first, then install this plugin:

```bash
npm install openclaw-dingtalk-doc
```

Finally run `openclaw gateway restart`.

## Configuration

### CLI

```bash
openclaw mcp set dingtalk-doc '{ "transport": "streamable-http", "url": "https://mcp-gw.dingtalk.com/server/$YOUR_PERSONAL_PATH?key=$YOUR_PERSONAL_KEY" }'
```

### Config File

Add to your `openclaw.json`:

```json
{
  "mcp": {
    "servers": {
      "dingtalk-doc": {
        "transport": "streamable-http",
        "url": "https://mcp-gw.dingtalk.com/server/$YOUR_PERSONAL_PATH?key=$YOUR_PERSONAL_KEY"
      }
    }
  }
}
```

## License

MIT
