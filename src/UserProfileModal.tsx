import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";

const PERMISSION_LABELS: Record<string, string> = {
  manage_products: "إدارة المنتجات",
  manage_orders: "إدارة الطلبات",
  manage_admins: "إدارة المشرفين",
  manage_api_keys: "إدارة مفاتيح API",
  super_admin: "مشرف عام",
};

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  pending: { label: "⏳ معلق", cls: "bg-yellow-100 text-yellow-700" },
  completed: { label: "✅ مكتمل", cls: "bg-green-100 text-green-700" },
  rejected: { label: "❌ مرفوض", cls: "bg-red-100 text-red-700" },
};

export default function UserProfileModal({
  userId,
  onClose,
}: {
  userId: Id<"users">;
  onClose: () => void;
}) {
  const profile = useQuery(api.admin.getUserProfile, { targetUserId: userId });

  if (profile === undefined) {
    return (
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-2xl">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50" onClick={onClose}>
        <div className="bg-white rounded-2xl p-8 text-center">
          <p className="text-gray-500">لا توجد بيانات</p>
        </div>
      </div>
    );
  }

  const isSuperAdmin = profile.permissions.includes("super_admin");

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
        {/* Header */}
        <div className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-t-3xl p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 left-4 w-8 h-8 bg-white/20 hover:bg-white/30 rounded-xl flex items-center justify-center transition-colors text-sm"
          >
            ✕
          </button>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-3xl font-black shadow-lg overflow-hidden flex-shrink-0">
              {profile.discordAvatar ? (
                <img src={profile.discordAvatar} alt={profile.username} className="w-full h-full object-cover" />
              ) : (
                <span>{profile.username[0]?.toUpperCase()}</span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-black">{profile.username}</h2>
                {isSuperAdmin && (
                  <span className="text-xs bg-amber-400 text-amber-900 px-2 py-0.5 rounded-full font-bold">👑 مشرف عام</span>
                )}
                {profile.isAdmin && !isSuperAdmin && (
                  <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-medium">🛡️ مشرف</span>
                )}
              </div>
              {profile.email && (
                <p className="text-indigo-200 text-sm mt-0.5">{profile.email}</p>
              )}
              <p className="text-indigo-300 text-xs mt-0.5">
                انضم: {new Date(profile._creationTime).toLocaleDateString("ar-KW")}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-indigo-50 rounded-2xl p-3 text-center border border-indigo-100">
              <p className="text-2xl font-black text-indigo-600">{profile.orders.length}</p>
              <p className="text-xs text-gray-500 mt-0.5">إجمالي الطلبات</p>
            </div>
            <div className="bg-green-50 rounded-2xl p-3 text-center border border-green-100">
              <p className="text-2xl font-black text-green-600">{profile.completedOrders}</p>
              <p className="text-xs text-gray-500 mt-0.5">طلبات مكتملة</p>
            </div>
            <div className="bg-purple-50 rounded-2xl p-3 text-center border border-purple-100">
              <p className="text-2xl font-black text-purple-600">{profile.totalSpent}</p>
              <p className="text-xs text-gray-500 mt-0.5">ر.س أنفق</p>
            </div>
          </div>

          {/* Linked Accounts */}
          {(profile.discordId || profile.fivemName) && (
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
              <p className="text-sm font-bold text-gray-700 mb-3">🔗 الحسابات المرتبطة</p>
              <div className="space-y-2">
                {profile.discordId && (
                  <div className="flex items-center gap-3 bg-white rounded-xl p-3 border border-gray-100">
                    <div className="w-8 h-8 rounded-lg bg-[#5865F2] flex items-center justify-center flex-shrink-0">
                      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white">
                        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057c.002.022.015.043.03.056a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-800">{profile.discordUsername || "Discord"}</p>
                      <p className="text-xs text-gray-400">ID: {profile.discordId}</p>
                    </div>
                  </div>
                )}
                {profile.fivemName && (
                  <div className="flex items-center gap-3 bg-white rounded-xl p-3 border border-gray-100">
                    <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center text-white font-black flex-shrink-0">5</div>
                    <p className="text-sm font-bold text-gray-800">{profile.fivemName}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Permissions */}
          {profile.isAdmin && (
            <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100">
              <p className="text-sm font-bold text-amber-800 mb-2">🛡️ الصلاحيات</p>
              <div className="flex flex-wrap gap-1.5">
                {profile.permissions.map((p: string) => (
                  <span key={p} className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                    p === "super_admin"
                      ? "bg-amber-400 text-amber-900"
                      : "bg-amber-100 text-amber-700"
                  }`}>
                    {p === "super_admin" ? "👑 " : ""}{PERMISSION_LABELS[p] ?? p}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Orders */}
          <div>
            <p className="text-sm font-bold text-gray-700 mb-3">📦 سجل الطلبات ({profile.orders.length})</p>
            {profile.orders.length === 0 ? (
              <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-2xl border border-gray-100">
                <p className="text-3xl mb-2">📭</p>
                <p className="text-sm">لا توجد طلبات</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {profile.orders.map((o: any) => {
                  const s = STATUS_MAP[o.status] ?? { label: o.status, cls: "bg-gray-100 text-gray-600" };
                  return (
                    <div key={o._id} className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3 border border-gray-100">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">{o.productTitle}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {new Date(o._creationTime).toLocaleDateString("ar-KW")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 mr-2">
                        <span className="text-sm font-bold text-indigo-600">
                          {o.amount === 0 ? "🆓" : `${o.amount} ر.س`}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${s.cls}`}>
                          {s.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
