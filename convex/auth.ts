import { SignJWT, importPKCS8 } from "jose";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  httpAction,
  internalMutation,
  internalQuery,
} from "./_generated/server";

const JWT_ISSUER = "https://milestone.local-lite";
const JWT_AUDIENCE = "milestone-mobile";
const PRIVATE_KEY_ENV = "CONVEX_AUTH_PRIVATE_KEY";

type OAuthProvider = "google" | "github";

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substring(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashSha256(data: string): Promise<string> {
  const enc = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest("SHA-256", enc.encode(data));
  return bytesToHex(new Uint8Array(hashBuffer));
}

function generateRefreshToken(): string {
  const randomBytes = crypto.getRandomValues(new Uint8Array(32));
  return bytesToHex(randomBytes);
}

async function hashPasswordConvex(
  password: string,
  saltHex?: string,
  iterations = 100000,
): Promise<{ hash: string; salt: string; iterations: number }> {
  const enc = new TextEncoder();
  const salt = saltHex
    ? hexToBytes(saltHex)
    : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as unknown as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return {
    hash: bytesToHex(new Uint8Array(derivedBits)),
    salt: bytesToHex(salt),
    iterations,
  };
}

async function verifyPasswordConvex(
  password: string,
  storedHash: string,
  saltHex: string,
  iterations: number,
): Promise<boolean> {
  const result = await hashPasswordConvex(password, saltHex, iterations);
  return timingSafeEqual(result.hash, storedHash);
}

export const getLocalUserByEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("localUsers")
      .withIndex("by_email", (q) =>
        q.eq("email", args.email.toLowerCase().trim()),
      )
      .first();
  },
});

export const getLocalUserById = internalQuery({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("localUsers")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .first();
  },
});

export const recordFailedAttempt = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("localUsers")
      .withIndex("by_email", (q) =>
        q.eq("email", args.email.toLowerCase().trim()),
      )
      .first();
    if (!user) return;
    const failedAttempts = (user.failedAttempts || 0) + 1;
    let lockoutUntil = user.lockoutUntil;
    if (failedAttempts >= 5) {
      lockoutUntil = Date.now() + 15 * 60 * 1000; // 15-minute lockout after 5 consecutive failures
    }
    await ctx.db.patch(user._id, {
      failedAttempts,
      lockoutUntil,
      updatedAt: Date.now(),
    });
  },
});

export const resetFailedAttempts = internalMutation({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("localUsers")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .first();
    if (!user) return;
    if (user.failedAttempts || user.lockoutUntil) {
      await ctx.db.patch(user._id, {
        failedAttempts: 0,
        lockoutUntil: 0,
        updatedAt: Date.now(),
      });
    }
  },
});

export const createLocalUser = internalMutation({
  args: {
    userId: v.string(),
    email: v.string(),
    passwordHash: v.string(),
    salt: v.string(),
    iterations: v.number(),
    displayName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("localUsers")
      .withIndex("by_email", (q) =>
        q.eq("email", args.email.toLowerCase().trim()),
      )
      .first();
    if (existing) {
      throw new Error("An account with this email already exists.");
    }
    const now = Date.now();
    await ctx.db.insert("localUsers", {
      userId: args.userId,
      email: args.email.toLowerCase().trim(),
      passwordHash: args.passwordHash,
      salt: args.salt,
      iterations: args.iterations,
      displayName: args.displayName,
      failedAttempts: 0,
      lockoutUntil: 0,
      createdAt: now,
      updatedAt: now,
    });
    return args.userId;
  },
});

export const createSession = internalMutation({
  args: {
    userId: v.string(),
    tokenHash: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const expiresAt = now + 30 * 24 * 60 * 60 * 1000; // 30-day session
    await ctx.db.insert("localSessions", {
      userId: args.userId,
      tokenHash: args.tokenHash,
      expiresAt,
      createdAt: now,
      lastUsedAt: now,
    });
  },
});

export const verifyAndTouchSession = internalMutation({
  args: {
    tokenHash: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("localSessions")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", args.tokenHash))
      .first();
    if (!session) return null;
    if (session.expiresAt < Date.now()) {
      await ctx.db.delete(session._id);
      return null;
    }
    const now = Date.now();
    await ctx.db.patch(session._id, {
      lastUsedAt: now,
    });
    return session.userId;
  },
});

export const revokeSession = internalMutation({
  args: {
    tokenHash: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("localSessions")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", args.tokenHash))
      .first();
    if (session) {
      await ctx.db.delete(session._id);
    }
  },
});

async function verifyProviderToken(
  provider: OAuthProvider,
  accessToken: string,
) {
  const endpoints: Record<
    OAuthProvider,
    { url: string; headers?: Record<string, string> }
  > = {
    google: { url: "https://openidconnect.googleapis.com/v1/userinfo" },
    github: {
      url: "https://api.github.com/user",
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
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
    throw new Error("OAuth provider rejected the access token.");

  const profile = (await response.json()) as Record<string, unknown>;
  const id = provider === "google" ? profile.sub : profile.id;
  if (id === undefined || id === null || String(id).length === 0) {
    throw new Error(
      "OAuth provider did not return a stable account identifier.",
    );
  }

  return {
    subject: `${provider}:${String(id)}`,
    name:
      typeof profile.name === "string"
        ? profile.name
        : typeof profile.displayName === "string"
          ? profile.displayName
          : typeof profile.login === "string"
            ? profile.login
            : undefined,
    email: typeof profile.email === "string" ? profile.email : undefined,
  };
}

export const exchangeOAuthToken = httpAction(async (ctx, request) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
  if (request.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });
  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed." },
      { status: 405, headers: corsHeaders },
    );
  }

  try {
    const body = (await request.json()) as {
      provider?: string;
      accessToken?: string;
      action?: "signin" | "signup" | "refresh" | "revoke";
      email?: string;
      password?: string;
      displayName?: string;
      userId?: string;
      refreshToken?: string;
    };
    const { provider, accessToken } = body;

    let account: { subject: string; name?: string; email?: string };
    let newRefreshToken: string | undefined;

    if (provider === "local") {
      const action = body.action || (body.refreshToken ? "refresh" : "signin");

      // 1. Session Refresh via Opaque Refresh Token
      if (action === "refresh") {
        const refreshToken =
          typeof body.refreshToken === "string" ? body.refreshToken.trim() : "";
        if (!refreshToken) {
          return Response.json(
            { error: "Refresh token is required." },
            { status: 400, headers: corsHeaders },
          );
        }
        const tokenHash = await hashSha256(refreshToken);
        const userId = await ctx.runMutation(
          internal.auth.verifyAndTouchSession,
          { tokenHash },
        );
        if (!userId) {
          return Response.json(
            { error: "Session expired or revoked. Please sign in again." },
            { status: 401, headers: corsHeaders },
          );
        }
        const user = await ctx.runQuery(internal.auth.getLocalUserById, {
          userId,
        });
        if (!user) {
          return Response.json(
            { error: "User not found." },
            { status: 404, headers: corsHeaders },
          );
        }
        account = {
          subject: `local:${user.userId}`,
          name: user.displayName || user.email.split("@")[0],
          email: user.email,
        };
      }

      // 2. Session Revocation (Sign Out)
      else if (action === "revoke") {
        const refreshToken =
          typeof body.refreshToken === "string" ? body.refreshToken.trim() : "";
        if (refreshToken) {
          const tokenHash = await hashSha256(refreshToken);
          await ctx.runMutation(internal.auth.revokeSession, { tokenHash });
        }
        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // 3. Sign In (Credential verification with brute-force lockout)
      else if (action === "signin") {
        const email =
          typeof body.email === "string" ? body.email.toLowerCase().trim() : "";
        const password = typeof body.password === "string" ? body.password : "";
        if (!email || !password) {
          return Response.json(
            { error: "Email and password are required." },
            { status: 400, headers: corsHeaders },
          );
        }

        const existing = await ctx.runQuery(internal.auth.getLocalUserByEmail, {
          email,
        });
        if (!existing) {
          return Response.json(
            {
              error:
                "Account not found. Please check your credentials or create an account.",
            },
            { status: 404, headers: corsHeaders },
          );
        }

        // Account Lockout Check
        if (existing.lockoutUntil && existing.lockoutUntil > Date.now()) {
          const remainingMins = Math.ceil(
            (existing.lockoutUntil - Date.now()) / 60000,
          );
          return Response.json(
            {
              error: `Account temporarily locked due to too many failed attempts. Try again in ${remainingMins} minute(s).`,
            },
            { status: 429, headers: corsHeaders },
          );
        }

        const isValid = await verifyPasswordConvex(
          password,
          existing.passwordHash,
          existing.salt,
          existing.iterations,
        );
        if (!isValid) {
          await ctx.runMutation(internal.auth.recordFailedAttempt, { email });
          return Response.json(
            { error: "Invalid email or password." },
            { status: 401, headers: corsHeaders },
          );
        }

        // Reset failed attempts on successful login
        await ctx.runMutation(internal.auth.resetFailedAttempts, {
          userId: existing.userId,
        });

        // Mint a new secure random refresh token
        newRefreshToken = generateRefreshToken();
        const tokenHash = await hashSha256(newRefreshToken);
        await ctx.runMutation(internal.auth.createSession, {
          userId: existing.userId,
          tokenHash,
        });

        account = {
          subject: `local:${existing.userId}`,
          name: existing.displayName || existing.email.split("@")[0],
          email: existing.email,
        };
      }

      // 4. Explicit Sign Up
      else if (action === "signup") {
        const email =
          typeof body.email === "string" ? body.email.toLowerCase().trim() : "";
        const password = typeof body.password === "string" ? body.password : "";
        if (!email || !password || password.length < 6) {
          return Response.json(
            {
              error:
                "Valid email and password (minimum 6 characters) are required.",
            },
            { status: 400, headers: corsHeaders },
          );
        }

        const existing = await ctx.runQuery(internal.auth.getLocalUserByEmail, {
          email,
        });
        if (existing) {
          return Response.json(
            {
              error:
                "An account with this email already exists. Please sign in instead.",
            },
            { status: 409, headers: corsHeaders },
          );
        }

        const userId =
          typeof body.userId === "string" && body.userId.trim()
            ? body.userId.trim()
            : crypto.randomUUID();
        const { hash, salt, iterations } = await hashPasswordConvex(password);
        await ctx.runMutation(internal.auth.createLocalUser, {
          userId,
          email,
          passwordHash: hash,
          salt,
          iterations,
          displayName:
            typeof body.displayName === "string"
              ? body.displayName.trim()
              : undefined,
        });

        // Mint a new secure random refresh token
        newRefreshToken = generateRefreshToken();
        const tokenHash = await hashSha256(newRefreshToken);
        await ctx.runMutation(internal.auth.createSession, {
          userId,
          tokenHash,
        });

        account = {
          subject: `local:${userId}`,
          name: body.displayName?.trim() || email.split("@")[0],
          email,
        };
      } else {
        return Response.json(
          { error: `Unsupported local action: ${action}` },
          { status: 400, headers: corsHeaders },
        );
      }
    } else if (["google", "github"].includes(provider ?? "")) {
      if (
        typeof accessToken !== "string" ||
        accessToken.length < 10 ||
        accessToken.length > 8192
      ) {
        return Response.json(
          { error: "Invalid OAuth credentials." },
          { status: 400, headers: corsHeaders },
        );
      }
      account = await verifyProviderToken(
        provider as OAuthProvider,
        accessToken,
      );
    } else {
      return Response.json(
        { error: "Unsupported auth provider." },
        { status: 400, headers: corsHeaders },
      );
    }

    const privateKeyPem = process.env[PRIVATE_KEY_ENV];
    if (!privateKeyPem)
      throw new Error("Convex auth signing key is not configured.");
    const privateKey = await importPKCS8(privateKeyPem, "RS256");
    const now = Math.floor(Date.now() / 1000);
    const token = await new SignJWT({
      provider,
      name: account.name,
      email: account.email,
    })
      .setProtectedHeader({ alg: "RS256", kid: "milestone-auth-1", typ: "JWT" })
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setSubject(account.subject)
      .setIssuedAt(now)
      .setExpirationTime(now + 60 * 60)
      .sign(privateKey);

    return Response.json(
      {
        token,
        refreshToken: newRefreshToken,
        userId: account.subject.replace("local:", ""),
        name: account.name,
        email: account.email,
      },
      { headers: corsHeaders },
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Authentication token exchange failed.";
    const status = message.includes("signing key") ? 503 : 401;
    return Response.json({ error: message }, { status, headers: corsHeaders });
  }
});
