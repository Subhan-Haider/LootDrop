import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { listDiscordSubscriptionUrls, restoreDiscordSubscriptions } from './discord-subscriptions';

const keyFile = path.join(process.cwd(), 'data', 'discord_backup.key');
const backupFormat = 'lootops-webhooks-v1';
const backupPrefix = backupFormat + '.';
const nonceBytes = 12;
const tagBytes = 16;
const maxBackupSize = 1024 * 1024;

function readKey() {
  try {
    const key = fs.readFileSync(keyFile);
    if (key.length !== 32) throw new Error('Invalid backup key file');
    return key;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

function getOrCreateKey() {
  const existing = readKey();
  if (existing) return existing;

  fs.mkdirSync(path.dirname(keyFile), { recursive: true });
  const key = randomBytes(32);
  try {
    fs.writeFileSync(keyFile, key, { mode: 0o600, flag: 'wx', flush: true });
    return key;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    const concurrentKey = readKey();
    if (!concurrentKey) throw error;
    return concurrentKey;
  }
}

export function exportDiscordBackup() {
  const data = JSON.stringify(listDiscordSubscriptionUrls());
  const iv = randomBytes(nonceBytes);
  const cipher = createCipheriv('aes-256-gcm', getOrCreateKey(), iv, { authTagLength: tagBytes });
  cipher.setAAD(Buffer.from(backupFormat));
  const encrypted = Buffer.concat([cipher.update(data, 'utf8'), cipher.final()]);
  const payload = Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
  const backup = backupPrefix + payload;
  return backup.length <= maxBackupSize ? backup : null;
}

export function importDiscordBackup(backup: unknown) {
  if (typeof backup !== 'string' || backup.length > maxBackupSize) return null;
  const file = backup.trim();
  if (!file.startsWith(backupPrefix)) return null;
  const encoded = file.slice(backupPrefix.length);
  if (!/^[\w-]+$/.test(encoded)) return null;

  const payload = Buffer.from(encoded, 'base64url');
  if (payload.length <= nonceBytes + tagBytes || payload.toString('base64url') !== encoded) return null;
  const key = readKey();
  if (!key) return null;

  let urls: unknown;
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, payload.subarray(0, nonceBytes), { authTagLength: tagBytes });
    decipher.setAAD(Buffer.from(backupFormat));
    decipher.setAuthTag(payload.subarray(nonceBytes, nonceBytes + tagBytes));
    const plaintext = Buffer.concat([decipher.update(payload.subarray(nonceBytes + tagBytes)), decipher.final()]);
    urls = JSON.parse(plaintext.toString('utf8'));
  } catch {
    return null;
  }
  return Array.isArray(urls) ? restoreDiscordSubscriptions(urls) : null;
}
