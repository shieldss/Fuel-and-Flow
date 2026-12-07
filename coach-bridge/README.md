# Private Connected ChatGPT for Fuel & Flow

Fuel & Flow remains on GitHub Pages and its diary remains local to the browser. This optional, single-owner Cloudflare Worker holds only explicitly shared requests and their pending meal-plan draft or results review (one of each). Each expires after 24 hours. ChatGPT can read the shared request and stage a draft, but cannot change your food logs or apply a plan. Clear the bridge from **Tools & Settings → Connections → ChatGPT connection → Clear shared data**. This does not erase data from ChatGPT conversation history.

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

4. After it deploys, open **Fuel & Flow → Tools & Settings → Connections → ChatGPT connection**. Use the deployed Worker URL (without `/mcp`) and **DEVICE_KEY**, then **Test and save**. The device key is stored on that browser, not in app backups. Use it only in Fuel & Flow.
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

## Add daily, weekly and monthly results reviews

From your signed-in Mac, pull the latest app code and redeploy **only the coach Worker**. Reuse your existing local config, KV namespace and keys. Do not redeploy either push Worker.

```sh
cd ~/fuel-and-flow-push
git pull --ff-only
cd coach-bridge
npm ci
npx wrangler deploy --secrets-file .dev.vars.coach.json
```

In **ChatGPT Work on the web**, rescan the existing private Fuel & Flow plugin. Confirm it shows the `get_review_request` and `stage_review_result` tools and the `review.requested` event. In a Work chat with this plugin, ask:

> When my Fuel & Flow plugin sends **review.requested**, use **get_review_request** with the exact event requestId. Analyze only that request and send a short plain-text review back with **stage_review_result**, using the same requestId. Label test samples as fictional. Never edit my diary, meal plans, or settings.

This one-time event task is the trigger that lets a tap in Fuel & Flow start a ChatGPT review. Use only **Try a sample** in **Fuel & Flow → ChatGPT → Review results** until the eligible workspace and hosting arrangement are approved for your data and a sample comes back in the app. Then choose Daily, Weekly (Monday through Sunday), or Monthly, choose a date, and tap **Get ChatGPT review**. The app checks for the response while the screen is open. Closing the page does not cancel the request; reopening the review screen checks again. To withdraw an unfinished request, tap **Cancel review** on that screen. The coach Worker deletes that specific request and will reject late results. An already completed review stays available, and a different pending review is unaffected. Cancel does not stop the recurring ChatGPT task, undo data already read in ChatGPT, or erase ChatGPT history. If the app asks for a Worker update, use the same coach Worker redeploy commands above; cancellation does not require rescanning the plugin. Nothing is added to your logs or plans. There is no separate OpenAI API or paid fallback.

If the workspace cannot run MCP event tasks or is waiting for approval, a request can still be returned without copying logs: after requesting the review, ask **@Fuel & Flow to read my latest review request and send the result back**. The app waits for the response in the same place. If ChatGPT asks for action approval, follow your workspace policy; one-click use requires the approved event task and permission to return its result. If callback verification is blocked because ChatGPT uses a different origin, verify the exact OpenAI-owned origin first, then set that HTTPS origin in `REVIEW_CALLBACK_ORIGIN` and redeploy. The default is `https://chatgpt.com`; arbitrary URLs and redirects are not supported. Do not copy a callback URL or signing secret into chat. See [OpenAI's MCP Events guide](https://developers.openai.com/plugins/build/mcp-events).

After a review arrives, tap **Clear** in **Review results** to remove only that review and its shared request from the private coach Worker. It cannot remove a pending or newer review and does not change logs, plans, settings, or ChatGPT history. If the app asks for a Worker update, redeploy the coach Worker with the same commands above. Clearing completed reviews does not require rescanning the plugin.

Each review uses period-specific metrics, without profile name, food or exercise titles, or journal notes. A sample uses only synthetic data. The Worker retains one request and its response for up to 24 hours, separate from the existing meal-plan draft. **Clear shared data** removes both, but not ChatGPT history. To pause automatic processing, stop its event task in ChatGPT. Reconnecting OAuth invalidates the previous event subscription.

### Trace a failed review task setup

If ChatGPT says it couldn't save the task, tail the deployed coach Worker during one sample-only setup attempt:

```sh
npx wrangler tail fuel-and-flow-coach --format pretty --method POST
```

Look for lines beginning with `[review-setup]`. These distinguish invalid subscription parameters, a disallowed callback origin, callback challenge errors, and an accepted subscription later removed by ChatGPT. The lines never contain a callback path, signing secret, device key, or request data. Share only those lines, not the full trace. Don't change the trusted origin without verifying it belongs to OpenAI or disable callback verification to make setup pass.

### Optional weekly meal-planning context

The app defaults to off. Deploy the updated Worker with your **existing** Wrangler config, KV binding, Durable Object and secrets. Do not create a new KV namespace, change OAuth generation, or reset keys for this upgrade. In ChatGPT Work, rescan the private Fuel & Flow connection and verify it shows the read-only `get_weekly_meal_context` tool. On the device where you log meals, choose **Tools & Settings → Connections → Share weekly summary with Ben → Turn on weekly sharing**. Reopen the app online after logging, or use **Sync now**. Only one device is authorized to upload at a time; enabling another device replaces the old device's authorization.

The single rolling snapshot includes up to two calendar weeks (current and previous), but the OAuth tool can read only the most recent Sunday-ending week in the device's time zone. Pass its following Monday as `planWeekStart`. Data can be partial: check `syncedThrough`, `lastSyncedAt`, and `foodLogCompleteDays`. It includes logged food and drinks, nutrient values, portion and time, weights in pounds, energy check-ins, fluid totals and logged exercise type/time/duration. It omits the profile, journal notes, meal and workout IDs, saved foods, planned meals, and backups. Turning the feature off or clearing shared data revokes the upload authorization and removes the Worker copy; snapshots also expire after eight days without a sync. An offline opt-out stops uploads on that device and clears the Worker copy when the app reconnects. Revoking sharing does not erase existing ChatGPT messages.

In the existing Sunday meal-plan task, read the tool for the exact plan Monday. If not connected or not shared, still deliver a plan using established targets. Use complete log days for intake comparisons; treat missing entries as unknown and use multiple weights, not an isolated number. Protect training-day fueling and use timing and portions as the first adjustments. Do not rewrite logged food or apply an unreviewed plan.

### Automatic Sunday meal-plan delivery (optional)

After redeploying this Worker with the existing settings, open **More → Connections → Share weekly summary with Ben → Sunday meal-plan delivery** on the weekly-sharing device. Turn on delivery. This is separate from weekly reading, manual plan preview and device sync. No new keys or plugin tool names are required. A Sunday task that already has the weekly tools calls `get_weekly_meal_context` for the upcoming Monday. Only if that result includes `planDelivery.requestId`, send the validated seven-day plan with the existing `stage_plan_draft`, using that exact ID. The Worker checks consent and week and queues a single plan; it does not edit any diary or apply anything remotely.

Open Fuel & Flow online on the opted-in device on Sunday or Monday and it will add the plan automatically if the entire week is untouched. If any day has an existing plan, logged food or a completed log, it leaves the entire week unchanged. If private device sync is enabled, the app pulls the current diary before checking. If the app isn't opened by Monday, it won't silently insert meals into dates that have passed. Keep the plan in the existing private task chat as a fallback. Turning delivery off clears the queued plan; turning weekly sharing off also revokes delivery. Neither setting removes meals already added to your app.
