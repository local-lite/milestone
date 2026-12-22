import { httpRouter } from 'convex/server';
import { httpAction } from './_generated/server';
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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const handleJoinLanding = httpAction(async (_ctx, request) => {
  const url = new URL(request.url);
  const rawCode = (url.searchParams.get('code') || '').trim().toUpperCase();
  const validCode = /^[A-Z0-9-]{4,24}$/.test(rawCode) ? rawCode : '';
  const safeCode = escapeHtml(validCode);
  const deepLink = validCode
    ? `milestone://join?code=${encodeURIComponent(validCode)}`
    : 'milestone://join';

  const body = validCode
    ? `
      <h1 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0F172A;">Join Family on Milestone</h1>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#334155;">
        Tap the button below to open Milestone and request to join this family.
      </p>
      <a href="${escapeHtml(deepLink)}" style="display:inline-block;background-color:#208AEF;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:700;padding:12px 24px;border-radius:10px;margin-bottom:20px;">Open in Milestone</a>
      <p style="margin:0 0 6px;font-size:12px;color:#64748B;text-transform:uppercase;letter-spacing:1px;font-weight:700;">Or enter this invite code manually</p>
      <div style="font-size:26px;font-weight:800;color:#1E40AF;letter-spacing:4px;font-family:monospace;padding:12px 16px;background:#F1F5F9;border-radius:8px;display:inline-block;">${safeCode}</div>
      <p style="margin:20px 0 0;font-size:12px;color:#94A3B8;line-height:1.5;">
        Don't have the app yet? Install Milestone Health, sign in, then go to Settings &rarr; Family &amp; Household &rarr; Join Family.
      </p>
      <script>
        setTimeout(function() {
          window.location.href = ${JSON.stringify(deepLink)};
        }, 150);
      </script>
    `
    : `
      <h1 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0F172A;">Invalid Invite Link</h1>
      <p style="margin:0;font-size:15px;line-height:1.6;color:#475569;">
        This family invite link is missing a valid code. Ask the family owner to share a new invite link.
      </p>
    `;

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Join Family on Milestone Health</title>
</head>
<body style="margin:0;padding:0;background:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
  <div style="max-width:480px;margin:0 auto;padding:40px 20px;text-align:center;">
    <div style="font-size:16px;font-weight:700;color:#208AEF;margin-bottom:20px;">Milestone Health</div>
    ${body}
  </div>
</body>
</html>`;

  return new Response(html, {
    status: validCode ? 200 : 400,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
});

http.route({
  path: '/join',
  method: 'GET',
  handler: handleJoinLanding,
});

export default http;
