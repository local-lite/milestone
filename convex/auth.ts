import { SignJWT, importPKCS8 } from 'jose';
import { resolveUnifiedUserId } from 'local-lite/auth';
import { httpAction } from './_generated/server';

const JWT_ISSUER = 'https://milestone.local-lite';
const JWT_AUDIENCE = 'milestone-mobile';

type OAuthProvider = 'google' | 'github';

async function verifyProviderToken(
  provider: OAuthProvider,
  accessToken: string,
) {
  const endpoints: Record<
    OAuthProvider,
    { url: string; headers?: Record<string, string> }
  > = {
    google: { url: 'https://openidconnect.googleapis.com/v1/userinfo' },
    github: {
      url: 'https://api.github.com/user',
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    },
  };
  const response = await fetch(endpoints[provider].url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...endpoints[provider].headers,
    },
  });
  if (!response.ok)
    throw new Error('OAuth provider rejected the access token.');

  const profile = (await response.json()) as Record<string, unknown>;
  const id = provider === 'google' ? profile.sub : profile.id;
  if (id === undefined || id === null || String(id).length === 0) {
    throw new Error(
      'OAuth provider did not return a stable account identifier.',
    );
  }

  let email =
    typeof profile.email === 'string' && profile.email.trim().length > 0
      ? profile.email.trim().toLowerCase()
      : undefined;

  if (provider === 'github' && !email) {
    try {
      const emailResp = await fetch('https://api.github.com/user/emails', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          ...endpoints.github.headers,
        },
      });
      if (emailResp.ok) {
        const emails = (await emailResp.json()) as {
          email?: string;
          primary?: boolean;
          verified?: boolean;
        }[];
        const primary =
          emails.find((e) => e.primary && e.verified) ||
          emails.find((e) => e.verified) ||
          emails[0];
        if (primary?.email) {
          email = primary.email.trim().toLowerCase();
        }
      }
    } catch {
      // Fall back to provider-scoped ID if GitHub email lookup fails.
    }
  }

  const subject = resolveUnifiedUserId(
    { id: String(id), email, emailVerified: Boolean(email) },
    provider,
    { requireVerifiedEmail: false },
  );

  return {
    subject,
    name:
      typeof profile.name === 'string'
        ? profile.name
        : typeof profile.displayName === 'string'
          ? profile.displayName
          : typeof profile.login === 'string'
            ? profile.login
            : undefined,
    email,
  };
}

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
      userId?: string;
      sessionToken?: string;
      email?: string;
      displayName?: string;
    };
    const { provider, accessToken } = body;

    let account: { subject: string; name?: string; email?: string };

    if (provider === 'local') {
      const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
      const sessionToken =
        typeof body.sessionToken === 'string' ? body.sessionToken.trim() : '';
      if (!userId || !sessionToken || sessionToken.length < 8) {
        return Response.json(
          { error: 'Valid local-lite user session is required.' },
          { status: 400, headers: corsHeaders },
        );
      }

      const normalizedEmail =
        typeof body.email === 'string' && body.email.includes('@')
          ? body.email.trim().toLowerCase()
          : undefined;

      account = {
        subject: resolveUnifiedUserId(
          { id: userId, email: normalizedEmail },
          'local',
          { requireVerifiedEmail: false },
        ),
        name:
          typeof body.displayName === 'string' && body.displayName.trim()
            ? body.displayName.trim()
            : normalizedEmail
              ? normalizedEmail.split('@')[0]
              : 'Local User',
        email: normalizedEmail,
      };
    } else if (['google', 'github'].includes(provider ?? '')) {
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
        userId: account.subject.replace('local:', ''),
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
