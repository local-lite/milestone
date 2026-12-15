import { httpRouter } from 'convex/server';
import {
  exchangeGoogleOAuthCode,
  exchangeOAuthToken,
  getAppConfig,
  handleLocalAuth,
  handleLocalAuthRefresh,
  handleLocalChangePassword,
  handleLocalForgotPassword,
  handleLocalResetPassword,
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

http.route({
  path: '/auth/local/forgot',
  method: 'OPTIONS',
  handler: handleLocalForgotPassword,
});

http.route({
  path: '/auth/local/forgot',
  method: 'POST',
  handler: handleLocalForgotPassword,
});

http.route({
  path: '/auth/local/reset',
  method: 'OPTIONS',
  handler: handleLocalResetPassword,
});

http.route({
  path: '/auth/local/reset',
  method: 'POST',
  handler: handleLocalResetPassword,
});

http.route({
  path: '/auth/local/password',
  method: 'OPTIONS',
  handler: handleLocalChangePassword,
});

http.route({
  path: '/auth/local/password',
  method: 'POST',
  handler: handleLocalChangePassword,
});

export default http;
