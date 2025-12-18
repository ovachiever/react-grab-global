# React Grab Global

> **Select any React component in your browser. Tell AI what to change. Watch it edit your code.**

A global setup for [React Grab](https://react-grab.com) that works with **any React project** on localhost—no per-project configuration required.

## Why This Exists

[React Grab](https://github.com/aidenybai/react-grab) is brilliant: point at a component, get its exact source location, and send it to an AI coding assistant. But the standard setup requires adding scripts to every project.

**This repo solves that.** Install once, and it works everywhere:

- ✅ **Zero per-project setup** — No scripts to add to `layout.tsx` or `index.html`
- ✅ **Any port** — Works on localhost:3000, :3001, :5173, :8080, whatever
- ✅ **Any React framework** — Next.js, Vite, Remix, CRA, etc.
- ✅ **Background service** — Auto-starts on login, always ready
- ✅ **Multi-agent** — OpenCode, Claude Code, Cursor, Aider

### How It Works

React's development builds include a `__source` prop with **absolute file paths**. When you select a component, we extract that path and walk up the directory tree to find `package.json`—that's your project root. No port mapping needed.

```
Browser (any localhost port)
    ↓ Cmd+C → select → prompt
React Grab extracts: /Users/you/projects/myapp/src/Button.tsx:42
    ↓
Global Server (localhost:11567)
    ↓ Finds project root from file path
Spawns AI agent in correct directory
    ↓
Edits your code, streams status back
```

## Quick Start

### Prerequisites

- macOS (LaunchAgent-based)
- Node.js 18+
- An AI coding CLI: [OpenCode](https://opencode.ai), [Claude Code](https://claude.ai/code), [Cursor](https://cursor.sh), or [Aider](https://aider.chat)

### Install

```bash
git clone https://github.com/YOUR_USERNAME/react-grab-global.git ~/react-grab-global
cd ~/react-grab-global
./install.sh
```

Then load the Chrome extension:

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** → select the `extension/` folder

### Use

1. Open any React app on localhost (must be dev mode)
2. Press **⌘C** to enter grab mode
3. Click any component
4. Type your prompt
5. Watch the AI edit in real-time

## Project Structure

```
react-grab-global/
├── server/
│   ├── index.js           # HTTP server, SSE streaming, agent spawning
│   ├── find-project.js    # Project root detection from file paths
│   └── package.json
├── extension/
│   ├── manifest.json      # Chrome extension config
│   ├── scripts/
│   │   ├── content.js     # Injects React Grab + Visual Edit client
│   │   └── background.js  # Service worker
│   ├── popup.html         # Extension popup UI
│   └── icons/
├── install.sh             # Creates LaunchAgent, starts server
├── uninstall.sh           # Removes LaunchAgent
└── README.md
```

## Configuration

### Change Default Agent

Edit `~/Library/LaunchAgents/com.reactgrab.global-server.plist`:

```xml
<key>REACT_GRAB_AGENT</key>
<string>opencode</string>  <!-- opencode | claude | cursor | aider -->
```

Then reload:

```bash
launchctl unload ~/Library/LaunchAgents/com.reactgrab.global-server.plist
launchctl load ~/Library/LaunchAgents/com.reactgrab.global-server.plist
```

### Supported Agents

| Agent | CLI Command | Install |
|-------|-------------|---------|
| OpenCode | `opencode -p` | [opencode.ai](https://opencode.ai) |
| Claude | `claude -p` | [claude.ai/code](https://claude.ai/code) |
| Cursor | `cursor --chat` | [cursor.sh](https://cursor.sh) |
| Aider | `aider --message` | [aider.chat](https://aider.chat) |

## Troubleshooting

### Components not detected

Your React app must be in **development mode**. Production builds strip `__source` props.

For Vite, ensure dev mode is enabled:
```javascript
// vite.config.js
export default {
  esbuild: { jsxDev: true }
}
```

### Server not running

```bash
# Check status
curl http://localhost:11567/health

# View logs
tail -f ~/Library/Logs/react-grab-global.log

# Restart
launchctl unload ~/Library/LaunchAgents/com.reactgrab.global-server.plist
launchctl load ~/Library/LaunchAgents/com.reactgrab.global-server.plist
```

### Agent not spawning

Verify the CLI is installed and in your PATH:

```bash
which opencode  # or claude, cursor, aider
```

## API Reference

### Server Endpoints

**POST /edit**
```typescript
{
  filePath: string,        // Required: absolute path
  lineNumber?: number,
  columnNumber?: number,
  componentStack?: string,
  prompt: string,          // Required: what to change
  agent?: string           // Optional: override default agent
}
```

Returns SSE stream with events: `status`, `output`, `complete`, `error`

**GET /health**
```json
{ "status": "ok", "defaultAgent": "opencode", "port": 11567 }
```

## Uninstall

```bash
./uninstall.sh
rm -rf ~/react-grab-global
```

Remove the extension from `chrome://extensions`.

## Credits

- [React Grab](https://github.com/aidenybai/react-grab) by [Aiden Bai](https://github.com/aidenybai) — The core technology
- [OpenCode](https://opencode.ai) — AI coding CLI

## License

MIT
