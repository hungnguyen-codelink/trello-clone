import Redis from 'ioredis';

let redis: Redis;

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

if (process.env.NODE_ENV === 'production') {
  redis = new Redis(redisUrl);
} else {
  let globalWithRedis = global as typeof globalThis & {
    redis: Redis;
  };
  if (!globalWithRedis.redis) {
    globalWithRedis.redis = new Redis(redisUrl);
  }
  redis = globalWithRedis.redis;
}

// Log connection events
redis.on('connect', () => {
  console.log('[Redis] Connected to Redis server');
});

redis.on('error', (err) => {
  console.error('[Redis] Connection error:', err.message);
});

redis.on('close', () => {
  console.log('[Redis] Connection closed');
});

redis.on('reconnecting', () => {
  console.log('[Redis] Attempting to reconnect...');
});

export default redis;
