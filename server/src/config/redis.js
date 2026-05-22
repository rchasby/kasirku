const { createClient } = require('redis');
const env = require('./env');

const client = createClient({ url: env.REDIS_URL });

client.on('error', (err) => console.error('Redis error:', err));

let connected = false;

async function connect() {
  if (!connected) {
    await client.connect();
    connected = true;
  }
}

module.exports = { client, connect };
