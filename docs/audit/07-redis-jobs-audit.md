# Report 7: Redis and background jobs audit

## Redis initialization

`backend/src/common/services/redis.service.js`:

- Singleton ioredis client, `lazyConnect: true`
- Retry up to 5 times, then disable cache (lines 18–24)
- Connect failure falls back to no-cache mode (lines 37–39)
- get/set/del swallow errors
- `setNx` returns `true` if client is missing or SET throws (lines 62–75)

Fail-open cache reads are reasonable. Fail-open **locks** are not: callers treat `true` as “lock acquired”.

## Key patterns and TTLs

| Pattern | TTL | Use |
|---|---|---|
| `flow:campaign:*` / `flow:config:*` | ~600s, invalidated on campaign edit | funnel cache |
| `flow:detect:result:{visitId}` | 60s | detect cache |
| `flow:vlock:{campaignId}:{rcid}` | 8s | visit dedup |
| `otp:pending:{visitId}:{phone}` | 900s | OTP txn |
| `otp:send-limit:{msisdn}` | 24h hash | send cap |
| `ratelimit:ip/visit` | 60s | OTP send limit |
| `bruteforce:ip/visit` | 600s | OTP verify |
| `capping:*` | period-based, up to 365d | conversion caps |
| `approval:*` | ~8d | payout hold |
| `callback:idempotency:{key}` | 7d | billing callback |
| `checksub:delayed:lock:{msisdn}` | 30s | delayed checksub |
| `alert:zero_conv:cooldown:{operatorId}` | cooldown minutes | alerts |
| `otp:{mobile}` | 5 min | **public test module** |

Naming is mostly prefixed and readable. There is no global key catalog.

## Cache consistency

Campaign edits call `invalidateFlowCampaignCache`. Detect cache is short-lived. There is no stampede protection beyond short TTLs. If Redis is down, funnel falls back to DB — good — except locks fail open.

Admin cache UI can `flushDb` (`admin.service.js`). That is powerful and correctly admin-gated, but a mistaken “all” clear drops OTP/capping/locks too.

## BullMQ

Only the zero-conversion alert worker uses BullMQ (`zero-conversion-alert.worker.js` line 1).

- Queues: `zero-conv-check`, `zero-conv-notify`
- Repeatable check job, concurrency 1 / 5
- Notify retries: 3, exponential backoff
- Retention: removeOnComplete/Fail 100
- Cooldown key is set **before** enqueue, which reduces duplicates but can suppress a retry if enqueue fails after SET
- Notify jobs have no stable `jobId`

BullMQ is otherwise unused. Delayed checksub and analytics use `cron`, not queues.

## Cron workers

| Worker | Schedule | Notes |
|---|---|---|
| `analytics.scheduler.js` | daily 00:05 IST | rollup daily_stats |
| `delayed-checksub.worker.js` | every minute | Redis tick lock 55s; in-process fallback if Redis down |
| alert worker | BullMQ repeatable | started from `server.js` |

`server.js` starts all three in-process. No shutdown hook stops them.

## Delayed checksub issues

- Lock key is MSISDN, so two campaigns sharing a phone serialize
- `runDelayedChecksubNow` uses `force: true` and does not check caller ownership
- Visit fallback `WHERE phone = msisdn ORDER BY id DESC` can attach the wrong visit
- Orange BF tries to schedule delayed checksub but the function is undefined (`orange-bf.service.js` 653)

## Elasticsearch interaction

Search writes are fire-and-forget from analytics/OTP/postback paths. Redis is not used as an ES outbox. If Redis and ES are both down, SQL still records visits; log search falls back to SQL.

## Verdict

Redis is justified for OTP, capping, funnel cache, and locks. It is used widely and mostly with TTLs. The main defects are fail-open locks, in-memory HTTP rate limiting that ignores Redis, and test processes that never disconnect the client.
