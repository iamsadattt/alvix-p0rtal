const fs = require('fs');
let backendUrl = 'http://localhost:4000';
try {
  const env = fs.readFileSync('.env', 'utf8');
  const match = env.match(/^BACKEND_URL=(.*)$/m);
  if (match) backendUrl = match[1].trim();
} catch (e) {}

/**
 * In local dev, Next.js proxies /api/* to NestJS so the HttpOnly cookie is first-party.
 * On Vercel Services, top-level vercel.json routes /api/* directly to the backend service.
 */
module.exports = {
  async rewrites() {
    if (process.env.VERCEL && !process.env.BACKEND_URL) return [];
    return [{ source: '/api/:path*', destination: `${process.env.BACKEND_URL || backendUrl}/:path*` }];
  },
};
