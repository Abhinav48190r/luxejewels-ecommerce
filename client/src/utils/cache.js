import { createClient } from "redis";

const client = await createClient({
  url: process.env.REDIS_URL,
}).connect();

export const cache = {
  async set(key, value, ttlSeconds) {
    await client.setEx(key, ttlSeconds, JSON.stringify(value));
  },

  async get(key) {
    const val = await client.get(key);
    return val ? JSON.parse(val) : null;
  },

  async delete(key) {
    await client.del(key);
  },

  async invalidatePrefix(prefix) {
    const keys = await client.keys(`${prefix}*`);
    if (keys.length) await client.del(keys);
  },

  async size() {
    return await client.dbSize();
  },
};

export default cache;
