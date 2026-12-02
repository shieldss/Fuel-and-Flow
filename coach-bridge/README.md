# Private Connected ChatGPT for Fuel & Flow

Fuel & Flow remains on GitHub Pages and its diary remains local to the browser. This optional, single-owner Cloudflare Worker holds only the latest prompt you explicitly share and a pending meal-plan draft. Both expire after 24 hours. ChatGPT can read the shared request and stage a draft, but cannot change your food logs or apply a plan. Clear the bridge from **ChatGPT → Manage connection → Clear shared data**. This does not erase data from ChatGPT conversation history.

## Before deployment

- Use a Cloudflare account you are authorized to use for this project. Verify it is on **Workers Free** before creating anything. Don't upgrade the plan. The bridge uses Workers, a dedicated KV namespace for OAuth, and a SQLite Durable Object. Free-tier limits may interrupt service; there is no paid API fallback.
- This deploys a **new** Worker named `fuel-and-flow-coach`. Do not reuse a push Worker or its credentials.
- An eligible ChatGPT workspace must allow a custom MCP plugin using OAuth. Set it up on the web; test mobile separately. If you use a work workspace, use only the built-in sample until you have confirmed the workspace and hosting arrangement are appropriate for your personal data. There is no OpenAI API key.

## One-time deployment from your signed-in Mac

Use Node.js 22 or newer. Use your existing Wrangler session; don't run `wrangler logout`.

```sh
cd ~/fuel-and-flow-push
git pull --ff-only
cd coach-bridge
npm ci
npx wrangler whoami
cp -n wrangler.example.toml wrangler.toml
```

1. Set `account_id = "…"` at the top of your local `wrangler.toml` to pin the intended account shown by `wrangler whoami`. Use your account’s existing `workers.dev` subdomain (the last label before `.workers.dev` in the push Worker address, if they share an account). Replace `YOUR-SUBDOMAIN` in `MCP_RESOURCE`. The resource must end in `/mcp`.
2. Run `npx wrangler kv namespace create fuel-and-flow-coach-oauth` once. Replace `REPLACE_WITH_DEDICATED_NAMESPACE_ID` in `wrangler.toml` with the returned namespace ID. Reuse that namespace on future deployments.
3. Run these commands once to generate two separate keys and deploy. The file is ignored by Git and readable only by your user. Keep it private and do not send it in chat. If deploying fails, rerun only the deploy line to keep the same keys.

```sh
(umask 077; node --input-type=module -e "import {randomBytes} from 'node:crypto'; import {writeFileSync} from 'node:fs'; writeFileSync('.dev.vars.coach.json',JSON.stringify({DEVICE_KEY:randomBytes(32).toString('hex'),CONNECT_KEY:randomBytes(32).toString('hex')}),{flag:'wx',mode:0o600});")
npx wrangler deploy --secrets-file .dev.vars.coach.json
```

4. After it deploys, open **Fuel & Flow → ChatGPT → Set up connection**. Use the deployed Worker URL (without `/mcp`) and **DEVICE_KEY**, then **Test and save**. The device key is stored on that browser, not in app backups. Use it only in Fuel & Flow.
5. On ChatGPT web, in the intended workspace, go to **Plugins → + → Add custom MCP server**. Set the name to **Fuel & Flow**, the endpoint to the deployed Worker URL plus `/mcp`, and authentication to **OAuth** using the ChatGPT metadata document option (CIMD) when shown. Only the canonical ChatGPT client and stable callback are accepted. On the Worker approval page, use **CONNECT_KEY**, never **DEVICE_KEY**. Leave it private; do not publish to the workspace directory for a personal test. If the workspace doesn't let you add or use the plugin, stop rather than changing its permissions.
6. In Fuel & Flow tap **Send a sample request**. In a new ChatGPT conversation, ask **“@Fuel & Flow read my latest sample request and send back a test draft.”** Then tap **Get ChatGPT draft** in Fuel & Flow. Expect **Sample draft received** with seven days and no Apply button. Confirm this once in the Android ChatGPT app as well before using real context.

After validation, pick **Review results** or **Plan a week** in Fuel & Flow, then **Preview and share**. You can remove private details before sending. For planning, ask the plugin to stage the result, then retrieve and review it in Fuel & Flow. Using the existing import confirmation replaces plans for that week; eaten food and check-ins stay unchanged.

For updates, reuse the same config, KV namespace, and keys. Never copy credentials into the example config or an issue. To invalidate existing ChatGPT grants, increment `AUTH_GENERATION` and redeploy, then reconnect. `DEVICE_KEY` is independent; rotate if it is lost. To pause or remove the connection, clear data, forget this device, then disconnect the plugin in ChatGPT.

## Tests

```sh
npm ci
node --test runtime.test.js
npx wrangler deploy --dry-run --config wrangler.example.toml
```

The runtime test uses synthetic data and a stub representing ChatGPT’s client metadata. It does not claim a real ChatGPT or Android connection.
