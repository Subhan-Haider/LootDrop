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
  isGiveaway?: boolean
  promotionStart?: string | null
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
  const res = await fetch(
    'https://www.lootops.me/api/free-games?category=free-to-keep',
  )
  if (!res.ok) throw Error(`LootOps feed HTTP ${res.status}`)
  const data = (await res.json()) as {items?: FreeGameDeal[]}
  if (!Array.isArray(data.items)) throw Error('Invalid LootOps feed')
  const now = Date.now()
  return data.items.filter(game => eligible(game, now))
}

export function eligible(game: FreeGameDeal, now: number): boolean {
  if (
    !game?.id ||
    !game.title ||
    !game.isGiveaway ||
    game.gameType !== 'giveaway' ||
    game.currentPrice !== 0 ||
    !game.promotionEnd ||
    !(Date.parse(game.promotionEnd) > now) ||
    (game.promotionStart && !(Date.parse(game.promotionStart) <= now))
  )
    return false
  try {
    const url = new URL(game.storeUrl ?? '')
    if (url.username || url.password) return false
    return (
      (game.storeName === 'Steam' &&
        url.origin === 'https://store.steampowered.com' &&
        /^\/app\/\d+/.test(url.pathname)) ||
      (game.storeName === 'Epic Games Store' &&
        url.origin === 'https://store.epicgames.com' &&
        url.pathname.includes('/p/'))
    )
  } catch {
    return false
  }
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

  if (!(await redis.get('lootops:initialized'))) {
    await initializeFeed()
    return {posted: 0, total: 0}
  }

  // Automatically sweep and remove any posts whose giveaways have expired
  await cleanupExpiredPosts()

  const deals = await fetchLootOpsFreeGames()
  let postedCount = 0
  let lastUrl: string | undefined

  for (const game of deals) {
    if (postedCount) break

    const redisKey = `lootops:notified:${game.id}`
    try {
      const alreadyNotified = await redis.get(redisKey)
      if (alreadyNotified) continue
    } catch {
      throw Error('Could not check previous alerts')
    }

    if (!game.storeUrl || !game.promotionEnd) continue
    const post = await reddit.submitPost({
      subredditName: subreddit,
      title: `[${game.storeName}] ${game.title} — Free until ${new Date(game.promotionEnd).toUTCString()}`,
      url: game.storeUrl,
    })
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
      console.error('Failed to persist alert state')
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
      : `No new alerts for ${sub}!`

  return {
    showToast: {text: message, appearance: 'success'},
    ...(result.lastUrl ? {navigateTo: result.lastUrl} : {}),
  }
}

async function routeAppInstall(): Promise<TriggerResponse> {
  await redis.set('lootops:status', 'waiting for first sync')
  return {}
}

async function initializeFeed(): Promise<void> {
  // Avoid posting the existing catalog on install.
  for (const game of await fetchLootOpsFreeGames()) {
    await redis.set(`lootops:notified:${game.id}`, 'true')
  }
  await redis.set('lootops:initialized', 'true')
  await redis.set('lootops:status', 'ready')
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
