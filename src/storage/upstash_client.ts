// Upstash Redis integration for PIXI
import { Redis } from '@upstash/redis';

export const upstashRedis = new Redis({
  url: 'https://optimal-tomcat-101010.upstash.io',
  token: 'gQAAAAAAAYqSAAIocDFlM2MwOGQ5Y2E3NWE0MzFhOThmZGY3NjBmZTA2ZDUyMnAxMTAxMDEw',
});

// Set a value
export async function upstashSet(key: string, value: any) {
  return upstashRedis.set(key, value);
}

// Get a value
export async function upstashGet(key: string) {
  return upstashRedis.get(key);
}

// Delete a value
export async function upstashDel(key: string) {
  return upstashRedis.del(key);
}

// List all keys (Upstash supports SCAN)
export async function upstashKeys(pattern = '*') {
  return upstashRedis.keys(pattern);
}
