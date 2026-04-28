import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { PERMISSIONS, type PermissionKey } from "./permissions";

const SUPER_ADMIN_USERNAME = "Msfr";

export { PERMISSIONS };

export const ALL_PERMISSION_KEYS = Object.keys(PERMISSIONS) as PermissionKey[];

// Legacy list for backward compat
export const ALL_PERMISSIONS = ALL_PERMISSION_KEYS;

export type Permission = PermissionKey;

export async function hasPermission(ctx: any, permission: PermissionKey): Promise<boolean> {
  const userId = await getAuthUserId(ctx);
  if (!userId) return false;
  const admin = await ctx.db
    .query("admins")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .unique();
  if (!admin) return false;
  const perms: string[] = admin.permissions ?? ["super_admin"];
  return perms.includes("server_owner") || perms.includes("super_admin") || perms.includes(permission);
}

async function requirePermission(ctx: any, permission: PermissionKey) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Not authenticated");
  const admin = await ctx.db
    .query("admins")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .unique();
  if (!admin) throw new Error("Not authorized");
  const perms: string[] = admin.permissions ?? ["super_admin"];
  if (perms.includes("server_owner") || perms.includes("super_admin") || perms.includes(permission)) return userId;
  throw new Error("Insufficient permissions");
}

export const isAdmin = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return false;
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    return !!admin;
  },
});

export const getMyPermissions = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    return admin?.permissions ?? (admin ? ["super_admin"] : []);
  },
});

export const makeMeAdmin = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const existingAdmins = await ctx.db.query("admins").collect();
    if (existingAdmins.length > 0) throw new Error("Admins already exist");
    await ctx.db.insert("admins", { userId, permissions: ["server_owner", "super_admin"] });
  },
});

export const setUsername = mutation({
  args: { username: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const trimmed = args.username.trim();
    if (!trimmed) throw new Error("اسم المستخدم لا يمكن أن يكون فارغاً");
    if (trimmed.length < 3) throw new Error("اسم المستخدم يجب أن يكون 3 أحرف على الأقل");

    const existing = await ctx.db
      .query("userProfiles")
      .withIndex("by_username", (q) => q.eq("username", trimmed))
      .unique();
    if (existing && existing.userId !== userId) throw new Error("اسم المستخدم مستخدم بالفعل");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (profile) {
      await ctx.db.patch(profile._id, { username: trimmed });
    } else {
      await ctx.db.insert("userProfiles", { userId, username: trimmed });
    }

    if (trimmed === SUPER_ADMIN_USERNAME) {
      const adminRecord = await ctx.db
        .query("admins")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .unique();
      if (!adminRecord) {
        await ctx.db.insert("admins", { userId, permissions: ["server_owner", "super_admin"] });
      } else if (!adminRecord.permissions?.includes("server_owner")) {
        await ctx.db.patch(adminRecord._id, { permissions: ["server_owner", "super_admin"] });
      }
    }
  },
});

export const getMyProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    return await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
  },
});

export const updateLinkedAccounts = mutation({
  args: {
    discordId: v.optional(v.string()),
    discordUsername: v.optional(v.string()),
    discordAvatar: v.optional(v.string()),
    fivemName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!profile) throw new Error("يجب تعيين اسم مستخدم أولاً");
    await ctx.db.patch(profile._id, {
      discordId: args.discordId?.trim() || undefined,
      discordUsername: args.discordUsername?.trim() || undefined,
      discordAvatar: args.discordAvatar?.trim() || undefined,
      fivemName: args.fivemName?.trim() || undefined,
    });
  },
});

export const getUserProfile = query({
  args: { targetUserId: v.id("users") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!admin) return null;
    const myPerms: string[] = admin.permissions ?? ["super_admin"];
    if (!myPerms.includes("server_owner") && !myPerms.includes("super_admin") && !myPerms.includes("manage_admins") && !myPerms.includes("view_users")) return null;

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .unique();
    if (!profile) return null;

    const targetAdmin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .unique();

    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .collect();

    const ordersWithProducts = await Promise.all(
      orders.map(async (o) => {
        const product = await ctx.db.get(o.productId);
        return { ...o, productTitle: product?.title ?? "منتج محذوف" };
      })
    );

    const user = await ctx.db.get(args.targetUserId);
    const role = profile.roleId ? await ctx.db.get(profile.roleId) : null;

    return {
      ...profile,
      email: (user as any)?.email ?? null,
      isAdmin: !!targetAdmin,
      permissions: targetAdmin?.permissions ?? [],
      role,
      orders: ordersWithProducts,
      totalSpent: ordersWithProducts
        .filter((o) => o.status === "completed")
        .reduce((sum, o) => sum + o.amount, 0),
      completedOrders: ordersWithProducts.filter((o) => o.status === "completed").length,
    };
  },
});

export const listAllUsers = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!admin) return [];
    const myPerms: string[] = admin.permissions ?? ["super_admin"];
    if (
      !myPerms.includes("server_owner") &&
      !myPerms.includes("super_admin") &&
      !myPerms.includes("manage_admins") &&
      !myPerms.includes("view_users")
    ) return [];

    const profiles = await ctx.db.query("userProfiles").collect();
    const admins = await ctx.db.query("admins").collect();
    const roles = await ctx.db.query("roles").collect();
    const adminMap: Record<string, string[]> = {};
    for (const a of admins) {
      adminMap[a.userId] = a.permissions ?? ["super_admin"];
    }
    const roleMap: Record<string, any> = {};
    for (const r of roles) {
      roleMap[r._id] = r;
    }
    const users = await ctx.db.query("users" as any).collect();
    const userEmailMap: Record<string, string> = {};
    for (const u of users) {
      userEmailMap[u._id] = (u as any).email ?? "";
    }

    return profiles.map((p) => ({
      ...p,
      email: userEmailMap[p.userId] ?? "",
      isAdmin: !!adminMap[p.userId],
      permissions: adminMap[p.userId] ?? [],
      role: p.roleId ? roleMap[p.roleId] ?? null : null,
    }));
  },
});

export const setAdminPermissions = mutation({
  args: {
    targetUserId: v.id("users"),
    permissions: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const callerId = await requirePermission(ctx, "manage_admins");
    if (callerId === args.targetUserId) throw new Error("لا يمكنك تعديل صلاحياتك الخاصة");

    const callerAdmin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", callerId))
      .unique();
    const callerPerms: string[] = callerAdmin?.permissions ?? ["super_admin"];
    const callerIsOwner = callerPerms.includes("server_owner");
    const callerIsSuperAdmin = callerIsOwner || callerPerms.includes("super_admin");

    if (!callerIsSuperAdmin && args.permissions.includes("super_admin"))
      throw new Error("ليس لديك صلاحية منح رتبة مشرف عام");

    if (!callerIsOwner && args.permissions.includes("server_owner"))
      throw new Error("فقط مالك السيرفر يمكنه منح رتبة مالك السيرفر");

    const targetAdmin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .unique();

    if (!callerIsSuperAdmin && targetAdmin?.permissions?.includes("super_admin"))
      throw new Error("لا يمكنك تعديل صلاحيات مشرف عام");

    if (!callerIsOwner && targetAdmin?.permissions?.includes("server_owner"))
      throw new Error("لا يمكنك تعديل صلاحيات مالك السيرفر");

    // Non-super-admin can only grant permissions they themselves have
    if (!callerIsSuperAdmin) {
      for (const perm of args.permissions) {
        if (!callerPerms.includes(perm)) {
          const permLabel = (PERMISSIONS as any)[perm]?.label ?? perm;
          throw new Error(`لا يمكنك منح صلاحية "${permLabel}" لأنك لا تملكها`);
        }
      }
    }

    if (args.permissions.length === 0) {
      if (targetAdmin) await ctx.db.delete(targetAdmin._id);
    } else {
      if (targetAdmin) {
        await ctx.db.patch(targetAdmin._id, { permissions: args.permissions });
      } else {
        await ctx.db.insert("admins", { userId: args.targetUserId, permissions: args.permissions });
      }
    }
  },
});

export const removeAdmin = mutation({
  args: { targetUserId: v.id("users") },
  handler: async (ctx, args) => {
    const callerId = await requirePermission(ctx, "manage_admins");
    if (callerId === args.targetUserId) throw new Error("لا يمكنك إزالة نفسك");

    const callerAdmin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", callerId))
      .unique();
    const callerPerms = callerAdmin?.permissions ?? ["super_admin"];
    const callerIsOwner = callerPerms.includes("server_owner");
    const callerIsSuperAdmin = callerIsOwner || callerPerms.includes("super_admin");

    const targetAdmin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", args.targetUserId))
      .unique();

    if (!callerIsSuperAdmin && targetAdmin?.permissions?.includes("super_admin"))
      throw new Error("لا يمكنك إزالة مشرف عام");

    if (!callerIsOwner && targetAdmin?.permissions?.includes("server_owner"))
      throw new Error("لا يمكنك إزالة مالك السيرفر");

    if (targetAdmin) await ctx.db.delete(targetAdmin._id);
  },
});
