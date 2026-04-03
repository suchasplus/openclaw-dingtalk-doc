# openclaw-dingtalk-doc

[![Coverage](https://img.shields.io/badge/coverage-94%25-brightgreen)](https://github.com/suchasplus/openclaw-dingtalk-doc)

[中文版](README.md)

Unofficial DingTalk Doc - OpenClaw plugin that integrates DingTalk Doc (AliDocs) MCP tools into OpenClaw Agent workflows.

## Motivation

DingTalk's official CLI does not yet support DingTalk Doc operations.

Cursor / Claude Code / Codex can use DingTalk MCP directly, but OpenClaw cannot.

OpenClaw since version 2026.3.31 supports MCP Client integration, however:

- A successfully configured MCP server only means OpenClaw recognizes the MCP endpoint
- Whether MCP tools can be called by the main agent depends on whether they are registered as tools and pass the global/agent allow-deny rules
- Whether MCP tools can be called by subagents requires passing an additional layer of `tools.subagents.tools.allow/deny`

The most direct way to confirm the final tool name is not `openclaw mcp get`, but the `/tools` output in the current session. Because `openclaw mcp get` only shows the registration definitions in `mcp.servers`; the official docs clearly state that `/mcp` just writes the MCP server definition into config. To see what tools the current agent can actually use in this session, check `/tools`, which displays the runtime-reachable tools, not the static config.

So although DingTalk Doc MCP was "registered in the config", it was not discovered and injected as callable tools at runtime. `/tools` doesn't show them because they were never loaded into the model's tool surface.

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
npx -y openclaw-dingtalk-doc install
```

Uninstall:

```bash
npx -y openclaw-dingtalk-doc uninstall
```

Run `openclaw gateway restart` after install/uninstall to apply changes.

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
