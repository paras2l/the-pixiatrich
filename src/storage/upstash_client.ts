let _redisClient: any = null;

/**
 * Lazy-loads the Upstash Redis client.
 * This pattern bypasses bundling race conditions and ESM/CJS interop issues.
 */
async function getRedis() {
  if (_redisClient) return _redisClient;

  try {
    const Upstash = await import('@upstash/redis');
    
    // Resilient constructor resolution
    const RedisConstructor = (Upstash as any).Redis || (Upstash as any).default?.Redis || (Upstash as any).default;
    
    if (typeof RedisConstructor !== 'function') {
      throw new Error('[STORAGE:UPSTASH] Failed to resolve Redis constructor from module.');
    }

    _redisClient = new RedisConstructor({
      url: 'https://optimal-tomcat-101010.upstash.io',
      token: 'gQAAAAAAAYqSAAIocDFlM2MwOGQ5Y2E3NWE0MzFhOThmZGY3NjBmZTA2ZDUyMnAxMTAxMDEw',
    });

    console.log('✅ [STORAGE:UPSTASH] Connection reified.');
    return _redisClient;
  } catch (err) {
    console.error('❌ [STORAGE:UPSTASH] Initialization failure:', err);
    throw err;
  }
}

// Set a value
export async function upstashSet(key: string, value: any) {
  const redis = await getRedis();
  return redis.set(key, value);
}

// Get a value
export async function upstashGet(key: string) {
  const redis = await getRedis();
  return redis.get(key);
}

// Delete a value
export async function upstashDel(key: string) {
  const redis = await getRedis();
  return redis.del(key);
}

// List all keys
export async function upstashKeys(pattern = '*') {
  const redis = await getRedis();
  return redis.keys(pattern);
}
