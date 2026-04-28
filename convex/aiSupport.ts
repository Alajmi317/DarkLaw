"use node";
import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.CONVEX_OPENAI_BASE_URL,
  apiKey: process.env.CONVEX_OPENAI_API_KEY,
});

export const generateAIReply = internalAction({
  args: {
    ticketId: v.id("supportTickets"),
    subject: v.string(),
    userMessage: v.string(),
    conversationHistory: v.array(
      v.object({
        role: v.string(),
        content: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const systemPrompt = `أنت مساعد دعم فني ذكي لمتجر دارك لاو (Dark Law)، وهو متجر رقمي متخصص في بيع ملفات GTA وFiveM مثل المابات والسيارات والسكربتات والايتمات.

معلومات عن المتجر:
- يبيع المتجر ملفات رقمية عالية الجودة لتطوير مشاريع GTA وFiveM
- الفئات: مابات، سيارات، سكربتات، ايتمات، أخرى
- طرق الدفع: تحويل بنكي (IBAN)، K-Net، Apple Pay، PayPal
- بعد الدفع يتم مراجعة الطلب خلال 24 ساعة
- يمكن للمستخدمين ربط حسابات Discord وFiveM بحساباتهم

مهمتك:
- الرد بشكل ودي ومهني باللغة العربية
- مساعدة المستخدمين في مشاكل الشراء والتحميل والدفع
- إذا كانت المشكلة تحتاج تدخل بشري، أخبر المستخدم أن فريق الدعم سيتواصل معه قريباً
- الردود يجب أن تكون مختصرة ومفيدة (2-4 جمل)
- استخدم إيموجي بشكل معتدل لجعل الردود أكثر ودية`;

    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt },
      ...args.conversationHistory.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    ];

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-4.1-nano",
        messages,
        max_tokens: 300,
      });

      const aiReply = completion.choices[0].message.content;
      if (!aiReply) return;

      await ctx.runMutation(internal.support.addAIMessage, {
        ticketId: args.ticketId,
        text: aiReply,
      });
    } catch (e) {
      console.error("AI reply failed:", e);
    }
  },
});
