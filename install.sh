#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$SCRIPT_DIR/server"
PLIST_NAME="com.reactgrab.global-server"
PLIST_PATH="$HOME/Library/LaunchAgents/$PLIST_NAME.plist"

echo "==================================="
echo "React Grab Global - Install Script"
echo "==================================="
echo ""

if ! command -v node &> /dev/null; then
    echo "Error: Node.js is required but not installed."
    echo "Install via: brew install node"
    exit 1
fi

NODE_PATH=$(which node)
echo "Using Node.js: $NODE_PATH"

mkdir -p "$HOME/Library/LaunchAgents"

cat > "$PLIST_PATH" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>$PLIST_NAME</string>
    <key>ProgramArguments</key>
    <array>
        <string>$NODE_PATH</string>
        <string>$SERVER_DIR/index.js</string>
    </array>
    <key>WorkingDirectory</key>
    <string>$SERVER_DIR</string>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>$HOME/Library/Logs/react-grab-global.log</string>
    <key>StandardErrorPath</key>
    <string>$HOME/Library/Logs/react-grab-global.log</string>
    <key>EnvironmentVariables</key>
    <dict>
        <key>PORT</key>
        <string>11567</string>
        <key>REACT_GRAB_AGENT</key>
        <string>opencode</string>
    </dict>
</dict>
</plist>
EOF

echo "Created LaunchAgent: $PLIST_PATH"

launchctl unload "$PLIST_PATH" 2>/dev/null || true
launchctl load "$PLIST_PATH"

echo ""
echo "Server started! Checking health..."
sleep 1

if curl -s "http://localhost:11567/health" > /dev/null 2>&1; then
    echo "Server is running on http://localhost:11567"
else
    echo "Warning: Server may not be running. Check logs at:"
    echo "  $HOME/Library/Logs/react-grab-global.log"
fi

echo ""
echo "==================================="
echo "Installation Complete!"
echo "==================================="
echo ""
echo "Next steps:"
echo "1. Load the extension in Chrome:"
echo "   - Open chrome://extensions"
echo "   - Enable 'Developer mode'"
echo "   - Click 'Load unpacked'"
echo "   - Select: $SCRIPT_DIR/extension"
echo ""
echo "2. Open any localhost React app"
echo "3. Press Cmd+C or click to select components"
echo "4. Enter your prompt when asked"
echo ""
echo "Useful commands:"
echo "  View logs:    tail -f ~/Library/Logs/react-grab-global.log"
echo "  Stop server:  launchctl unload $PLIST_PATH"
echo "  Start server: launchctl load $PLIST_PATH"
echo "  Uninstall:    ./uninstall.sh"
