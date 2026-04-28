import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { toast } from "sonner";
import { useLang } from "./LanguageContext";

export default function SupportChat({ onClose }: { onClose: () => void }) {
  const { t, isRTL } = useLang();
  const tickets = useQuery(api.support.myTickets) ?? [];
  const createTicket = useMutation(api.support.createTicket);
  const sendMessage = useMutation(api.support.sendMessage);
  const closeTicket = useMutation(api.support.closeTicket);

  const [view, setView] = useState<"list" | "new" | "chat">("list");
  const [selectedTicket, setSelectedTicket] = useState<Id<"supportTickets"> | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [aiTyping, setAiTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const ticket = tickets.find((t) => t._id === selectedTicket);
  const prevMsgCount = useRef(0);

  // Detect when AI is about to reply (after user sends message)
  useEffect(() => {
    if (!ticket) return;
    const count = ticket.messages.length;
    const lastMsg = ticket.messages[count - 1];

    if (count > prevMsgCount.current) {
      // New message arrived
      if (lastMsg && !lastMsg.isAdmin) {
        // User just sent — show typing indicator
        setAiTyping(true);
      } else if (lastMsg && lastMsg.isAdmin) {
        // AI/admin replied — hide typing
        setAiTyping(false);
      }
      prevMsgCount.current = count;
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [ticket?.messages.length]);

  // Scroll to bottom when entering chat
  useEffect(() => {
    if (view === "chat") {
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }
  }, [view, selectedTicket]);

  async function handleCreate() {
    if (!subject.trim() || !message.trim()) return;
    setLoading(true);
    try {
      const id = await createTicket({ subject, message });
      setSelectedTicket(id);
      prevMsgCount.current = 1;
      setAiTyping(true);
      setView("chat");
      setSubject("");
      setMessage("");
      toast.success(t("تم إرسال طلب الدعم ✅", "Support ticket submitted ✅"));
    } catch (e: any) {
      toast.error(e.message || t("حدث خطأ", "An error occurred"));
    } finally {
      setLoading(false);
    }
  }

  async function handleReply() {
    if (!reply.trim() || !selectedTicket) return;
    setLoading(true);
    try {
      await sendMessage({ ticketId: selectedTicket, text: reply });
      setReply("");
      setAiTyping(true);
    } catch (e: any) {
      toast.error(e.message || t("حدث خطأ", "An error occurred"));
    } finally {
      setLoading(false);
    }
  }

  async function handleClose() {
    if (!selectedTicket) return;
    try {
      await closeTicket({ ticketId: selectedTicket });
      toast.success(t("تم إغلاق التذكرة", "Ticket closed"));
      setView("list");
      setSelectedTicket(null);
    } catch (e: any) {
      toast.error(e.message || t("حدث خطأ", "An error occurred"));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm">
      <div
        className="bg-[#0f0f1a] rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-lg overflow-hidden flex flex-col border border-white/10"
        style={{ maxHeight: "90vh" }}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="bg-gradient-to-br from-violet-700 to-indigo-700 px-5 py-4 text-white flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {(view === "chat" || view === "new") && (
                <button
                  onClick={() => { setView("list"); setSelectedTicket(null); setAiTyping(false); }}
                  className="w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                >
                  {isRTL ? "←" : "→"}
                </button>
              )}
              <div>
                <h2 className="text-lg font-black flex items-center gap-2">
                  {view === "list"
                    ? <><span>🎧</span> {t("الدعم الفني", "Technical Support")}</>
                    : view === "new"
                    ? <><span>📝</span> {t("تذكرة جديدة", "New Ticket")}</>
                    : <><span>⚖️</span> {ticket?.subject || t("المحادثة", "Chat")}</>}
                </h2>
                {view === "list" && (
                  <p className="text-violet-200 text-xs flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse inline-block"></span>
                    {t("مساعد دارك لاو الذكي متاح 24/7", "Dark Law AI Assistant available 24/7")}
                  </p>
                )}
                {view === "chat" && (
                  <p className="text-violet-200 text-xs flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse inline-block"></span>
                    {t("مساعد ذكاء اصطناعي", "AI Assistant")}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {/* List View */}
          {view === "list" && (
            <div className="p-4 space-y-3">
              {/* AI Banner */}
              <div className="bg-violet-500/10 border border-violet-500/20 rounded-2xl p-4 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-xl flex-shrink-0 shadow-lg shadow-violet-500/30">
                  🤖
                </div>
                <div>
                  <p className="font-bold text-white text-sm">{t("مساعد دارك لاو الذكي", "Dark Law AI Assistant")}</p>
                  <p className="text-white/40 text-xs mt-0.5">
                    {t("يرد فوراً على استفساراتك بالذكاء الاصطناعي", "Instantly answers your questions with AI")}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setView("new")}
                className="w-full py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-2xl font-bold text-sm transition-colors shadow-lg shadow-violet-500/20 flex items-center justify-center gap-2"
              >
                ➕ {t("فتح محادثة جديدة", "Start New Chat")}
              </button>

              {tickets.length === 0 ? (
                <div className="text-center py-12 text-white/30">
                  <p className="text-4xl mb-3">🤖</p>
                  <p className="font-medium text-white/40">{t("لا توجد محادثات بعد", "No chats yet")}</p>
                  <p className="text-xs mt-1">{t("ابدأ محادثة مع مساعد دارك لاو الذكي", "Start a chat with Dark Law AI Assistant")}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-white/30 px-1">{t("محادثاتك السابقة", "Your previous chats")}</p>
                  {tickets.map((tk) => (
                    <button
                      key={tk._id}
                      onClick={() => {
                        setSelectedTicket(tk._id);
                        prevMsgCount.current = tk.messages.length;
                        setAiTyping(false);
                        setView("chat");
                      }}
                      className={`w-full ${isRTL ? "text-right" : "text-left"} bg-white/5 hover:bg-violet-500/10 border border-white/10 hover:border-violet-500/30 rounded-2xl p-4 transition-all`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600/30 to-indigo-600/30 flex items-center justify-center text-lg flex-shrink-0">
                            🤖
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-white text-sm truncate">{tk.subject}</p>
                            <p className="text-xs text-white/30 mt-0.5">
                              {tk.messages.length} {t("رسالة", "messages")}
                            </p>
                          </div>
                        </div>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-bold flex-shrink-0 ${
                          tk.status === "open"
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                            : "bg-white/5 text-white/30 border border-white/10"
                        }`}>
                          {tk.status === "open" ? `🟢 ${t("مفتوح", "Open")}` : `🔒 ${t("مغلق", "Closed")}`}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* New Ticket View */}
          {view === "new" && (
            <div className="p-4 space-y-4">
              <div className="bg-violet-500/10 border border-violet-500/20 rounded-2xl p-3 flex items-center gap-3">
                <span className="text-2xl">⚖️</span>
                <p className="text-violet-300 text-sm">
                  {t("سيرد عليك مساعد دارك لاو الذكي فوراً!", "Dark Law AI Assistant will reply instantly!")}
                </p>
              </div>

              <div>
                <label className="block text-sm font-bold text-white/60 mb-1.5">{t("موضوع المشكلة *", "Issue Subject *")}</label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={t("مثال: مشكلة في تحميل المنتج", "e.g. Problem downloading product")}
                  className={`w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/30 focus:border-violet-500/50 outline-none text-sm ${isRTL ? "text-right" : "text-left"}`}
                  dir={isRTL ? "rtl" : "ltr"}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-white/60 mb-1.5">{t("وصف المشكلة *", "Issue Description *")}</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t("اشرح مشكلتك بالتفصيل...", "Describe your issue in detail...")}
                  rows={4}
                  className={`w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/30 focus:border-violet-500/50 outline-none text-sm resize-none ${isRTL ? "text-right" : "text-left"}`}
                  dir={isRTL ? "rtl" : "ltr"}
                />
              </div>
              <button
                onClick={handleCreate}
                disabled={loading || !subject.trim() || !message.trim()}
                className="w-full py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50 shadow-lg shadow-violet-500/20"
              >
                {loading ? `⏳ ${t("جاري الإرسال...", "Sending...")}` : `🤖 ${t("ابدأ المحادثة", "Start Chat")}`}
              </button>
            </div>
          )}

          {/* Chat View */}
          {view === "chat" && ticket && (
            <div className="flex flex-col" style={{ minHeight: 300 }}>
              <div className="p-4 space-y-3 overflow-y-auto" style={{ minHeight: 300, maxHeight: "50vh" }}>
                {ticket.messages.map((msg, i) => (
                  <div key={i} className={`flex gap-2 ${msg.isAdmin ? "justify-start" : "justify-end"}`}>
                    {msg.isAdmin && (
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-sm flex-shrink-0 self-end shadow-lg shadow-violet-500/20">
                        🤖
                      </div>
                    )}
                    <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                      msg.isAdmin
                        ? "bg-white/8 border border-white/10 text-white/90 rounded-tl-sm"
                        : "bg-violet-600 text-white rounded-tr-sm shadow-lg shadow-violet-500/20"
                    }`}>
                      {msg.isAdmin && (
                        <p className="text-xs font-bold text-violet-400 mb-1">{msg.senderName}</p>
                      )}
                      <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                      <p className={`text-xs mt-1 ${msg.isAdmin ? "text-white/30" : "text-violet-200"}`}>
                        {new Date(msg.timestamp).toLocaleTimeString(isRTL ? "ar-KW" : "en-US", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                ))}

                {/* AI Typing Indicator */}
                {aiTyping && (
                  <div className="flex gap-2 justify-start">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-sm flex-shrink-0 self-end shadow-lg shadow-violet-500/20">
                      🤖
                    </div>
                    <div className="bg-white/8 border border-white/10 rounded-2xl rounded-tl-sm px-4 py-3">
                      <div className="flex items-center gap-1">
                        <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
                        <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
                        <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
                      </div>
                    </div>
                  </div>
                )}

                {ticket.status === "closed" && (
                  <div className="text-center py-3">
                    <span className="text-xs bg-white/5 border border-white/10 text-white/30 px-3 py-1.5 rounded-full">
                      🔒 {t("تم إغلاق هذه المحادثة", "This chat has been closed")}
                    </span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </div>
          )}
        </div>

        {/* Reply Box */}
        {view === "chat" && ticket && ticket.status === "open" && (
          <div className="p-4 border-t border-white/5 flex-shrink-0 bg-[#0d0d14]">
            <div className="flex gap-2">
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleReply()}
                placeholder={t("اكتب رسالتك...", "Write your message...")}
                className={`flex-1 px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/30 focus:border-violet-500/50 outline-none text-sm ${isRTL ? "text-right" : "text-left"}`}
                dir={isRTL ? "rtl" : "ltr"}
                disabled={loading}
              />
              <button
                onClick={handleReply}
                disabled={loading || !reply.trim()}
                className="px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50 shadow-lg shadow-violet-500/20"
              >
                {isRTL ? "←" : "→"}
              </button>
            </div>
            <button
              onClick={handleClose}
              className="mt-2 w-full text-xs text-white/20 hover:text-red-400 transition-colors py-1"
            >
              {t("إغلاق المحادثة", "Close Chat")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
