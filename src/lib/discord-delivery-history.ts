import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.join(process.cwd(), 'data');
const historyDir = path.join(dataDir, 'discord_deliveries');
const legacyFile = path.join(dataDir, 'notified_discord.json');
const day = 24 * 60 * 60 * 1000;

type Delivery = { attempt: string; seenAt: number; endsAt: number | null };

export function readLegacyDiscordHistory(): Set<string> {
  try {
    const data: unknown = JSON.parse(fs.readFileSync(legacyFile, 'utf8'));
    return new Set(Array.isArray(data) ? data.filter(key => typeof key === 'string') : []);
  } catch {
    return new Set();
  }
}

function readDelivery(file: string): Delivery | null {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

function writeDelivery(file: string, delivery: Delivery) {
  const temporary = file + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify(delivery), { mode: 0o600, flush: true });
  fs.renameSync(temporary, file);
}

function withLock<T>(file: string, action: () => T): T | undefined {
  const lock = file + '.lock';
  try {
    fs.mkdirSync(lock);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    // Locks only cover synchronous disk operations. Reclaim an abandoned lock.
    try {
      if (Date.now() - fs.statSync(lock).mtimeMs < 5 * 60_000) return undefined;
      fs.rmdirSync(lock);
      fs.mkdirSync(lock);
    } catch {
      return undefined;
    }
  }

  try {
    return action();
  } finally {
    fs.rmdirSync(lock);
  }
}

export function claimDiscordDelivery(key: string, startsAt: number | null, endsAt: number | null, force = false) {
  fs.mkdirSync(historyDir, { recursive: true });
  const file = path.join(historyDir, createHash('sha256').update(key).digest('hex') + '.json');
  const now = Date.now();
  const attempt = randomUUID();
  const claim = withLock(file, () => {
    const previous = readDelivery(file);
    const newPromotion = previous?.endsAt != null && startsAt != null
      && startsAt >= previous.endsAt && startsAt <= now;
    if (!force && previous && !newPromotion
        && (now - previous.seenAt < 7 * day || (previous.endsAt != null && now <= previous.endsAt + day))) {
      const latestEnd = Math.max(previous.endsAt ?? 0, endsAt ?? 0) || null;
      if (now - previous.seenAt >= 60 * 60_000 || latestEnd !== previous.endsAt) {
        writeDelivery(file, { ...previous, seenAt: now, endsAt: latestEnd });
      }
      return null;
    }

    // Reserve before posting so concurrent workers cannot both send the same alert.
    writeDelivery(file, { attempt, seenAt: now, endsAt });
    return { file, attempt };
  });
  return claim ?? null;
}

export function releaseRejectedDiscordDelivery(claim: { file: string; attempt: string }) {
  withLock(claim.file, () => {
    if (readDelivery(claim.file)?.attempt === claim.attempt) fs.unlinkSync(claim.file);
  });
}
