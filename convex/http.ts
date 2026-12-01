import { httpRouter } from 'convex/server';
import {
  exchangeGoogleOAuthCode,
  exchangeOAuthToken,
  getAppConfig,
  handleLocalAuth,
  handleLocalAuthRefresh,
} from './auth';

const http = httpRouter();

http.route({
  path: '/config',
  method: 'GET',
  handler: getAppConfig,
});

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

http.route({
  path: '/auth/local',
  method: 'OPTIONS',
  handler: handleLocalAuth,
});

http.route({
  path: '/auth/local',
  method: 'POST',
  handler: handleLocalAuth,
});

http.route({
  path: '/auth/local/refresh',
  method: 'OPTIONS',
  handler: handleLocalAuthRefresh,
});

http.route({
  path: '/auth/local/refresh',
  method: 'POST',
  handler: handleLocalAuthRefresh,
});

export default http;
