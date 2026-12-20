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
const localJwks = createLocalJWKSet(jwks);

function getCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin');
  const allowed = (process.env.CORS_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  return origin && allowed.includes(origin)
    ? {
        ...BASE_CORS_HEADERS,
        'Access-Control-Allow-Origin': origin,
        Vary: 'Origin',
      }
    : BASE_CORS_HEADERS;
}

const envFlag = (key: string, fallback = false): boolean => {
  const raw = (process.env[key] ?? String(fallback)).trim().toLowerCase();
  return raw !== 'false' && raw !== '0';
};

/** Shared wrapper for POST HTTP actions (handles CORS, OPTIONS, method guard, and JSON helper). */
function postAction(
  handler: (
    ctx: ActionCtx,
    request: Request,
    json: (body: unknown, status?: number) => Response,
    cors: Record<string, string>,
  ) => Promise<Response>,
  fallbackError: string,
  errorStatus: number = 500,
) {
  return httpAction(async (ctx, request) => {
    const cors = getCorsHeaders(request);
    const json = (body: unknown, status = 200) =>
      Response.json(body, { status, headers: cors });
    if (request.method === 'OPTIONS')
      return new Response(null, { headers: cors });
    if (request.method !== 'POST')
      return json({ error: 'Method not allowed.' }, 405);
    try {
      return await handler(ctx, request, json, cors);
    } catch (error) {
      const message = error instanceof Error ? error.message : fallbackError;
      return json(
        { error: message },
        message.includes('signing key') ? 503 : errorStatus,
      );
    }
  });
}

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

const fromHex = (hex: string) => {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++)
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
};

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

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(input),
  );
  return toHex(new Uint8Array(digest));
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

// --- Internal DB Queries & Mutations ---

export const getLocalUserByEmail = internalQuery({
  args: { email: v.string() },
  handler: (ctx, { email }) =>
    ctx.db
      .query('localUsers')
      .withIndex('by_email', (q) => q.eq('email', email))
      .unique(),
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
  args: { id: v.id('localUsers'), passwordHash: v.string(), salt: v.string() },
  handler: async (ctx, { id, passwordHash, salt }) => {
    await ctx.db.patch(id, { passwordHash, salt });
  },
});

export const savePasswordResetOtp = internalMutation({
  args: { email: v.string(), otpHash: v.string(), expiresAt: v.number() },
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
    await ctx.db.patch(existing._id, {
      requestCount: existing.requestCount + 1,
    });
    return true;
  },
});

async function enforceAuthRateLimit(
  ctx: ActionCtx,
  request: Request,
  scope: string,
  identifier: string,
): Promise<Response | null> {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const allowed = await ctx.runMutation(internal.auth.consumeAuthRateLimit, {
    key: `${scope}:${ip}:${identifier}`,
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

// --- Public HTTP Endpoints ---

/** GET /config — remote feature flags controlled by Convex env vars. */
export const getAppConfig = httpAction(async (_ctx, request) =>
  Response.json(
    {
      demoEnabled: envFlag('ENABLE_DEMO_MODE'),
      googleAuthEnabled: envFlag('ENABLE_GOOGLE_AUTH'),
      localAuthEnabled: envFlag('ENABLE_LOCAL_AUTH'),
      cloudSyncEnabled: envFlag('ENABLE_CLOUD_SYNC'),
      familySharingEnabled: envFlag('ENABLE_FAMILY_SHARING'),
      milestonesEnabled: envFlag('ENABLE_MILESTONES_TAB', false),
      privacyPolicyUrl: process.env.PRIVACY_POLICY_URL?.trim() || null,
    },
    { headers: { ...getCorsHeaders(request), 'Cache-Control': 'no-store' } },
  ),
);

/** POST /auth/local/forgot — sends a 6-digit password reset OTP via email. */
export const handleLocalForgotPassword = postAction(
  async (ctx, request, json) => {
    const body = (await request.json()) as { email?: string };
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const limited = await enforceAuthRateLimit(
      ctx,
      request,
      'local-forgot',
      email || 'anon',
    );
    if (limited) return limited;
    if (!email.includes('@'))
      return json({ error: 'Please enter a valid email address.' }, 400);

    const existing = await ctx.runQuery(internal.auth.getLocalUserByEmail, {
      email,
    });
    if (existing) {
      const code = String(
        crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000,
      ).padStart(6, '0');
      const expiresMinutes = 15;
      await ctx.runMutation(internal.auth.savePasswordResetOtp, {
        email,
        otpHash: await sha256Hex(`${email}:${code}`),
        expiresAt: Date.now() + expiresMinutes * 60 * 1000,
      });
      await ctx.runAction(internal.emails.sendPasswordResetOtpEmail, {
        recipientEmail: email,
        code,
        expiresMinutes,
      });
    }
    return json({
      ok: true,
      message:
        'If an account exists for that email, a 6-digit reset code has been sent.',
    });
  },
  'Could not send reset code.',
);

/** POST /auth/local/reset — verifies 6-digit OTP and updates the password hash. */
export const handleLocalResetPassword = postAction(
  async (ctx, request, json) => {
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
    const limited = await enforceAuthRateLimit(
      ctx,
      request,
      'local-reset',
      email || 'anon',
    );
    if (limited) return limited;

    if (!email.includes('@') || !/^\d{6}$/.test(code)) {
      return json({ error: 'Enter your email and the 6-digit code.' }, 400);
    }
    if (newPassword.length < 8) {
      return json(
        { error: 'New password must be at least 8 characters.' },
        400,
      );
    }

    const user = await ctx.runQuery(internal.auth.getLocalUserByEmail, {
      email,
    });
    const otp = await ctx.runQuery(internal.auth.getLatestResetOtp, { email });
    const now = Date.now();
    if (
      !user ||
      !otp ||
      otp.usedAt ||
      otp.expiresAt < now ||
      otp.attempts >= 5
    ) {
      return json(
        {
          error: 'Reset code is invalid or expired. Please request a new code.',
        },
        400,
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
      return json(
        { error: 'Incorrect reset code. Please check and try again.' },
        400,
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
    return json({ ok: true });
  },
  'Could not reset password.',
);

/** POST /auth/local — LocalAuthEngine `remote.url` sign-up/sign-in handler. */
export const handleLocalAuth = postAction(async (ctx, request, json) => {
  const body = (await request.json()) as {
    email?: string;
    password?: string;
    displayName?: string;
  };
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const limited = await enforceAuthRateLimit(ctx, request, 'local', email);
  if (limited) return limited;
  if (!email.includes('@') || password.length < 8) {
    return json(
      { error: 'Valid email and password (8+ chars) are required.' },
      400,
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
      return json({ error: 'Invalid email or password.' }, 401);
    }
    displayName = existing.displayName || displayName;
  } else {
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    await ctx.runMutation(internal.auth.createLocalUser, {
      userId: subject,
      email,
      displayName,
      passwordHash: await derivePasswordHash(password, salt),
      salt,
    });
  }

  const token = await mintSyncJwt({
    provider: 'local',
    subject,
    name: displayName,
    email,
  });
  return json({ token, userId: subject, name: displayName, email });
}, 'Local auth failed.');

/** POST /auth/local/refresh — refreshes a valid local sync JWT. */
export const handleLocalAuthRefresh = postAction(
  async (ctx, request, json) => {
    const bearer = (request.headers.get('authorization') || '')
      .replace(/^Bearer\s+/i, '')
      .trim();
    if (!bearer) return json({ error: 'Missing bearer token.' }, 401);

    const { payload } = await jwtVerify(bearer, localJwks, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      clockTolerance: 60 * 60 * 24 * 30,
    });
    const email = typeof payload.email === 'string' ? payload.email : '';
    const subject = typeof payload.sub === 'string' ? payload.sub : '';
    if (!email || !subject)
      return json({ error: 'Invalid token claims.' }, 401);

    const existing = await ctx.runQuery(internal.auth.getLocalUserByEmail, {
      email,
    });
    if (!existing || existing.userId !== subject) {
      return json({ error: 'Account no longer exists.' }, 401);
    }

    const token = await mintSyncJwt({
      provider: 'local',
      subject,
      name: existing.displayName || email.split('@')[0],
      email,
    });
    return json({ token });
  },
  'Session expired. Please sign in again.',
  401,
);

/** POST /auth/local/password — verifies current password and updates the password hash. */
export const handleLocalChangePassword = postAction(
  async (ctx, request, json) => {
    const body = (await request.json()) as {
      email?: string;
      oldPassword?: string;
      newPassword?: string;
      displayName?: string;
    };
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const oldPassword =
      typeof body.oldPassword === 'string' ? body.oldPassword : '';
    const newPassword =
      typeof body.newPassword === 'string' ? body.newPassword : '';
    const limited = await enforceAuthRateLimit(
      ctx,
      request,
      'local-password',
      email || 'anon',
    );
    if (limited) return limited;

    if (!email.includes('@') || !oldPassword) {
      return json(
        { error: 'Valid email and current password are required.' },
        400,
      );
    }
    if (newPassword.length < 8) {
      return json(
        { error: 'New password must be at least 8 characters.' },
        400,
      );
    }

    const existing = await ctx.runQuery(internal.auth.getLocalUserByEmail, {
      email,
    });
    const subject = resolveUnifiedUserId({ id: email, email }, 'local', {
      requireVerifiedEmail: false,
    });
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    const passwordHash = await derivePasswordHash(newPassword, salt);

    if (existing) {
      const candidateHash = await derivePasswordHash(
        oldPassword,
        existing.salt,
      );
      if (!constantTimeEqual(candidateHash, existing.passwordHash)) {
        return json({ error: 'Current password is incorrect.' }, 401);
      }
      await ctx.runMutation(internal.auth.updateLocalUserPassword, {
        id: existing._id,
        passwordHash,
        salt,
      });
    } else {
      const displayName =
        typeof body.displayName === 'string' && body.displayName.trim()
          ? body.displayName.trim()
          : email.split('@')[0];
      await ctx.runMutation(internal.auth.createLocalUser, {
        userId: subject,
        email,
        displayName,
        passwordHash,
        salt,
      });
    }

    const displayName =
      existing?.displayName ||
      (typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim()
        : email.split('@')[0]);
    const token = await mintSyncJwt({
      provider: 'local',
      subject,
      name: displayName,
      email,
    });
    return json({ ok: true, token });
  },
  'Could not update password.',
);

/** POST /auth/google/token — proxies Google OAuth code exchange with server-side secret. */
export const exchangeGoogleOAuthCode = postAction(
  async (ctx, request, _json, cors) => {
    const limited = await enforceAuthRateLimit(
      ctx,
      request,
      'google-code',
      'exchange',
    );
    if (limited) return limited;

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
      const body = (await request.json()) as Record<string, unknown>;
      for (const k of allowedKeys) {
        if (typeof body[k] === 'string' && body[k]) params.set(k, body[k]);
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
    return new Response(await resp.text(), {
      status: resp.status,
      headers: {
        ...cors,
        'Content-Type': resp.headers.get('content-type') || 'application/json',
      },
    });
  },
  'Google token exchange failed.',
);

/** POST /auth/exchange — exchanges a Google access token for a Convex sync JWT. */
export const exchangeOAuthToken = postAction(
  async (ctx, request, json) => {
    const limited = await enforceAuthRateLimit(
      ctx,
      request,
      'oauth-token',
      'exchange',
    );
    if (limited) return limited;

    const { provider, accessToken } = (await request.json()) as {
      provider?: string;
      accessToken?: string;
    };
    if (provider !== 'google')
      return json({ error: 'Unsupported auth provider.' }, 400);
    if (
      typeof accessToken !== 'string' ||
      accessToken.length < 10 ||
      accessToken.length > 8192
    ) {
      return json({ error: 'Invalid OAuth credentials.' }, 400);
    }

    const resp = await fetch(
      'https://openidconnect.googleapis.com/v1/userinfo',
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (!resp.ok) throw new Error('OAuth provider rejected the access token.');

    const profile = (await resp.json()) as Record<string, unknown>;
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
    const name =
      typeof profile.name === 'string'
        ? profile.name
        : typeof profile.displayName === 'string'
          ? profile.displayName
          : undefined;
    const subject = resolveUnifiedUserId(
      { id: String(id), email, emailVerified: Boolean(email) },
      'google',
      { requireVerifiedEmail: false },
    );

    const token = await mintSyncJwt({
      provider: 'google',
      subject,
      name,
      email,
    });
    return json({ token, userId: subject, name, email });
  },
  'Authentication token exchange failed.',
  401,
);
