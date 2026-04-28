import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { useLang } from "./LanguageContext";

export default function MyOrders() {
  const { t, isRTL } = useLang();
  const orders = useQuery(api.orders.myOrders);

  const completed = orders?.filter((o) => o.status === "completed").length ?? 0;
  const pending = orders?.filter((o) => o.status === "pending").length ?? 0;

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <div className="max-w-4xl mx-auto px-4 py-10" dir={isRTL ? "rtl" : "ltr"}>
        <div className="mb-8">
          <h2 className="text-3xl font-black text-white mb-1 tracking-tight">📦 {t("مشترياتي", "My Orders")}</h2>
          <p className="text-white/30 text-sm">{t("جميع طلباتك ومشترياتك الرقمية", "All your digital orders and purchases")}</p>
        </div>

        {orders && orders.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mb-8">
            {[
              { label: t("إجمالي الطلبات", "Total Orders"), value: orders.length, color: "text-white", bg: "bg-white/5 border-white/10" },
              { label: t("مكتملة ✅", "Completed ✅"), value: completed, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
              { label: t("قيد المراجعة ⏳", "Under Review ⏳"), value: pending, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
            ].map((s) => (
              <div key={s.label} className={`${s.bg} rounded-2xl border p-4 text-center`}>
                <p className={`text-3xl font-black ${s.color}`}>{s.value}</p>
                <p className="text-xs text-white/30 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        {orders === undefined ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white/5 rounded-2xl border border-white/5 p-5 animate-pulse flex gap-4">
                <div className="w-16 h-16 bg-white/5 rounded-xl flex-shrink-0"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-white/5 rounded w-1/2"></div>
                  <div className="h-3 bg-white/5 rounded w-1/3"></div>
                </div>
              </div>
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-24 bg-white/3 rounded-2xl border border-white/5">
            <p className="text-6xl mb-4">🛒</p>
            <p className="text-xl font-bold text-white/40 mb-2">{t("لا توجد مشتريات بعد", "No orders yet")}</p>
            <p className="text-white/20 text-sm">{t("تصفّح المتجر واشترِ أول منتج رقمي!", "Browse the store and buy your first digital product!")}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <OrderCard key={order._id} order={order} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function OrderCard({ order }: { order: any }) {
  const { t, isRTL } = useLang();
  const downloadUrl = useQuery(api.orders.getDownloadUrl, { productId: order.productId });

  const statusConfig: Record<string, { label: string; cls: string; icon: string; bg: string }> = {
    pending: { label: t("قيد المراجعة", "Under Review"), cls: "text-amber-400", icon: "⏳", bg: "bg-amber-500/10 border-amber-500/20" },
    completed: { label: t("مكتمل", "Completed"), cls: "text-emerald-400", icon: "✅", bg: "bg-emerald-500/10 border-emerald-500/20" },
    rejected: { label: t("مرفوض", "Rejected"), cls: "text-red-400", icon: "❌", bg: "bg-red-500/10 border-red-500/20" },
  };
  const s = statusConfig[order.status] ?? { label: order.status, cls: "text-white/40", icon: "❓", bg: "bg-white/5 border-white/10" };

  return (
    <div className={`rounded-2xl border p-5 transition-all ${s.bg}`}>
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
          {order.product?.previewImageUrl ? (
            <img src={order.product.previewImageUrl} alt={order.product.title} className="w-full h-full object-cover rounded-xl" />
          ) : (
            <span className="text-2xl">📁</span>
          )}
        </div>

        <div className="flex-1 min-w-0" dir={isRTL ? "rtl" : "ltr"}>
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <h3 className="font-bold text-white truncate text-base">{order.product?.title || t("منتج محذوف", "Deleted Product")}</h3>
              <p className="text-sm text-white/30">{order.product?.category}</p>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full bg-black/20 ${s.cls}`}>
              {s.icon} {s.label}
            </span>
          </div>

          <div className="flex items-center justify-between mt-3 flex-wrap gap-2">
            <span className="text-violet-400 font-bold text-base">
              {order.amount === 0 ? `🆓 ${t("مجاني", "Free")}` : `$${order.amount}`}
            </span>

            {order.status === "completed" && downloadUrl ? (
              <a href={downloadUrl} download target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl text-sm font-semibold transition-colors shadow-lg shadow-emerald-500/20">
                ⬇️ {t("تحميل الملف", "Download File")}
              </a>
            ) : order.status === "completed" && !downloadUrl ? (
              <span className="px-4 py-2 bg-white/5 text-white/30 rounded-xl text-sm">{t("لا يوجد ملف", "No file")}</span>
            ) : order.status === "pending" ? (
              <div className={isRTL ? "text-right" : "text-left"}>
                <p className="text-xs text-amber-400/70 font-medium">{t("سيتم مراجعة طلبك قريباً", "Your order will be reviewed soon")}</p>
                {order.paymentProofId && <p className="text-xs text-emerald-400 mt-0.5">✅ {t("تم رفع الإيصال", "Receipt uploaded")}</p>}
              </div>
            ) : order.status === "rejected" ? (
              <p className="text-xs text-red-400/70 font-medium">{t("يمكنك إعادة المحاولة من المتجر", "You can retry from the store")}</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
