import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

async function requireAdmin(ctx: any) {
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
    !perms.includes("manage_products")
  ) throw new Error("Insufficient permissions");
  return userId;
}

export const listPublished = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, args) => {
    let products;
    if (args.category && args.category !== "all") {
      products = await ctx.db
        .query("products")
        .withIndex("by_category", (q) => q.eq("category", args.category!))
        .filter((q) => q.eq(q.field("isPublished"), true))
        .collect();
    } else {
      products = await ctx.db
        .query("products")
        .withIndex("by_published", (q) => q.eq("isPublished", true))
        .collect();
    }

    return Promise.all(
      products.map(async (p) => ({
        ...p,
        previewImageUrl: p.previewImageId
          ? await ctx.storage.getUrl(p.previewImageId)
          : null,
      }))
    );
  },
});

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!admin) return [];

    const products = await ctx.db.query("products").collect();
    return Promise.all(
      products.map(async (p) => ({
        ...p,
        previewImageUrl: p.previewImageId
          ? await ctx.storage.getUrl(p.previewImageId)
          : null,
      }))
    );
  },
});

export const getById = query({
  args: { productId: v.id("products") },
  handler: async (ctx, args) => {
    const product = await ctx.db.get(args.productId);
    if (!product) return null;
    return {
      ...product,
      previewImageUrl: product.previewImageId
        ? await ctx.storage.getUrl(product.previewImageId)
        : null,
    };
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    price: v.number(),
    category: v.string(),
    tags: v.array(v.string()),
    fileId: v.optional(v.id("_storage")),
    previewImageId: v.optional(v.id("_storage")),
    isPublished: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.insert("products", {
      ...args,
      downloadCount: 0,
    });
  },
});

export const update = mutation({
  args: {
    productId: v.id("products"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    price: v.optional(v.number()),
    category: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    fileId: v.optional(v.id("_storage")),
    previewImageId: v.optional(v.id("_storage")),
    isPublished: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const { productId, ...rest } = args;
    await ctx.db.patch(productId, rest);
  },
});

export const remove = mutation({
  args: { productId: v.id("products") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.productId);
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});
