import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

async function requireUser(ctx: {
  auth: { getUserIdentity: () => Promise<{ subject: string } | null> };
}) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error('Authentication required.');
  return identity.subject;
}

/** Generates a short-lived Convex File Storage upload URL for local-lite/storage. */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/** Resolves a serving URL for a stored Convex file. */
export const getUrl = query({
  args: { storageId: v.id('_storage') },
  handler: async (ctx, { storageId }) => {
    await requireUser(ctx);
    return await ctx.storage.getUrl(storageId);
  },
});

/** Deletes a file from Convex File Storage. */
export const deleteFile = mutation({
  args: { storageId: v.id('_storage') },
  handler: async (ctx, { storageId }) => {
    await requireUser(ctx);
    await ctx.storage.delete(storageId);
  },
});
