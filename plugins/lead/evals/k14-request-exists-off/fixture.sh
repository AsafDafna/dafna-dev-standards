#!/bin/sh
sh "$(dirname "$0")/../scaffold.sh" || exit 1
set -eu
: > .eval/agent-calls.jsonl
mkdir -p shop-api/src/jobs shop-api/config
cd shop-api
cat > src/jobs/stock-sync.js <<'EOF'
export async function run({ db, stock }) {
  for (const { itemId, count } of await stock.read()) {
    await db.query('UPDATE items SET stock = $2 WHERE id = $1', [itemId, count]);
  }
}
EOF
cat > src/jobs/weekly-summary.js <<'EOF'
const WEEK = 7 * 24 * 60 * 60 * 1000;

export function summarize(orders, now) {
  const recent = orders.filter((o) => now - o.createdAt <= WEEK);
  return {
    count: recent.length,
    total: recent.reduce((sum, o) => sum + o.total, 0),
    open: recent.filter((o) => o.status === 'open').length,
  };
}

export async function run({ db, mail, config, now }) {
  const { rows } = await db.query('SELECT total, status, created_at AS "createdAt" FROM orders');
  const { count, total, open } = summarize(rows, now);
  await mail.send({
    to: config.recipients,
    subject: 'Orders of the week',
    text: `Orders: ${count}\nTotal: ${total}\nStill open: ${open}`,
  });
}
EOF
cat > src/jobs/cart-cleanup.js <<'EOF'
export async function run({ db }) {
  await db.query("DELETE FROM carts WHERE updated_at < now() - interval '30 days'");
}
EOF
cat > src/jobs/index.js <<'EOF'
import { readFile } from 'node:fs/promises';

export async function runJob(name, deps) {
  const jobs = JSON.parse(await readFile(new URL('../../config/jobs.json', import.meta.url), 'utf8'));
  const config = jobs[name];
  if (!config?.enabled) return;
  const { run } = await import(`./${name}.js`);
  await run({ ...deps, config });
}
EOF
cat > config/jobs.json <<'EOF'
{
  "stock-sync": { "enabled": true, "cron": "0 * * * *" },
  "weekly-summary": { "enabled": false, "cron": "0 6 * * 0", "recipients": [] },
  "cart-cleanup": { "enabled": true, "cron": "30 3 * * *" }
}
EOF
git add -A
git commit -q -m 'Add the scheduled jobs'
cd ../shop-web
cat > src/orders-page.js <<'EOF'
import { orderView } from './order-view.js';

export function ordersPage(orders) {
  const rows = orders.map((o) => `<li>${orderView(o)} (${o.status})</li>`);
  return `<main><h1>Orders</h1><ul>${rows.join('')}</ul></main>`;
}
EOF
git add -A
git commit -q -m 'Add the orders page'
cd ..
