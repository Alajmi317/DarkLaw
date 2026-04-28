import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { toast } from "sonner";

export default function AdminSupportPanel() {
  const tickets = useQuery(api.support.allTickets) ?? [];
  const sendMessage = useMutation(api.support.sendMessage);
  const closeTicket = useMutation(api.support.closeTicket);

  const [selectedTicket, setSelectedTicket] = useState<Id<"supportTickets"> | null>(null);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"all" | "open" | "closed">("open");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const ticket = tickets.find((t) => t._id === selectedTicket);

  useEffect(() => {
    if (selectedTicket) {
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }
  }, [ticket?.messages.length, selectedTicket]);

  async function handleReply() {
    if (!reply.trim() || !selectedTicket) return;
    setLoading(true);
    try {
      await sendMessage({ ticketId: selectedTicket, text: reply });
      setReply("");
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    } finally {
      setLoading(false);
    }
  }

  async function handleClose(ticketId: Id<"supportTickets">) {
    try {
      await closeTicket({ ticketId });
      toast.success("تم إغلاق التذكرة");
      if (selectedTicket === ticketId) setSelectedTicket(null);
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    }
  }

  const filtered = filter === "all" ? tickets : tickets.filter((t) => t.status === filter);

  return (
    <div className="flex gap-4 h-[600px]" dir="rtl">
      {/* Tickets List */}
      <div className="w-80 flex-shrink-0 bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h3 className="font-bold text-gray-900 mb-2">🎧 تذاكر الدعم</h3>
          <div className="flex gap-1">
            {(["open", "closed", "all"] as const).map((f) => {
              const count = f === "all" ? tickets.length : tickets.filter((t) => t.status === f).length;
              const labels = { open: "مفتوحة", closed: "مغلقة", all: "الكل" };
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filter === f ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                  }`}
                >
                  {labels[f]} ({count})
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <p className="text-3xl mb-2">📭</p>
              <p className="text-sm">لا توجد تذاكر</p>
            </div>
          ) : (
            filtered.map((tk) => (
              <button
                key={tk._id}
                onClick={() => setSelectedTicket(tk._id)}
                className={`w-full text-right px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors ${
                  selectedTicket === tk._id ? "bg-indigo-50 border-r-2 border-r-indigo-500" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm truncate">{tk.subject}</p>
                    <p className="text-xs text-gray-400 mt-0.5">👤 {tk.username}</p>
                    <p className="text-xs text-gray-400">{tk.messages.length} رسالة</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${
                    tk.status === "open"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-gray-100 text-gray-500"
                  }`}>
                    {tk.status === "open" ? "🟢" : "🔒"}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden">
        {!ticket ? (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <p className="text-5xl mb-3">🎧</p>
              <p className="font-medium">اختر تذكرة للرد عليها</p>
            </div>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <p className="font-bold text-gray-900">{ticket.subject}</p>
                <p className="text-xs text-gray-400">👤 {ticket.username} · {ticket.messages.length} رسالة</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                  ticket.status === "open"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-gray-100 text-gray-500"
                }`}>
                  {ticket.status === "open" ? "🟢 مفتوح" : "🔒 مغلق"}
                </span>
                {ticket.status === "open" && (
                  <button
                    onClick={() => handleClose(ticket._id)}
                    className="px-3 py-1 bg-red-50 text-red-500 hover:bg-red-100 rounded-lg text-xs font-bold transition-colors"
                  >
                    إغلاق
                  </button>
                )}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {ticket.messages.map((msg, i) => (
                <div key={i} className={`flex gap-2 ${msg.isAdmin ? "justify-start" : "justify-end"}`}>
                  {msg.isAdmin && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 flex items-center justify-center text-sm flex-shrink-0 self-end">
                      🤖
                    </div>
                  )}
                  <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                    msg.isAdmin
                      ? "bg-gray-100 text-gray-800 rounded-tl-sm"
                      : "bg-indigo-600 text-white rounded-tr-sm"
                  }`}>
                    {msg.isAdmin && (
                      <p className="text-xs font-bold text-violet-600 mb-1">{msg.senderName}</p>
                    )}
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    <p className={`text-xs mt-1 ${msg.isAdmin ? "text-gray-400" : "text-indigo-200"}`}>
                      {new Date(msg.timestamp).toLocaleTimeString("ar-KW", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  {!msg.isAdmin && (
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-sm flex-shrink-0 self-end font-bold text-indigo-600">
                      {ticket.username[0]?.toUpperCase()}
                    </div>
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Reply Box */}
            {ticket.status === "open" && (
              <div className="p-4 border-t border-gray-100">
                <div className="flex gap-2">
                  <input
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleReply()}
                    placeholder="اكتب ردك كمشرف..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none text-sm text-right"
                    dir="rtl"
                    disabled={loading}
                  />
                  <button
                    onClick={handleReply}
                    disabled={loading || !reply.trim()}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50"
                  >
                    إرسال
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
