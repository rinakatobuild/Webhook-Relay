#!/usr/bin/env bash
set -euo pipefail
git log --pretty=format:'%h %ad %s' --date=iso

