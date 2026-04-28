import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const purchase = mutation({
  args: {
    productId: v.id("products"),
    ibanNote: v.optional(v.string()),
    paymentMethod: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const product = await ctx.db.get(args.productId);
    if (!product || !product.isPublished) throw new Error("Product not found");

    const existing = await ctx.db
      .query("orders")
      .withIndex("by_user_and_product", (q) =>
        q.eq("userId", userId).eq("productId", args.productId)
      )
      .unique();
    if (existing) {
      if (existing.status === "rejected") {
        // Allow re-purchase: update the existing order instead of creating a new one
        await ctx.db.patch(existing._id, {
          status: product.price === 0 ? "completed" : "pending",
          paymentMethod: args.paymentMethod,
          ibanNote: args.ibanNote,
          paymentProofId: undefined,
          reviewedBy: undefined,
          reviewedAt: undefined,
        });
        if (product.price === 0) {
          await ctx.db.patch(args.productId, { downloadCount: product.downloadCount + 1 });
        }
        return existing._id;
      }
      throw new Error("Already purchased");
    }

    // Free products are auto-completed
    const status = product.price === 0 ? "completed" : "pending";

    const orderId = await ctx.db.insert("orders", {
      userId,
      productId: args.productId,
      amount: product.price,
      status,
      ibanNote: args.ibanNote,
      paymentMethod: args.paymentMethod,
    });

    if (product.price === 0) {
      await ctx.db.patch(args.productId, {
        downloadCount: product.downloadCount + 1,
      });
    }

    return orderId;
  },
});

export const uploadPaymentProof = mutation({
  args: {
    orderId: v.id("orders"),
    proofStorageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const order = await ctx.db.get(args.orderId);
    if (!order || order.userId !== userId) throw new Error("Order not found");
    await ctx.db.patch(args.orderId, { paymentProofId: args.proofStorageId });
  },
});

export const generateProofUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
  },
});

export const myOrders = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    return Promise.all(
      orders.map(async (order) => {
        const product = await ctx.db.get(order.productId);
        const proofUrl = order.paymentProofId
          ? await ctx.storage.getUrl(order.paymentProofId)
          : null;
        return { ...order, product, proofUrl };
      })
    );
  },
});

export const getMyOrder = query({
  args: { productId: v.id("products") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    return await ctx.db
      .query("orders")
      .withIndex("by_user_and_product", (q) =>
        q.eq("userId", userId).eq("productId", args.productId)
      )
      .unique();
  },
});

export const hasPurchased = query({
  args: { productId: v.id("products") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return false;

    const order = await ctx.db
      .query("orders")
      .withIndex("by_user_and_product", (q) =>
        q.eq("userId", userId).eq("productId", args.productId)
      )
      .unique();
    return order ? order.status : false;
  },
});

export const getDownloadUrl = query({
  args: { productId: v.id("products") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const order = await ctx.db
      .query("orders")
      .withIndex("by_user_and_product", (q) =>
        q.eq("userId", userId).eq("productId", args.productId)
      )
      .unique();
    if (!order || order.status !== "completed") return null;

    const product = await ctx.db.get(args.productId);
    if (!product?.fileId) return null;

    return await ctx.storage.getUrl(product.fileId);
  },
});

export const pendingOrdersCount = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return 0;
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!admin) return 0;
    const orders = await ctx.db
      .query("orders")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .collect();
    // Count all pending orders (with or without proof)
    return orders.length;
  },
});

export const allOrders = query({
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
      !(admin.permissions ?? []).includes("server_owner") &&
      !(admin.permissions ?? ["super_admin"]).includes("super_admin") &&
      !(admin.permissions ?? []).includes("manage_orders")
    ) return [];

    const orders = await ctx.db.query("orders").order("desc").collect();
    return Promise.all(
      orders.map(async (order) => {
        const product = await ctx.db.get(order.productId);
        const user = await ctx.db.get(order.userId);
        const profile = await ctx.db
          .query("userProfiles")
          .withIndex("by_user", (q) => q.eq("userId", order.userId))
          .unique();
        const proofUrl = order.paymentProofId
          ? await ctx.storage.getUrl(order.paymentProofId)
          : null;
        return { ...order, product, user, profile, proofUrl };
      })
    );
  },
});

export const resetAllOrders = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!admin) throw new Error("Not authorized");
    const perms = admin.permissions ?? ["super_admin"];
    if (!perms.includes("server_owner") && !perms.includes("super_admin")) throw new Error("Insufficient permissions");

    const orders = await ctx.db.query("orders").collect();
    for (const order of orders) {
      await ctx.db.delete(order._id);
    }

    // Reset download counts on all products
    const products = await ctx.db.query("products").collect();
    for (const product of products) {
      await ctx.db.patch(product._id, { downloadCount: 0 });
    }

    return orders.length;
  },
});

export const reviewOrder = mutation({
  args: {
    orderId: v.id("orders"),
    status: v.string(), // "completed" | "rejected"
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!admin) throw new Error("Not authorized");
    const perms = admin.permissions ?? ["super_admin"];
    if (
      !perms.includes("server_owner") &&
      !perms.includes("super_admin") &&
      !perms.includes("manage_orders")
    ) throw new Error("Insufficient permissions");

    const order = await ctx.db.get(args.orderId);
    if (!order) throw new Error("Order not found");

    await ctx.db.patch(args.orderId, {
      status: args.status,
      reviewedBy: userId,
      reviewedAt: Date.now(),
    });

    if (args.status === "completed") {
      const product = await ctx.db.get(order.productId);
      if (product) {
        await ctx.db.patch(order.productId, {
          downloadCount: product.downloadCount + 1,
        });
      }
    }
  },
});
