import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

async function requireServerOwner(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Not authenticated");
  const admin = await ctx.db
    .query("admins")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .unique();
  if (!admin) throw new Error("Not authorized");
  const perms: string[] = admin.permissions ?? [];
  if (!perms.includes("server_owner"))
    throw new Error("Insufficient permissions — Server Owner only");
  return userId;
}

export const getSettings = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("siteSettings").collect();
    const result: Record<string, string> = {};
    for (const row of rows) {
      result[row.key] = row.value;
    }
    return result;
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireServerOwner(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const getServerImageUrl = query({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db
      .query("siteSettings")
      .withIndex("by_key", (q) => q.eq("key", "server_image_id"))
      .unique();
    if (!row) return null;
    const storageId = row.value as any;
    return await ctx.storage.getUrl(storageId);
  },
});

export const setSetting = mutation({
  args: { key: v.string(), value: v.string() },
  handler: async (ctx, args) => {
    await requireServerOwner(ctx);
    const existing = await ctx.db
      .query("siteSettings")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { value: args.value });
    } else {
      await ctx.db.insert("siteSettings", { key: args.key, value: args.value });
    }
  },
});

export const deleteUser = mutation({
  args: { targetUserId: v.id("users") },
  handler: async (ctx, args) => {
    await requireServerOwner(ctx);

    // Delete profile
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .unique();
    if (profile) await ctx.db.delete(profile._id);

    // Delete admin record
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .unique();
    if (admin) await ctx.db.delete(admin._id);

    // Delete orders
    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .collect();
    for (const o of orders) await ctx.db.delete(o._id);

    // Delete support tickets
    const tickets = await ctx.db
      .query("supportTickets")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .collect();
    for (const t of tickets) await ctx.db.delete(t._id);
  },
});

export const getCategories = query({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db
      .query("siteSettings")
      .withIndex("by_key", (q) => q.eq("key", "categories"))
      .unique();
    if (!row) return ["السيارات", "الرواعي", "السكنات", "أخرى"];
    try {
      return JSON.parse(row.value) as string[];
    } catch {
      return ["السيارات", "الرواعي", "السكنات", "أخرى"];
    }
  },
});

export const setCategories = mutation({
  args: { categories: v.array(v.string()) },
  handler: async (ctx, args) => {
    await requireServerOwner(ctx);
    const existing = await ctx.db
      .query("siteSettings")
      .withIndex("by_key", (q) => q.eq("key", "categories"))
      .unique();
    const value = JSON.stringify(args.categories);
    if (existing) {
      await ctx.db.patch(existing._id, { value });
    } else {
      await ctx.db.insert("siteSettings", { key: "categories", value });
    }
  },
});

export const setUserServerRank = mutation({
  args: {
    targetUserId: v.id("users"),
    serverRank: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireServerOwner(ctx);
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .unique();
    if (!profile) throw new Error("User profile not found");
    await ctx.db.patch(profile._id, { serverRank: args.serverRank });

    // If assigning server_owner rank, also grant super_admin permissions
    if (args.serverRank === "server_owner") {
      const adminRecord = await ctx.db
        .query("admins")
        .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
        .unique();
      if (!adminRecord) {
        await ctx.db.insert("admins", { userId: args.targetUserId, permissions: ["server_owner", "super_admin"] });
      } else {
        const perms = adminRecord.permissions ?? [];
        if (!perms.includes("server_owner")) {
          await ctx.db.patch(adminRecord._id, { permissions: [...perms, "server_owner", "super_admin"] });
        }
      }
    }
  },
});
