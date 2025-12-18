# Contributing

Thanks for your interest in contributing!

## Development Setup

1. Clone the repo
2. Start the server in dev mode:
   ```bash
   cd server
   node --watch index.js
   ```
3. Load the extension in Chrome (`chrome://extensions` → Load unpacked)

## Project Structure

- **server/** — Node.js HTTP server that receives edit requests and spawns AI agents
- **extension/** — Chrome extension that injects React Grab into localhost pages

## Adding a New Agent

Edit `server/index.js` and add to the `AGENTS` object:

```javascript
const AGENTS = {
  // ... existing agents
  myagent: { cmd: 'myagent-cli', args: ['--prompt'] }
};
```

The agent CLI should accept a prompt as the last argument after `args`.

## Icons

The extension icons are placeholders. If you'd like to contribute proper icons:

- **icon16.png** — 16×16 pixels
- **icon48.png** — 48×48 pixels  
- **icon128.png** — 128×128 pixels

Source SVG is in `extension/icons/icon.svg`.

## Testing

1. Run a React app in dev mode on localhost
2. Open the app in Chrome with the extension loaded
3. Press ⌘C and verify component selection works
4. Enter a prompt and verify the agent is spawned correctly

## Pull Requests

1. Fork the repo
2. Create a feature branch
3. Make your changes
4. Test locally
5. Submit a PR with a clear description

## Code Style

- ES Modules (`import`/`export`)
- No build step for server (plain Node.js)
- Keep dependencies minimal (server has zero npm deps)
