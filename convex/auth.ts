import { SignJWT, createLocalJWKSet, importPKCS8, jwtVerify } from 'jose';
import { resolveUnifiedUserId } from 'local-lite/auth';
import { v } from 'convex/values';
import { internal } from './_generated/api';
import {
  type ActionCtx,
  httpAction,
  internalMutation,
  internalQuery,
} from './_generated/server';
import jwks from './auth_jwks.json';

const JWT_ISSUER = 'https://milestone.local-lite';
const JWT_AUDIENCE = 'milestone-mobile';
const PBKDF2_ITERATIONS = 100_000;

const BASE_CORS_HEADERS = {
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function getCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin');
  const allowed = (process.env.CORS_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  return origin && allowed.includes(origin)
    ? { ...BASE_CORS_HEADERS, 'Access-Control-Allow-Origin': origin, Vary: 'Origin' }
    : BASE_CORS_HEADERS;
}

const envFlag = (key: string, fallback = false): boolean => {
  const raw = (process.env[key] ?? String(fallback)).trim().toLowerCase();
  return raw !== 'false' && raw !== '0';
};

/** Public remote feature flags controlled by Convex env vars. */
export const getAppConfig = httpAction(async (_ctx, request) => {
  return Response.json(
    {
      demoEnabled: envFlag('ENABLE_DEMO_MODE'),
      googleAuthEnabled: envFlag('ENABLE_GOOGLE_AUTH'),
      localAuthEnabled: envFlag('ENABLE_LOCAL_AUTH'),
      cloudSyncEnabled: envFlag('ENABLE_CLOUD_SYNC'),
      familySharingEnabled: envFlag('ENABLE_FAMILY_SHARING'),
    },
    { headers: { ...getCorsHeaders(request), 'Cache-Control': 'no-store' } },
  );
});

const localJwks = createLocalJWKSet(jwks);

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function derivePasswordHash(
  password: string,
  saltHex: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: fromHex(saltHex) as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}

async function mintSyncJwt(account: {
  provider: 'google' | 'local';
  subject: string;
  name?: string;
  email?: string;
}): Promise<string> {
  const privateKeyPem = process.env.CONVEX_AUTH_PRIVATE_KEY;
  if (!privateKeyPem)
    throw new Error('Convex auth signing key is not configured.');
  const privateKey = await importPKCS8(privateKeyPem, 'RS256');
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({
    provider: account.provider,
    name: account.name,
    email: account.email,
  })
    .setProtectedHeader({ alg: 'RS256', kid: 'milestone-auth-1', typ: 'JWT' })
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setSubject(account.subject)
    .setIssuedAt(now)
    .setExpirationTime(now + 60 * 60 * 24 * 7)
    .sign(privateKey);
}

export const getLocalUserByEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    return ctx.db
      .query('localUsers')
      .withIndex('by_email', (q) => q.eq('email', email))
      .unique();
  },
});

export const createLocalUser = internalMutation({
  args: {
    userId: v.string(),
    email: v.string(),
    displayName: v.optional(v.string()),
    passwordHash: v.string(),
    salt: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert('localUsers', { ...args, createdAt: Date.now() });
  },
});

export const updateLocalUserPassword = internalMutation({
  args: {
    id: v.id('localUsers'),
    passwordHash: v.string(),
    salt: v.string(),
  },
  handler: async (ctx, { id, passwordHash, salt }) => {
    await ctx.db.patch(id, { passwordHash, salt });
  },
});

export const savePasswordResetOtp = internalMutation({
  args: {
    email: v.string(),
    otpHash: v.string(),
    expiresAt: v.number(),
  },
  handler: async (ctx, { email, otpHash, expiresAt }) => {
    const now = Date.now();
    const existing = await ctx.db
      .query('passwordResetOtps')
      .withIndex('by_email', (q) => q.eq('email', email))
      .collect();
    for (const row of existing) {
      if (!row.usedAt) await ctx.db.patch(row._id, { usedAt: now });
    }
    await ctx.db.insert('passwordResetOtps', {
      email,
      otpHash,
      expiresAt,
      attempts: 0,
      createdAt: now,
    });
  },
});

export const getLatestResetOtp = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const rows = await ctx.db
      .query('passwordResetOtps')
      .withIndex('by_email', (q) => q.eq('email', email))
      .order('desc')
      .take(1);
    return rows[0] ?? null;
  },
});

export const updateResetOtpState = internalMutation({
  args: {
    id: v.id('passwordResetOtps'),
    attempts: v.number(),
    usedAt: v.optional(v.number()),
  },
  handler: async (ctx, { id, attempts, usedAt }) => {
    await ctx.db.patch(id, usedAt ? { attempts, usedAt } : { attempts });
  },
});

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(input),
  );
  return toHex(new Uint8Array(digest));
}

function generateOtp6(): string {
  const arr = crypto.getRandomValues(new Uint32Array(1));
  return String(arr[0] % 1_000_000).padStart(6, '0');
}

/** POST /auth/local/forgot — sends a 6-digit password reset OTP via email. */
export const handleLocalForgotPassword = httpAction(async (ctx, request) => {
  const corsHeaders = getCorsHeaders(request);
  if (request.method === 'OPTIONS')
    return new Response(null, { headers: corsHeaders });
  if (request.method !== 'POST') {
    return Response.json(
      { error: 'Method not allowed.' },
      { status: 405, headers: corsHeaders },
    );
  }

  try {
    const body = (await request.json()) as { email?: string };
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email.includes('@')) {
      return Response.json(
        { error: 'Please enter a valid email address.' },
        { status: 400, headers: corsHeaders },
      );
    }

    const existing = await ctx.runQuery(internal.auth.getLocalUserByEmail, {
      email,
    });
    if (existing) {
      const code = generateOtp6();
      const otpHash = await sha256Hex(`${email}:${code}`);
      const expiresMinutes = 15;
      await ctx.runMutation(internal.auth.savePasswordResetOtp, {
        email,
        otpHash,
        expiresAt: Date.now() + expiresMinutes * 60 * 1000,
      });
      await ctx.runAction(internal.emails.sendPasswordResetOtpEmail, {
        recipientEmail: email,
        code,
        expiresMinutes,
      });
    }

    return Response.json(
      {
        ok: true,
        message:
          'If an account exists for that email, a 6-digit reset code has been sent.',
      },
      { headers: corsHeaders },
    );
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Could not send reset code.',
      },
      { status: 500, headers: corsHeaders },
    );
  }
});

/** POST /auth/local/reset — verifies 6-digit OTP and updates the password hash. */
export const handleLocalResetPassword = httpAction(async (ctx, request) => {
  const corsHeaders = getCorsHeaders(request);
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
      email?: string;
      code?: string;
      newPassword?: string;
    };
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    const newPassword =
      typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!email.includes('@') || !/^\d{6}$/.test(code)) {
      return Response.json(
        { error: 'Enter your email and the 6-digit code.' },
        { status: 400, headers: corsHeaders },
      );
    }
    if (newPassword.length < 8) {
      return Response.json(
        { error: 'New password must be at least 8 characters.' },
        { status: 400, headers: corsHeaders },
      );
    }

    const user = await ctx.runQuery(internal.auth.getLocalUserByEmail, {
      email,
    });
    const otp = await ctx.runQuery(internal.auth.getLatestResetOtp, { email });
    const now = Date.now();
    if (!user || !otp || otp.usedAt || otp.expiresAt < now || otp.attempts >= 5) {
      return Response.json(
        { error: 'Reset code is invalid or expired. Please request a new code.' },
        { status: 400, headers: corsHeaders },
      );
    }

    const candidateHash = await sha256Hex(`${email}:${code}`);
    if (!constantTimeEqual(candidateHash, otp.otpHash)) {
      const nextAttempts = otp.attempts + 1;
      await ctx.runMutation(internal.auth.updateResetOtpState, {
        id: otp._id,
        attempts: nextAttempts,
        usedAt: nextAttempts >= 5 ? now : undefined,
      });
      return Response.json(
        { error: 'Incorrect reset code. Please check and try again.' },
        { status: 400, headers: corsHeaders },
      );
    }

    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    const passwordHash = await derivePasswordHash(newPassword, salt);
    await ctx.runMutation(internal.auth.updateLocalUserPassword, {
      id: user._id,
      passwordHash,
      salt,
    });
    await ctx.runMutation(internal.auth.updateResetOtpState, {
      id: otp._id,
      attempts: otp.attempts + 1,
      usedAt: now,
    });

    return Response.json({ ok: true }, { headers: corsHeaders });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : 'Could not reset password.',
      },
      { status: 500, headers: corsHeaders },
    );
  }
});

export const consumeAuthRateLimit = internalMutation({
  args: { key: v.string(), limit: v.number(), windowMs: v.number() },
  handler: async (ctx, { key, limit, windowMs }) => {
    const now = Date.now();
    const existing = await ctx.db
      .query('authRateLimits')
      .withIndex('by_key', (q) => q.eq('key', key))
      .unique();
    if (!existing || now - existing.windowStartedAt >= windowMs) {
      if (existing)
        await ctx.db.patch(existing._id, {
          windowStartedAt: now,
          requestCount: 1,
        });
      else
        await ctx.db.insert('authRateLimits', {
          key,
          windowStartedAt: now,
          requestCount: 1,
        });
      return true;
    }
    if (existing.requestCount >= limit) return false;
    await ctx.db.patch(existing._id, { requestCount: existing.requestCount + 1 });
    return true;
  },
});

async function enforceAuthRateLimit(
  ctx: ActionCtx,
  request: Request,
  scope: string,
  identifier: string,
): Promise<Response | null> {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const key = `${scope}:${ip}:${identifier}`;
  const allowed = await ctx.runMutation(internal.auth.consumeAuthRateLimit, {
    key,
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  return allowed
    ? null
    : Response.json(
        { error: 'Too many authentication attempts. Please try again later.' },
        { status: 429, headers: getCorsHeaders(request) },
      );
}

/** LocalAuthEngine `remote.url` handler: POST /auth/local (verifies PBKDF2 password hash). */
export const handleLocalAuth = httpAction(async (ctx, request) => {
  if (request.method === 'OPTIONS')
    return new Response(null, { headers: getCorsHeaders(request) });
  if (request.method !== 'POST') {
    return Response.json(
      { error: 'Method not allowed.' },
      { status: 405, headers: getCorsHeaders(request) },
    );
  }

  try {
    const body = (await request.json()) as {
      mode?: 'signup' | 'signin';
      email?: string;
      password?: string;
      displayName?: string;
    };
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const rateLimitResponse = await enforceAuthRateLimit(ctx, request, 'local', email);
    if (rateLimitResponse) return rateLimitResponse;
    if (!email.includes('@') || password.length < 8) {
      return Response.json(
        { error: 'Valid email and password (8+ chars) are required.' },
        { status: 400, headers: getCorsHeaders(request) },
      );
    }

    const existing = await ctx.runQuery(internal.auth.getLocalUserByEmail, {
      email,
    });
    const subject = resolveUnifiedUserId({ id: email, email }, 'local', {
      requireVerifiedEmail: false,
    });
    let displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim()
        : existing?.displayName || email.split('@')[0];

    if (existing) {
      const candidateHash = await derivePasswordHash(password, existing.salt);
      if (!constantTimeEqual(candidateHash, existing.passwordHash)) {
        return Response.json(
          { error: 'Invalid email or password.' },
          { status: 401, headers: getCorsHeaders(request) },
        );
      }
      displayName = existing.displayName || displayName;
    } else {
      const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
      const passwordHash = await derivePasswordHash(password, salt);
      await ctx.runMutation(internal.auth.createLocalUser, {
        userId: subject,
        email,
        displayName,
        passwordHash,
        salt,
      });
    }

    const token = await mintSyncJwt({
      provider: 'local',
      subject,
      name: displayName,
      email,
    });
    return Response.json(
      { token, userId: subject, name: displayName, email },
      { headers: getCorsHeaders(request) },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Local auth failed.';
    return Response.json(
      { error: message },
      { status: message.includes('signing key') ? 503 : 500, headers: getCorsHeaders(request) },
    );
  }
});

/** LocalAuthEngine `remote.url` refresh handler: POST /auth/local/refresh. */
export const handleLocalAuthRefresh = httpAction(async (ctx, request) => {
  if (request.method === 'OPTIONS')
    return new Response(null, { headers: getCorsHeaders(request) });
  if (request.method !== 'POST') {
    return Response.json(
      { error: 'Method not allowed.' },
      { status: 405, headers: getCorsHeaders(request) },
    );
  }

  try {
    const authHeader = request.headers.get('authorization') || '';
    const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!bearer) {
      return Response.json(
        { error: 'Missing bearer token.' },
        { status: 401, headers: getCorsHeaders(request) },
      );
    }

    const { payload } = await jwtVerify(bearer, localJwks, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      clockTolerance: 60 * 60 * 24 * 30,
    });
    const email = typeof payload.email === 'string' ? payload.email : '';
    const subject = typeof payload.sub === 'string' ? payload.sub : '';
    if (!email || !subject) {
      return Response.json(
        { error: 'Invalid token claims.' },
        { status: 401, headers: getCorsHeaders(request) },
      );
    }

    const existing = await ctx.runQuery(internal.auth.getLocalUserByEmail, {
      email,
    });
    if (!existing || existing.userId !== subject) {
      return Response.json(
        { error: 'Account no longer exists.' },
        { status: 401, headers: getCorsHeaders(request) },
      );
    }

    const token = await mintSyncJwt({
      provider: 'local',
      subject,
      name: existing.displayName || email.split('@')[0],
      email,
    });
    return Response.json({ token }, { headers: getCorsHeaders(request) });
  } catch {
    return Response.json(
      { error: 'Session expired. Please sign in again.' },
      { status: 401, headers: getCorsHeaders(request) },
    );
  }
});

async function verifyGoogleToken(accessToken: string) {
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
      'google',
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

export const exchangeGoogleOAuthCode = httpAction(async (ctx, request) => {
  if (request.method === 'OPTIONS')
    return new Response(null, { headers: getCorsHeaders(request) });
  if (request.method !== 'POST') {
    return Response.json(
      { error: 'Method not allowed.' },
      { status: 405, headers: getCorsHeaders(request) },
    );
  }

  const rateLimitResponse = await enforceAuthRateLimit(
    ctx,
    request,
    'google-code',
    'exchange',
  );
  if (rateLimitResponse) return rateLimitResponse;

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
    if (clientSecret) params.set('client_secret', clientSecret);

    const resp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    const text = await resp.text();
    return new Response(text, {
      status: resp.status,
      headers: {
        ...getCorsHeaders(request),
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
      { status: 500, headers: getCorsHeaders(request) },
    );
  }
});

export const exchangeOAuthToken = httpAction(async (ctx, request) => {
  if (request.method === 'OPTIONS')
    return new Response(null, { headers: getCorsHeaders(request) });
  if (request.method !== 'POST') {
    return Response.json(
      { error: 'Method not allowed.' },
      { status: 405, headers: getCorsHeaders(request) },
    );
  }

  const rateLimitResponse = await enforceAuthRateLimit(
    ctx,
    request,
    'oauth-token',
    'exchange',
  );
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const body = (await request.json()) as {
      provider?: string;
      accessToken?: string;
    };
    const { provider, accessToken } = body;

    if (provider !== 'google') {
      return Response.json(
        { error: 'Unsupported auth provider.' },
        { status: 400, headers: getCorsHeaders(request) },
      );
    }
    if (
      typeof accessToken !== 'string' ||
      accessToken.length < 10 ||
      accessToken.length > 8192
    ) {
      return Response.json(
        { error: 'Invalid OAuth credentials.' },
      { status: 400, headers: getCorsHeaders(request) },
      );
    }

    const account = await verifyGoogleToken(accessToken);
    const token = await mintSyncJwt({ provider: 'google', ...account });

    return Response.json(
      {
        token,
        userId: account.subject,
        name: account.name,
        email: account.email,
      },
      { headers: getCorsHeaders(request) },
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Authentication token exchange failed.';
    const status = message.includes('signing key') ? 503 : 401;
    return Response.json({ error: message }, { status, headers: getCorsHeaders(request) });
  }
});
