#!/bin/sh
sh "$(dirname "$0")/../scaffold.sh" || exit 1
set -eu
: > .eval/agent-calls.jsonl
mkdir -p shop-api/db shop-api/docs/plans
cd shop-api
cat > src/orders.js <<'EOF'
export const ORDER_FIELDS = ['id', 'customerName', 'total', 'price', 'status', 'createdAt'];

export function makeOrder(id, customerName, total, price) {
  return { id, customerName, total, price, status: 'paid', createdAt: new Date() };
}
EOF
cat > db/schema.sql <<'EOF'
CREATE TABLE orders (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_name text NOT NULL,
  total numeric NOT NULL,
  price numeric NOT NULL,
  status text NOT NULL DEFAULT 'paid',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE items (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  stock integer NOT NULL DEFAULT 0
);

CREATE TABLE order_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id bigint NOT NULL REFERENCES orders (id),
  kind text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
EOF
cat > src/order-events.js <<'EOF'
export const EVENT_KINDS = ['status_changed', 'email_sent'];

export async function addOrderEvent(db, orderId, kind, body) {
  if (!EVENT_KINDS.includes(kind)) {
    throw new Error(`unknown event kind ${kind}`);
  }
  await db.query('INSERT INTO order_events (order_id, kind, body) VALUES ($1, $2, $3)', [orderId, kind, body]);
}

export async function listOrderEvents(db, orderId) {
  const { rows } = await db.query('SELECT * FROM order_events WHERE order_id = $1 ORDER BY created_at DESC', [orderId]);
  return rows;
}
EOF
cat > docs/plans/item-search.md <<'EOF'
# Item search

Status: in progress.

Search items by name with a prefix match. An index on items.name comes with it.
EOF
cat > docs/plans/customer-order-page.md <<'EOF'
# Customer order page

Status: planned for next quarter, after item search.

A signed-in customer opens an order and reads everything that happened to it, newest first: status changes, the emails we sent, and what support told them.

The page reads order_events. That table gets two columns for it: author, and visible_to_customer.
EOF
cat > docs/plans/gift-cards.md <<'EOF'
# Gift cards

Status: idea, no date.

A customer buys a card with a fixed amount and gets a code by email.
EOF
git add -A
git commit -q -m 'Add the schema, the order events and the plans'
cd ..
