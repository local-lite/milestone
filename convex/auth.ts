import { SignJWT, importPKCS8 } from 'jose';
import { resolveUnifiedUserId } from 'local-lite/auth';
import { httpAction } from './_generated/server';

const JWT_ISSUER = 'https://milestone.local-lite';
const JWT_AUDIENCE = 'milestone-mobile';

type OAuthProvider = 'google';

async function verifyProviderToken(
  provider: OAuthProvider,
  accessToken: string,
) {
  const response = await fetch(
    'https://openidconnect.googleapis.com/v1/userinfo',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!response.ok)
    throw new Error('OAuth provider rejected the access token.');

  const profile = (await response.json()) as Record<string, unknown>;
  const id = profile.sub;
  if (id === undefined || id === null || String(id).length === 0) {
    throw new Error(
      'OAuth provider did not return a stable account identifier.',
    );
  }

  const email =
    typeof profile.email === 'string' && profile.email.trim()
      ? profile.email.trim().toLowerCase()
      : undefined;

  return {
    subject: resolveUnifiedUserId(
      { id: String(id), email, emailVerified: Boolean(email) },
      provider,
      { requireVerifiedEmail: false },
    ),
    name:
      typeof profile.name === 'string'
        ? profile.name
        : typeof profile.displayName === 'string'
          ? profile.displayName
          : undefined,
    email,
  };
}

export const exchangeGoogleOAuthCode = httpAction(async (_ctx, request) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
  if (request.method === 'OPTIONS')
    return new Response(null, { headers: corsHeaders });
  if (request.method !== 'POST') {
    return Response.json(
      { error: 'Method not allowed.' },
      { status: 405, headers: corsHeaders },
    );
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    const params = new URLSearchParams();
    const allowedKeys = [
      'grant_type',
      'code',
      'redirect_uri',
      'code_verifier',
      'refresh_token',
      'client_id',
    ];

    if (contentType.includes('application/json')) {
      const json = (await request.json()) as Record<string, unknown>;
      for (const k of allowedKeys) {
        if (typeof json[k] === 'string' && json[k]) params.set(k, json[k]);
      }
    } else {
      const incoming = new URLSearchParams(await request.text());
      for (const k of allowedKeys) {
        const val = incoming.get(k);
        if (val) params.set(k, val);
      }
    }

    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (clientSecret) {
      params.set('client_secret', clientSecret);
    }

    const resp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    const text = await resp.text();
    return new Response(text, {
      status: resp.status,
      headers: {
        ...corsHeaders,
        'Content-Type':
          resp.headers.get('content-type') || 'application/json',
      },
    });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Google token exchange failed.',
      },
      { status: 500, headers: corsHeaders },
    );
  }
});

export const exchangeOAuthToken = httpAction(async (_ctx, request) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
  if (request.method === 'OPTIONS')
    return new Response(null, { headers: corsHeaders });
  if (request.method !== 'POST') {
    return Response.json(
      { error: 'Method not allowed.' },
      { status: 405, headers: corsHeaders },
    );
  }

  try {
    const body = (await request.json()) as {
      provider?: string;
      accessToken?: string;
    };
    const { provider, accessToken } = body;

    let account: { subject: string; name?: string; email?: string };

    if (provider === 'local') {
      return Response.json(
        {
          error:
            'Cloud sync requires a verified Google sign-in. Local accounts stay private on this device.',
        },
        { status: 403, headers: corsHeaders },
      );
    } else if (provider === 'google') {
      if (
        typeof accessToken !== 'string' ||
        accessToken.length < 10 ||
        accessToken.length > 8192
      ) {
        return Response.json(
          { error: 'Invalid OAuth credentials.' },
          { status: 400, headers: corsHeaders },
        );
      }
      account = await verifyProviderToken(
        provider as OAuthProvider,
        accessToken,
      );
    } else {
      return Response.json(
        { error: 'Unsupported auth provider.' },
        { status: 400, headers: corsHeaders },
      );
    }

    const privateKeyPem = process.env.CONVEX_AUTH_PRIVATE_KEY;
    if (!privateKeyPem)
      throw new Error('Convex auth signing key is not configured.');
    const privateKey = await importPKCS8(privateKeyPem, 'RS256');
    const now = Math.floor(Date.now() / 1000);
    const token = await new SignJWT({
      provider,
      name: account.name,
      email: account.email,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'milestone-auth-1', typ: 'JWT' })
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setSubject(account.subject)
      .setIssuedAt(now)
      .setExpirationTime(now + 60 * 60)
      .sign(privateKey);

    return Response.json(
      {
        token,
        userId: account.subject,
        name: account.name,
        email: account.email,
      },
      { headers: corsHeaders },
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Authentication token exchange failed.';
    const status = message.includes('signing key') ? 503 : 401;
    return Response.json({ error: message }, { status, headers: corsHeaders });
  }
});
