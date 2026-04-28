import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";

export const createTicket = mutation({
  args: {
    subject: v.string(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const username = profile?.username || "مستخدم";

    const ticketId = await ctx.db.insert("supportTickets", {
      userId,
      username,
      subject: args.subject.trim(),
      status: "open",
      messages: [
        {
          senderId: userId,
          senderName: username,
          isAdmin: false,
          text: args.message.trim(),
          timestamp: Date.now(),
        },
      ],
    });

    // Schedule AI reply
    await ctx.scheduler.runAfter(500, internal.aiSupport.generateAIReply, {
      ticketId,
      subject: args.subject.trim(),
      userMessage: args.message.trim(),
      conversationHistory: [
        { role: "user", content: `الموضوع: ${args.subject.trim()}\n\n${args.message.trim()}` },
      ],
    });

    return ticketId;
  },
});

export const sendMessage = mutation({
  args: {
    ticketId: v.id("supportTickets"),
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) throw new Error("Ticket not found");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const isAdmin = !!admin;

    // Only ticket owner or admin can send messages
    if (ticket.userId !== userId && !isAdmin) {
      throw new Error("Not authorized");
    }

    const newMessages = [
      ...ticket.messages,
      {
        senderId: userId,
        senderName: profile?.username || (isAdmin ? "الدعم الفني" : "مستخدم"),
        isAdmin,
        text: args.text.trim(),
        timestamp: Date.now(),
      },
    ];

    await ctx.db.patch(args.ticketId, { messages: newMessages });

    // If user (not admin) sent the message, trigger AI reply
    if (!isAdmin) {
      // Build conversation history for AI context
      const history = newMessages.map((m) => ({
        role: m.isAdmin ? "assistant" : "user",
        content: m.text,
      }));

      await ctx.scheduler.runAfter(500, internal.aiSupport.generateAIReply, {
        ticketId: args.ticketId,
        subject: ticket.subject,
        userMessage: args.text.trim(),
        conversationHistory: history,
      });
    }
  },
});

export const addAIMessage = internalMutation({
  args: {
    ticketId: v.id("supportTickets"),
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) return;

    const newMessages = [
      ...ticket.messages,
      {
        senderId: "ai",
        senderName: "مساعد دارك لاو الذكي ⚖️",
        isAdmin: true,
        text: args.text,
        timestamp: Date.now(),
      },
    ];

    await ctx.db.patch(args.ticketId, { messages: newMessages });
  },
});

export const closeTicket = mutation({
  args: { ticketId: v.id("supportTickets") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) throw new Error("Ticket not found");

    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (ticket.userId !== userId && !admin) throw new Error("Not authorized");

    await ctx.db.patch(args.ticketId, { status: "closed" });
  },
});

export const myTickets = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db
      .query("supportTickets")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const allTickets = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!admin) return [];
    return await ctx.db.query("supportTickets").order("desc").collect();
  },
});

export const openTicketsCount = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return 0;
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!admin) return 0;
    const tickets = await ctx.db
      .query("supportTickets")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .collect();
    return tickets.length;
  },
});
