import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

async function requireManageAdmins(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Not authenticated");
  const admin = await ctx.db
    .query("admins")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .unique();
  if (!admin) throw new Error("Not authorized");
  const perms = admin.permissions ?? ["super_admin"];
  if (!perms.includes("server_owner") && !perms.includes("super_admin") && !perms.includes("manage_admins"))
    throw new Error("Insufficient permissions");
  return userId;
}

export const listRoles = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!admin) return [];
    return await ctx.db.query("roles").collect();
  },
});

export const createRole = mutation({
  args: {
    name: v.string(),
    color: v.string(),
    icon: v.string(),
    permissions: v.array(v.string()),
    isDefault: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await requireManageAdmins(ctx);
    if (args.isDefault) {
      const existing = await ctx.db.query("roles").collect();
      for (const r of existing) {
        if (r.isDefault) await ctx.db.patch(r._id, { isDefault: false });
      }
    }
    return await ctx.db.insert("roles", { ...args, createdBy: userId });
  },
});

export const updateRole = mutation({
  args: {
    roleId: v.id("roles"),
    name: v.string(),
    color: v.string(),
    icon: v.string(),
    permissions: v.array(v.string()),
    isDefault: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireManageAdmins(ctx);
    const { roleId, ...data } = args;
    if (data.isDefault) {
      const existing = await ctx.db.query("roles").collect();
      for (const r of existing) {
        if (r.isDefault && r._id !== roleId) await ctx.db.patch(r._id, { isDefault: false });
      }
    }
    await ctx.db.patch(roleId, data);
  },
});

export const deleteRole = mutation({
  args: { roleId: v.id("roles") },
  handler: async (ctx, args) => {
    await requireManageAdmins(ctx);
    // Remove role from all users who have it
    const profiles = await ctx.db.query("userProfiles").collect();
    for (const p of profiles) {
      if (p.roleId === args.roleId) {
        await ctx.db.patch(p._id, { roleId: undefined });
      }
    }
    await ctx.db.delete(args.roleId);
  },
});

export const assignRole = mutation({
  args: {
    targetUserId: v.id("users"),
    roleId: v.optional(v.id("roles")),
  },
  handler: async (ctx, args) => {
    await requireManageAdmins(ctx);
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .unique();
    if (!profile) throw new Error("User profile not found");
    await ctx.db.patch(profile._id, { roleId: args.roleId });
  },
});

export const updateUserNotes = mutation({
  args: {
    targetUserId: v.id("users"),
    notes: v.string(),
  },
  handler: async (ctx, args) => {
    await requireManageAdmins(ctx);
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .unique();
    if (!profile) throw new Error("User profile not found");
    await ctx.db.patch(profile._id, { notes: args.notes.trim() || undefined });
  },
});

export const banUser = mutation({
  args: {
    targetUserId: v.id("users"),
    isBanned: v.boolean(),
    banReason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireManageAdmins(ctx);
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .unique();
    if (!profile) throw new Error("User profile not found");
    await ctx.db.patch(profile._id, {
      isBanned: args.isBanned || undefined,
      banReason: args.isBanned ? args.banReason?.trim() : undefined,
    });
  },
});
