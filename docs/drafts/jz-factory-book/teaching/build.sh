#!/usr/bin/env bash
# Builds the teaching edition with Astro Starlight (chosen on 10 December 2026; mdBook was tried on the pilot).
# Needs Node 22. Output: starlight/dist, ready to publish as a static site.
set -euo pipefail
cd "$(dirname "$0")"
(cd starlight && npm ci --silent && rm -rf dist && npm run build)   # D2 diagrams, content, site, relative URLs
# The page host wraps the front page in a light skeleton: publish our own front page, with its own dark mode.
python3 landing/make.py Starlight starlight/dist/index.html
