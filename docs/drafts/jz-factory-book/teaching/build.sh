#!/usr/bin/env bash
# Builds the teaching edition with both tools under trial.
# Needs: mdbook 0.5.x and mdbook-quiz 0.5.x on PATH (cargo install mdbook-quiz --locked), Node 22.
set -euo pipefail
cd "$(dirname "$0")"
(cd starlight && npm ci --silent && npm run build)            # -> starlight/dist
cp starlight/node_modules/mermaid/dist/mermaid.min.js mdbook/
(cd mdbook && mdbook build)                                    # -> build/mdbook
python3 fix-fffd.py build/mdbook/quiz/quiz-embed.iife.js build/mdbook/mermaid-*.min.js starlight/dist/mermaid.min.js
