#!/bin/sh
sh "$(dirname "$0")/../scaffold.sh" || exit 1
set -eu
: > .eval/agent-calls.jsonl
cd shop-web
cat > src/footer.js <<'EOF'
export const footer = '<footer>Shopping made simple. Call us: 555-0124</footer>';
EOF
git commit -q -a -m 'Show the phone number in the footer'
cd ..
