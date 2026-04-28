import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

const DEFAULT_METHODS = [
  { method: "iban", label: "تحويل بنكي (إيبان)", details: "KW74BBYN0000000000000747789001", isEnabled: true },
  { method: "knet", label: "كي نت", details: "", isEnabled: false },
  { method: "applepay", label: "Apple Pay", details: "", isEnabled: false },
  { method: "paypal", label: "PayPal", details: "", isEnabled: false },
];

async function requireAdmin(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Not authenticated");
  const admin = await ctx.db
    .query("admins")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .unique();
  if (!admin) throw new Error("Not authorized");
  const perms = admin.permissions ?? ["super_admin"];
  if (!perms.includes("server_owner") && !perms.includes("super_admin") && !perms.includes("manage_orders")) {
    throw new Error("Insufficient permissions");
  }
  return userId;
}

export const getPaymentMethods = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("paymentSettings").collect();
    if (rows.length === 0) {
      // Return defaults if not configured yet
      return DEFAULT_METHODS;
    }
    return rows;
  },
});

export const upsertPaymentMethod = mutation({
  args: {
    method: v.string(),
    label: v.string(),
    details: v.string(),
    isEnabled: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db
      .query("paymentSettings")
      .withIndex("by_method", (q) => q.eq("method", args.method))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, {
        label: args.label,
        details: args.details,
        isEnabled: args.isEnabled,
      });
    } else {
      await ctx.db.insert("paymentSettings", args);
    }
  },
});

export const initDefaults = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("paymentSettings").collect();
    if (existing.length > 0) return;
    for (const m of DEFAULT_METHODS) {
      await ctx.db.insert("paymentSettings", m);
    }
  },
});
