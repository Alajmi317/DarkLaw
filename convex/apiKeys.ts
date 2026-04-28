import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

async function requireApiKeyPermission(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Not authenticated");
  const admin = await ctx.db
    .query("admins")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .unique();
  if (!admin) throw new Error("Not authorized");
  const perms = admin.permissions ?? ["super_admin"];
  if (
    !perms.includes("server_owner") &&
    !perms.includes("super_admin") &&
    !perms.includes("manage_api_keys")
  ) throw new Error("Insufficient permissions");
  return userId;
}

function generateKey(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let key = "saqr_";
  for (let i = 0; i < 32; i++) {
    key += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return key;
}

export const createApiKey = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireApiKeyPermission(ctx);
    const key = generateKey();
    await ctx.db.insert("apiKeys", {
      key,
      name: args.name,
      createdBy: userId,
      isActive: true,
      usageCount: 0,
    });
    return key;
  },
});

export const listApiKeys = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!admin) return [];
    if (
      !(admin.permissions ?? ["super_admin"]).includes("super_admin") &&
      !(admin.permissions ?? []).includes("manage_api_keys")
    ) return [];

    return await ctx.db.query("apiKeys").collect();
  },
});

export const revokeApiKey = mutation({
  args: { keyId: v.id("apiKeys") },
  handler: async (ctx, args) => {
    await requireApiKeyPermission(ctx);
    await ctx.db.patch(args.keyId, { isActive: false });
  },
});

export const deleteApiKey = mutation({
  args: { keyId: v.id("apiKeys") },
  handler: async (ctx, args) => {
    await requireApiKeyPermission(ctx);
    await ctx.db.delete(args.keyId);
  },
});

export const validateApiKey = query({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const apiKey = await ctx.db
      .query("apiKeys")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
    if (!apiKey || !apiKey.isActive) return null;
    return { valid: true, name: apiKey.name };
  },
});
