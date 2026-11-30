import { httpRouter } from 'convex/server';
import { exchangeGoogleOAuthCode, exchangeOAuthToken } from './auth';

const http = httpRouter();

http.route({
  path: '/auth/exchange',
  method: 'OPTIONS',
  handler: exchangeOAuthToken,
});

http.route({
  path: '/auth/exchange',
  method: 'POST',
  handler: exchangeOAuthToken,
});

http.route({
  path: '/auth/google/token',
  method: 'OPTIONS',
  handler: exchangeGoogleOAuthCode,
});

http.route({
  path: '/auth/google/token',
  method: 'POST',
  handler: exchangeGoogleOAuthCode,
});

export default http;
