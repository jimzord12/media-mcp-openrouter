#!/usr/bin/env bash
# Builds the teaching edition with Astro Starlight (chosen on 10 December 2026; mdBook was tried on the pilot).
# Needs Node 22. Output: starlight/dist, ready to publish as a static site:
#   dist/index.html      the front page (the page host wraps it in a light skeleton, so it carries its own dark mode)
#   dist/b<hash>/...     the whole book, in a folder named after its content, so no reader ever gets a stale page
set -euo pipefail
cd "$(dirname "$0")"
(cd starlight && npm ci --silent && rm -rf dist && npm run build)   # D2 diagrams, content, site, relative URLs
cd starlight/dist
HASH=b$(find . -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum | cut -c1-8)
mkdir "$HASH" && find . -mindepth 1 -maxdepth 1 ! -name "$HASH" -exec mv {} "$HASH"/ \;
cd ../..
python3 landing/make.py Starlight starlight/dist/index.html "$HASH"
echo "book folder: $HASH"
