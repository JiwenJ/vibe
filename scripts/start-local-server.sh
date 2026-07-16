#!/bin/zsh

export PATH="/Users/jiangjiwen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/usr/local/bin:/usr/bin:/bin"
cd "/Users/jiangjiwen/Desktop/Scam/vibe"
exec ./node_modules/.bin/vinext start --hostname 0.0.0.0 --port 3000
