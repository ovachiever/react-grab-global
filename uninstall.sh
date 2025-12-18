#!/bin/bash

PLIST_NAME="com.reactgrab.global-server"
PLIST_PATH="$HOME/Library/LaunchAgents/$PLIST_NAME.plist"

echo "Uninstalling React Grab Global..."

if [ -f "$PLIST_PATH" ]; then
    launchctl unload "$PLIST_PATH" 2>/dev/null || true
    rm "$PLIST_PATH"
    echo "Removed LaunchAgent"
else
    echo "LaunchAgent not found"
fi

echo ""
echo "Server stopped. To remove files completely:"
echo "  rm -rf ~/Documents/react-grab-global"
echo ""
echo "To remove the Chrome extension:"
echo "  1. Open chrome://extensions"
echo "  2. Find 'React Grab Global' and click Remove"
