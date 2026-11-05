import { SignJWT, importPKCS8 } from 'jose';
import { httpAction } from './_generated/server';

const JWT_ISSUER = 'https://milestone.local-lite';
const JWT_AUDIENCE = 'milestone-mobile';
const PRIVATE_KEY_ENV = 'CONVEX_AUTH_PRIVATE_KEY';

type OAuthProvider = 'google' | 'microsoft' | 'github';

async function verifyProviderToken(provider: OAuthProvider, accessToken: string) {
  const endpoints: Record<OAuthProvider, { url: string; headers?: Record<string, string> }> = {
    google: { url: 'https://openidconnect.googleapis.com/v1/userinfo' },
    microsoft: { url: 'https://graph.microsoft.com/v1.0/me?$select=id,displayName,mail,userPrincipalName' },
    github: {
      url: 'https://api.github.com/user',
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    },
  };
  const response = await fetch(endpoints[provider].url, {
    headers: { Authorization: `Bearer ${accessToken}`, ...endpoints[provider].headers },
  });
  if (!response.ok) throw new Error('OAuth provider rejected the access token.');

  const profile = await response.json() as Record<string, unknown>;
  const id = provider === 'google' ? profile.sub : profile.id;
  if (id === undefined || id === null || String(id).length === 0) {
    throw new Error('OAuth provider did not return a stable account identifier.');
  }

  return {
    subject: `${provider}:${String(id)}`,
    name: typeof profile.name === 'string'
      ? profile.name
      : typeof profile.displayName === 'string'
        ? profile.displayName
        : typeof profile.login === 'string' ? profile.login : undefined,
    email: typeof profile.email === 'string'
      ? profile.email
      : typeof profile.mail === 'string'
        ? profile.mail
        : typeof profile.userPrincipalName === 'string' ? profile.userPrincipalName : undefined,
  };
}

export const exchangeOAuthToken = httpAction(async (_ctx, request) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
  if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405, headers: corsHeaders });
  }

  try {
    const body = await request.json() as { provider?: string; accessToken?: string };
    const { provider, accessToken } = body;
    if (!['google', 'microsoft', 'github'].includes(provider ?? '') ||
        typeof accessToken !== 'string' || accessToken.length < 10 || accessToken.length > 8192) {
      return Response.json({ error: 'Invalid OAuth credentials.' }, { status: 400, headers: corsHeaders });
    }

    const account = await verifyProviderToken(provider as OAuthProvider, accessToken);
    const privateKeyPem = process.env[PRIVATE_KEY_ENV];
    if (!privateKeyPem) throw new Error('Convex auth signing key is not configured.');
    const privateKey = await importPKCS8(privateKeyPem, 'RS256');
    const now = Math.floor(Date.now() / 1000);
    const token = await new SignJWT({ provider, name: account.name, email: account.email })
      .setProtectedHeader({ alg: 'RS256', kid: 'milestone-auth-1', typ: 'JWT' })
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setSubject(account.subject)
      .setIssuedAt(now)
      .setExpirationTime(now + 60 * 60)
      .sign(privateKey);

    return Response.json({ token }, { headers: corsHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'OAuth token exchange failed.';
    const status = message.includes('signing key') ? 503 : 401;
    return Response.json({ error: message }, { status, headers: corsHeaders });
  }
});
