import { createApp } from './app.js';
import redis from './config/redis.js';

const PORT = parseInt(process.env.PORT || '4000', 10);

export function startServer() {
  const app = createApp();

  app.listen(PORT, () => {
    console.log(`[Server] Express app listening on port ${PORT}`);
    console.log(`[Server] Environment: ${process.env.NODE_ENV}`);
  });

  return app;
}

// Export app for testing
export { createApp };
