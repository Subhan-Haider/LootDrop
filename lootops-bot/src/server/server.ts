import {once} from 'node:events'
import type {IncomingMessage, ServerResponse} from 'node:http'
import {context, reddit, redis} from '@devvit/web/server'
import type {
  PartialJsonValue,
  TriggerResponse,
  UiResponse,
} from '@devvit/web/shared'
import {
  Endpoint,
  EndpointMethod,
  type ErrorRsp,
  type GetCounterRsp,
  type IncCounterReq,
  type IncCounterRsp,
} from '../shared/api.ts'
import {dbGetCounter, dbIncCounter} from './db.ts'

export interface FreeGameDeal {
  id: string
  title: string
  slug?: string
  imageUrl?: string
  storeName?: string
  storeUrl?: string
  originalPrice?: number
  currentPrice?: number
  discountPercent?: number
  promotionEnd?: string | null
  source?: string
  gameType?: string
}

export interface ActivePostRecord {
  id: string
  title: string
  postId: `t3_${string}` | string
  expiresAt: string | null
  postedAt: string
}

export async function cleanupExpiredPosts(): Promise<{
  deleted: number
  deletedTitles: string[]
}> {
  let deletedCount = 0
  const deletedTitles: string[] = []

  try {
    const rawActive = await redis.get('lootops:active_posts')
    if (!rawActive) return {deleted: 0, deletedTitles: []}

    let posts: ActivePostRecord[] = []
    try {
      const parsed = JSON.parse(rawActive)
      if (Array.isArray(parsed)) {
        posts = parsed
      }
    } catch {
      return {deleted: 0, deletedTitles: []}
    }

    const now = Date.now()
    const kept: ActivePostRecord[] = []

    for (const p of posts) {
      if (p.expiresAt) {
        const expiry = new Date(p.expiresAt).getTime()
        if (!Number.isNaN(expiry) && expiry <= now) {
          const thingId = (
            p.postId.startsWith('t3_') ? p.postId : `t3_${p.postId}`
          ) as `t3_${string}`
          try {
            await reddit.remove(thingId, false)
            console.log(
              `[LootOps Bot] Auto-deleted expired game post: ${p.title} (${thingId})`,
            )
            deletedTitles.push(p.title)
            deletedCount++
            continue
          } catch (err) {
            console.error(`Failed to delete post ${thingId}:`, err)
          }
        }
      }
      kept.push(p)
    }

    if (deletedCount > 0) {
      await redis.set('lootops:active_posts', JSON.stringify(kept))
    }
  } catch (err) {
    console.error('Error during cleanupExpiredPosts:', err)
  }

  return {deleted: deletedCount, deletedTitles}
}

export async function fetchLootOpsFreeGames(): Promise<FreeGameDeal[]> {
  const sources = [
    'https://www.lootops.me/api/free-games',
    'https://lootops.me/api/free-games',
    'http://localhost:3000/api/free-games',
  ]
  for (const url of sources) {
    try {
      const res = await fetch(url)
      if (!res.ok) continue
      const data = (await res.json()) as {items?: FreeGameDeal[]}
      if (Array.isArray(data.items) && data.items.length > 0) {
        return data.items
      }
    } catch {
      // try next source
    }
  }
  return []
}

export async function postFreeGamesToReddit(targetSubreddit?: string): Promise<{
  posted: number
  total: number
  lastUrl?: string
}> {
  const subreddit =
    targetSubreddit || context.subredditName || 'lootops_bot_dev'
  if (!subreddit) {
    console.error('Cannot post: no subredditName found in context')
    return {posted: 0, total: 0}
  }

  // Automatically sweep and remove any posts whose giveaways have expired
  await cleanupExpiredPosts()

  const deals = await fetchLootOpsFreeGames()
  let postedCount = 0
  let lastUrl: string | undefined

  for (const game of deals) {
    if (game.currentPrice !== 0 && game.discountPercent !== 100) continue

    const redisKey = `lootops:notified:${game.id}`
    try {
      const alreadyNotified = await redis.get(redisKey)
      if (alreadyNotified) continue
    } catch {
      // fallback
    }

    const store =
      game.storeName || (game.source === 'epic' ? 'Epic Games' : 'Steam')
    const origPriceFormatted =
      game.originalPrice && game.originalPrice > 0
        ? `$${game.originalPrice.toFixed(2)}`
        : 'Free'
    const title = `[${store}] ${game.title} (${origPriceFormatted} -> FREE / 100% OFF)`

    const claimUrl = game.storeUrl || 'https://lootops.me'
    const postUrl = game.imageUrl || claimUrl

    try {
      const post = await reddit.submitPost({
        subredditName: subreddit,
        title,
        url: postUrl,
      })

      if (game.imageUrl) {
        const commentText = `### 🎮 [Claim ${game.title} on ${store}](${claimUrl})\n\n- **Original Price**: ${origPriceFormatted} FREE (100% OFF)\n- **Direct Link**: ${claimUrl}\n\n---\n*Verified 100% Free PC Game Alert from [LootOps](https://lootops.me) Support: https://support.subhanh.com/*`
        try {
          await reddit.submitComment({
            id: post.id,
            text: commentText,
          })
        } catch {
          // comment is supplementary
        }
      }

      lastUrl = post.url
      postedCount++
      try {
        await redis.set(redisKey, 'true')
        if (game.promotionEnd) {
          const rawActive = await redis.get('lootops:active_posts')
          const activeList: ActivePostRecord[] = rawActive
            ? JSON.parse(rawActive)
            : []
          activeList.push({
            id: game.id,
            title: game.title,
            postId: post.id,
            expiresAt: game.promotionEnd,
            postedAt: new Date().toISOString(),
          })
          await redis.set('lootops:active_posts', JSON.stringify(activeList))
        }
      } catch {
        // continue
      }
    } catch (err) {
      console.error(`Failed to submit post for ${game.title}:`, err)
    }
  }

  return {posted: postedCount, total: deals.length, lastUrl}
}

type AnyRsp =
  | GetCounterRsp
  | IncCounterRsp
  | UiResponse
  | TriggerResponse
  | ErrorRsp

export async function onReq(
  reqMsg: IncomingMessage,
  rspMsg: ServerResponse,
): Promise<void> {
  try {
    await route(reqMsg, rspMsg)
  } catch (err) {
    const msg = `server error; ${err instanceof Error ? err.stack : err}`
    console.error(msg)
    writeJson<ErrorRsp>(500, {error: msg, status: 500}, rspMsg)
  }
}

async function route(
  reqMsg: IncomingMessage,
  rspMsg: ServerResponse,
): Promise<void> {
  const endpoint = reqMsg.url?.slice(1) as Endpoint
  const method = EndpointMethod[endpoint]

  let rsp: AnyRsp
  if (method !== reqMsg.method) {
    rsp = {error: 'not found', status: 404}
  } else {
    switch (endpoint) {
      case Endpoint.GetCounter:
        rsp = await routeGetCounter()
        break
      case Endpoint.IncCounter:
        rsp = await routeInc(reqMsg)
        break
      case Endpoint.OnMenuNewPost:
        rsp = await routeMenuNewPost()
        break
      case Endpoint.OnAppInstall:
        rsp = await routeAppInstall()
        break
      case Endpoint.CronPostFreeGames:
        rsp = await routeCronPostFreeGames()
        break
      default:
        endpoint satisfies never
        rsp = {error: 'not found', status: 404}
        break
    }
  }

  writeJson<PartialJsonValue>('status' in rsp ? rsp.status : 200, rsp, rspMsg)
}

async function routeCronPostFreeGames(): Promise<TriggerResponse> {
  await postFreeGamesToReddit()
  return {}
}

async function routeGetCounter(): Promise<GetCounterRsp> {
  const t3 = context.postId
  if (!t3) throw Error('no t3')
  return {count: await dbGetCounter(t3)}
}

async function routeInc(reqMsg: IncomingMessage): Promise<IncCounterRsp> {
  const t3 = context.postId
  if (!t3) throw Error('no t3')
  const req = await readJson<IncCounterReq>(reqMsg)
  return {count: await dbIncCounter(t3, req.amount)}
}

async function routeMenuNewPost(): Promise<UiResponse> {
  const result = await postFreeGamesToReddit()
  const sub = context.subredditName ? `r/${context.subredditName}` : 'subreddit'
  const message =
    result.posted > 0
      ? `Posted ${result.posted} new free game deal(s) to ${sub}!`
      : `All active free games are already posted to ${sub}!`

  return {
    showToast: {text: message, appearance: 'success'},
    ...(result.lastUrl ? {navigateTo: result.lastUrl} : {}),
  }
}

async function routeAppInstall(): Promise<TriggerResponse> {
  await postFreeGamesToReddit()
  return {}
}

async function readJson<T>(reqMsg: IncomingMessage): Promise<T> {
  const chunks: Uint8Array[] = []
  reqMsg.on('data', chunk => chunks.push(chunk))
  await once(reqMsg, 'end')
  return JSON.parse(`${Buffer.concat(chunks)}`)
}

function writeJson<T extends PartialJsonValue>(
  status: number,
  json: Readonly<T>,
  rsp: ServerResponse,
): void {
  const body = JSON.stringify(json)
  const len = Buffer.byteLength(body)
  rsp.writeHead(status, {
    'Content-Length': len,
    'Content-Type': 'application/json',
  })
  rsp.end(body)
}
