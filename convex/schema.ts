import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { v } from "convex/values";

const applicationTables = {
  userProfiles: defineTable({
    userId: v.id("users"),
    username: v.string(),
    discordId: v.optional(v.string()),
    discordUsername: v.optional(v.string()),
    discordAvatar: v.optional(v.string()),
    fivemName: v.optional(v.string()),
    roleId: v.optional(v.id("roles")),
    serverRank: v.optional(v.string()),
    isBanned: v.optional(v.boolean()),
    banReason: v.optional(v.string()),
    notes: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_username", ["username"]),

  roles: defineTable({
    name: v.string(),
    color: v.string(),
    icon: v.string(),
    permissions: v.array(v.string()),
    isDefault: v.optional(v.boolean()),
    createdBy: v.id("users"),
  }),

  products: defineTable({
    title: v.string(),
    description: v.string(),
    price: v.number(),
    category: v.string(),
    fileId: v.optional(v.id("_storage")),
    previewImageId: v.optional(v.id("_storage")),
    tags: v.array(v.string()),
    isPublished: v.boolean(),
    downloadCount: v.number(),
  })
    .index("by_category", ["category"])
    .index("by_published", ["isPublished"]),

  orders: defineTable({
    userId: v.id("users"),
    productId: v.id("products"),
    amount: v.number(),
    status: v.string(),
    paymentMethod: v.optional(v.string()),
    paymentProofId: v.optional(v.id("_storage")),
    ibanNote: v.optional(v.string()),
    reviewedBy: v.optional(v.id("users")),
    reviewedAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_product", ["productId"])
    .index("by_user_and_product", ["userId", "productId"])
    .index("by_status", ["status"]),

  admins: defineTable({
    userId: v.id("users"),
    permissions: v.optional(v.array(v.string())),
  }).index("by_user", ["userId"]),

  apiKeys: defineTable({
    key: v.string(),
    name: v.string(),
    createdBy: v.id("users"),
    isActive: v.boolean(),
    lastUsed: v.optional(v.number()),
    usageCount: v.number(),
  })
    .index("by_key", ["key"])
    .index("by_creator", ["createdBy"]),

  paymentSettings: defineTable({
    method: v.string(),
    isEnabled: v.boolean(),
    details: v.string(),
    label: v.string(),
  }).index("by_method", ["method"]),

  supportTickets: defineTable({
    userId: v.id("users"),
    username: v.string(),
    subject: v.string(),
    status: v.string(),
    messages: v.array(
      v.object({
        senderId: v.string(),
        senderName: v.string(),
        isAdmin: v.boolean(),
        text: v.string(),
        timestamp: v.number(),
      })
    ),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  siteSettings: defineTable({
    key: v.string(),
    value: v.string(),
  }).index("by_key", ["key"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
