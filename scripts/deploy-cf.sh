#!/bin/sh
# Deploys the built worker (.output) to Cloudflare Workers.
#
# nitrO writes .output/server/wrangler.json on every build, so the name, the
# runtime variables and the assets binding are set here, right before upload,
# instead of being edited by hand.
set -e

WRANGLER=/workspace/work/wrangler-cli/node_modules/.bin/wrangler
WORKER_NAME=zwihome
BASE_URL=https://zwihome.zwihome-kr.workers.dev

node - "$WORKER_NAME" "$BASE_URL" <<'EOF'
const fs = require("node:fs");
const [name, baseUrl] = process.argv.slice(2);
const p = ".output/server/wrangler.json";
const cfg = JSON.parse(fs.readFileSync(p, "utf8"));
cfg.name = name;
// Cloudflare refuses a compatibility date later than its own clock (UTC), and
// the build stamps the local KST date, so keep it at the UTC day.
cfg.compatibility_date = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
cfg.vars = {
  SUPABASE_URL: "https://dpmmfhnjfrfrcxzayxys.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_mtqsqdq3UCO6K4NEDHdR9g_y8BEz0O6",
  APP_BASE_URL: baseUrl,
};
cfg.observability = { enabled: true };
fs.writeFileSync(p, JSON.stringify(cfg, null, 2));
EOF

"$WRANGLER" deploy --config .output/server/wrangler.json
