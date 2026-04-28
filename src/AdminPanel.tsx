import { useState, useRef } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { toast } from "sonner";
import UserProfileModal from "./UserProfileModal";
import UsersManagement from "./UsersManagement";
import SiteSettingsPanel from "./SiteSettingsPanel";
import AdminSupportPanel from "./AdminSupportPanel";

const CATEGORIES = ["مابات", "سيارات", "سكربتات", "ايتمات", "أخرى"]; // fallback only

const PERMISSION_LABELS: Record<string, string> = {
  manage_products: "إدارة المنتجات",
  manage_orders: "إدارة الطلبات",
  manage_admins: "إدارة المشرفين",
  manage_api_keys: "إدارة مفاتيح API",
  super_admin: "مشرف عام",
  server_owner: "مالك السيرفر",
};

const ALL_PERMISSIONS = [
  "manage_products",
  "manage_orders",
  "manage_admins",
  "manage_api_keys",
  "super_admin",
  "server_owner",
];

export default function AdminPanel() {
  const [tab, setTab] = useState<"dashboard" | "products" | "orders" | "add" | "users" | "api" | "payments" | "support" | "site">("dashboard");
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const myPermissions = useQuery(api.admin.getMyPermissions) ?? [];
  const pendingCount = useQuery(api.orders.pendingOrdersCount) ?? 0;
  const openTicketsCount = useQuery(api.support.openTicketsCount) ?? 0;
  const stats = useQuery(api.stats.getDashboardStats);

  const isSuperAdmin = myPermissions.includes("super_admin");
  const isServerOwner = myPermissions.includes("server_owner");
  const canManageProducts = isServerOwner || isSuperAdmin || myPermissions.includes("manage_products");
  const canManageOrders = isServerOwner || isSuperAdmin || myPermissions.includes("manage_orders");
  const canManageAdmins = isServerOwner || isSuperAdmin || myPermissions.includes("manage_admins");
  const canManageApiKeys = isServerOwner || isSuperAdmin || myPermissions.includes("manage_api_keys");
  const canManageSite = isServerOwner;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8" dir="rtl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-3xl font-black text-gray-900">⚙️ لوحة الإدارة</h2>
            <p className="text-gray-500 text-sm mt-1">إدارة المتجر والطلبات والمستخدمين</p>
          </div>
          <div className="flex items-center gap-3">
            {isServerOwner && (
              <span className="flex items-center gap-1.5 px-3 py-1.5 bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-black">
                🦅 Server Owner
              </span>
            )}
            {pendingCount > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-2 flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse"></span>
                <span className="text-red-700 font-semibold text-sm">{pendingCount} طلب يحتاج مراجعة</span>
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 bg-white p-2 rounded-2xl border border-gray-100 shadow-sm">
          <TabBtn active={tab === "dashboard"} onClick={() => setTab("dashboard")}>
            📊 الإحصائيات
          </TabBtn>
          {canManageProducts && (
            <>
              <TabBtn active={tab === "products"} onClick={() => { setTab("products"); setEditingProduct(null); }}>
                📋 المنتجات
              </TabBtn>
              <TabBtn active={tab === "add"} onClick={() => { setTab("add"); setEditingProduct(null); }}>
                ➕ إضافة منتج
              </TabBtn>
            </>
          )}
          {canManageOrders && (
            <>
              <TabBtn active={tab === "orders"} onClick={() => setTab("orders")}>
                📦 الطلبات
                {pendingCount > 0 && (
                  <span className="mr-1.5 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 font-bold">
                    {pendingCount}
                  </span>
                )}
              </TabBtn>
              <TabBtn active={tab === "payments"} onClick={() => setTab("payments")}>
                💳 طرق الدفع
              </TabBtn>
            </>
          )}
          {canManageAdmins && (
            <TabBtn active={tab === "users"} onClick={() => setTab("users")}>
              👥 المستخدمون
            </TabBtn>
          )}
          {canManageApiKeys && (
            <TabBtn active={tab === "api"} onClick={() => setTab("api")}>
              🔑 مفاتيح API
            </TabBtn>
          )}
          <TabBtn active={tab === "support"} onClick={() => setTab("support")}>
            🎧 الدعم الفني
            {openTicketsCount > 0 && (
              <span className="mr-1.5 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 font-bold">
                {openTicketsCount}
              </span>
            )}
          </TabBtn>
          {canManageSite && (
            <TabBtn active={tab === "site"} onClick={() => setTab("site")} special>
              🦅 إعدادات السيرفر
            </TabBtn>
          )}
        </div>

        {tab === "dashboard" && <DashboardStats stats={stats} isSuperAdmin={isSuperAdmin || isServerOwner} />}
        {tab === "products" && canManageProducts && (
          <ProductsList onEdit={(p) => { setEditingProduct(p); setTab("add"); }} />
        )}
        {tab === "orders" && canManageOrders && <OrdersList />}
        {tab === "payments" && canManageOrders && <PaymentMethodsManager />}
        {tab === "add" && canManageProducts && (
          <ProductForm
            existing={editingProduct}
            onDone={() => { setTab("products"); setEditingProduct(null); }}
          />
        )}
        {tab === "users" && canManageAdmins && <UsersManagement isSuperAdmin={isSuperAdmin || isServerOwner} />}
        {tab === "api" && canManageApiKeys && <ApiKeysManager />}
        {tab === "support" && <AdminSupportPanel />}
        {tab === "site" && canManageSite && <SiteSettingsPanel />}
      </div>
    </div>
  );
}

function DashboardStats({ stats, isSuperAdmin }: { stats: any; isSuperAdmin: boolean }) {
  const resetOrders = useMutation(api.orders.resetAllOrders);
  const [confirming, setConfirming] = useState(false);

  async function handleReset() {
    try {
      const count = await resetOrders({});
      toast.success(`تم تصفير ${count} طلب وإعادة عداد التحميلات`);
      setConfirming(false);
    } catch (e: any) {
      toast.error(e.message ?? "حدث خطأ");
      setConfirming(false);
    }
  }

  if (!stats) return <Spinner />;

  const cards = [
    { label: "إجمالي المنتجات", value: stats.totalProducts, sub: `${stats.publishedProducts} منشور`, icon: "📦", bg: "bg-blue-50", text: "text-blue-700" },
    { label: "إجمالي الطلبات", value: stats.totalOrders, sub: `${stats.completedOrders} مكتمل`, icon: "🛒", bg: "bg-green-50", text: "text-green-700" },
    { label: "طلبات معلقة", value: stats.pendingOrders, sub: "تحتاج مراجعة", icon: "⏳", bg: "bg-yellow-50", text: "text-yellow-700" },
    { label: "إجمالي الإيرادات", value: `${stats.totalRevenue} ر.س`, sub: "من الطلبات المكتملة", icon: "💰", bg: "bg-purple-50", text: "text-purple-700" },
    { label: "المستخدمون", value: stats.totalUsers, sub: "مستخدم مسجل", icon: "👥", bg: "bg-indigo-50", text: "text-indigo-700" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {cards.map((card) => (
          <div key={card.label} className={`${card.bg} rounded-2xl p-5 border border-white shadow-sm`}>
            <div className="text-3xl mb-2">{card.icon}</div>
            <p className={`text-2xl font-black ${card.text}`}>{card.value}</p>
            <p className="text-xs text-gray-500 mt-1 font-medium">{card.label}</p>
            <p className="text-xs text-gray-400 mt-0.5">{card.sub}</p>
          </div>
        ))}
      </div>

      {isSuperAdmin && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-bold text-red-700">🗑️ تصفير الطلبات والأرباح</p>
            <p className="text-red-500 text-xs mt-1">
              سيتم حذف جميع الطلبات وإعادة عداد التحميلات إلى صفر. لا يمكن التراجع عن هذا الإجراء.
            </p>
          </div>
          {!confirming ? (
            <button
              onClick={() => setConfirming(true)}
              className="shrink-0 px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-xl transition-all"
            >
              تصفير
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-red-700 text-sm font-semibold">هل أنت متأكد؟</span>
              <button
                onClick={handleReset}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-xl transition-all"
              >
                نعم، تصفير
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm font-bold rounded-xl transition-all"
              >
                إلغاء
              </button>
            </div>
          )}
        </div>
      )}

      <div className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl p-6 text-white">
        <h3 className="font-bold text-lg mb-3">💡 نصائح سريعة</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div className="bg-white/15 rounded-xl p-3">
            <p className="font-semibold mb-1">📸 صور المنتجات</p>
            <p className="text-indigo-200 text-xs">أضف صور معاينة جذابة لزيادة المبيعات</p>
          </div>
          <div className="bg-white/15 rounded-xl p-3">
            <p className="font-semibold mb-1">🏷️ الوسوم</p>
            <p className="text-indigo-200 text-xs">استخدم وسوم دقيقة لتسهيل البحث</p>
          </div>
          <div className="bg-white/15 rounded-xl p-3">
            <p className="font-semibold mb-1">⚡ الاستجابة</p>
            <p className="text-indigo-200 text-xs">راجع الطلبات المعلقة بسرعة لرضا العملاء</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function TabBtn({ children, active, onClick, special }: { children: React.ReactNode; active: boolean; onClick: () => void; special?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
        active
          ? special
            ? "bg-red-600 text-white shadow-md shadow-red-200"
            : "bg-indigo-600 text-white shadow-md shadow-indigo-200"
          : special
          ? "text-red-600 hover:bg-red-50 border border-red-200"
          : "text-gray-600 hover:bg-gray-50"
      }`}
    >
      {children}
    </button>
  );
}

function ProductsList({ onEdit }: { onEdit: (p: any) => void }) {
  const products = useQuery(api.products.listAll);
  const remove = useMutation(api.products.remove);

  async function handleDelete(id: Id<"products">) {
    if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return;
    try {
      await remove({ productId: id });
      toast.success("تم حذف المنتج");
    } catch {
      toast.error("حدث خطأ");
    }
  }

  if (!products) return <Spinner />;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
        <h3 className="font-bold text-gray-900">قائمة المنتجات</h3>
        <span className="text-sm text-gray-400">{products.length} منتج</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">المنتج</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">الفئة</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">السعر</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">التحميلات</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">الحالة</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {p.previewImageUrl ? (
                        <img src={p.previewImageUrl} alt={p.title} className="w-full h-full object-cover rounded-lg" />
                      ) : (
                        <span className="text-lg">📁</span>
                      )}
                    </div>
                    <span className="font-medium text-gray-900">{p.title}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-500">{p.category}</td>
                <td className="px-4 py-3">
                  <span className={`font-bold ${p.price === 0 ? "text-green-600" : "text-indigo-600"}`}>
                    {p.price === 0 ? "مجاني" : `${p.price} ر.س`}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500">⬇️ {p.downloadCount}</td>
                <td className="px-4 py-3">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${p.isPublished ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                    {p.isPublished ? "✅ منشور" : "📝 مسودة"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => onEdit(p)} className="px-3 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg text-xs font-semibold transition-colors">تعديل</button>
                    <button onClick={() => handleDelete(p._id)} className="px-3 py-1 bg-red-50 text-red-500 hover:bg-red-100 rounded-lg text-xs font-semibold transition-colors">حذف</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-3">📭</p>
            <p>لا توجد منتجات بعد</p>
          </div>
        )}
      </div>
    </div>
  );
}

function OrdersList() {
  const orders = useQuery(api.orders.allOrders);
  const reviewOrder = useMutation(api.orders.reviewOrder);
  const [filter, setFilter] = useState<"all" | "pending" | "completed" | "rejected">("all");

  const METHOD_LABELS: Record<string, string> = {
    iban: "🏦 إيبان",
    knet: "💳 كي نت",
    applepay: "🍎 Apple Pay",
    paypal: "🅿️ PayPal",
  };

  async function handleReview(orderId: Id<"orders">, status: "completed" | "rejected") {
    try {
      await reviewOrder({ orderId, status });
      toast.success(status === "completed" ? "تم قبول الطلب ✅" : "تم رفض الطلب");
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    }
  }

  if (!orders) return <Spinner />;

  const filtered = filter === "all" ? orders : orders.filter((o: any) => o.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {(["all", "pending", "completed", "rejected"] as const).map((f) => {
          const count = f === "all" ? orders.length : orders.filter((o: any) => o.status === f).length;
          const labels = { all: "الكل", pending: "⏳ معلقة", completed: "✅ مكتملة", rejected: "❌ مرفوضة" };
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                filter === f ? "bg-indigo-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-indigo-300"
              }`}
            >
              {labels[f]} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-gray-400 bg-white rounded-2xl border border-gray-100">
          <p className="text-4xl mb-3">📭</p>
          <p>لا توجد طلبات</p>
        </div>
      )}
      {filtered.map((o: any) => (
        <div key={o._id} className={`rounded-2xl border shadow-sm p-5 transition-all ${
          o.status === "pending" && o.proofUrl
            ? "bg-amber-50 border-amber-300"
            : o.status === "completed"
            ? "bg-green-50/50 border-green-100"
            : o.status === "rejected"
            ? "bg-red-50/50 border-red-100"
            : "bg-white border-gray-100"
        }`}>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-white border border-gray-100 flex items-center justify-center flex-shrink-0 shadow-sm overflow-hidden">
                {o.product?.previewImageUrl ? (
                  <img src={o.product.previewImageUrl} alt="" className="w-full h-full object-cover rounded-xl" />
                ) : (
                  <span className="text-xl">📁</span>
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <p className="font-bold text-gray-900">{o.product?.title || "منتج محذوف"}</p>
                  {o.status === "pending" && o.proofUrl && (
                    <span className="text-xs bg-amber-500 text-white px-2 py-0.5 rounded-full font-bold animate-pulse">
                      🔔 إيصال جديد
                    </span>
                  )}
                  {o.status === "pending" && !o.proofUrl && (
                    <span className="text-xs bg-gray-200 text-gray-500 px-2 py-0.5 rounded-full">
                      ⏳ بانتظار الإيصال
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500">
                  👤 <span className="font-medium">{o.profile?.username || o.user?.email || "—"}</span>
                </p>
                <OrderAccountBadges profile={o.profile} />
                <p className="text-sm font-bold text-indigo-600 mt-1">
                  {o.amount === 0 ? "🆓 مجاني" : `${o.amount} ر.س`}
                </p>
                {o.paymentMethod && (
                  <span className="inline-block mt-1 text-xs bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                    {METHOD_LABELS[o.paymentMethod] ?? o.paymentMethod}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <StatusBadge status={o.status} />
              {o.proofUrl && (
                <a
                  href={o.proofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-3 py-1.5 rounded-lg font-medium transition-colors"
                >
                  📎 عرض الإيصال
                </a>
              )}
              {o.status === "pending" && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleReview(o._id, "completed")}
                    className="px-4 py-1.5 bg-green-500 hover:bg-green-600 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
                  >
                    ✅ قبول
                  </button>
                  <button
                    onClick={() => handleReview(o._id, "rejected")}
                    className="px-4 py-1.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
                  >
                    ❌ رفض
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function PaymentMethodsManager() {
  const methods = useQuery(api.paymentSettings.getPaymentMethods) ?? [];
  const upsert = useMutation(api.paymentSettings.upsertPaymentMethod);
  const initDefaults = useMutation(api.paymentSettings.initDefaults);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ label: "", details: "", isEnabled: false });

  const METHOD_ICONS: Record<string, string> = {
    iban: "🏦", knet: "💳", applepay: "🍎", paypal: "🅿️",
  };
  const METHOD_HINTS: Record<string, string> = {
    iban: "رقم الإيبان (يُعرض تلقائياً مع السويفت)",
    knet: "رابط صفحة الدفع (مثال: https://knet.com/pay/...)",
    applepay: "رابط صفحة الدفع",
    paypal: "رابط PayPal.me أو رابط الدفع (مثال: paypal.me/username)",
  };

  async function handleInit() {
    await initDefaults();
    toast.success("تم تهيئة طرق الدفع");
  }

  function startEdit(m: any) {
    setEditing(m.method);
    setForm({ label: m.label, details: m.details, isEnabled: m.isEnabled });
  }

  async function handleSave(method: string) {
    try {
      await upsert({ method, label: form.label, details: form.details, isEnabled: form.isEnabled });
      toast.success("تم الحفظ ✅");
      setEditing(null);
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    }
  }

  return (
    <div className="space-y-4">
      {methods.length === 0 && (
        <div className="text-center py-10 bg-white rounded-2xl border border-gray-100">
          <p className="text-gray-400 mb-4 text-4xl">💳</p>
          <p className="text-gray-500 mb-4 font-medium">لم يتم تهيئة طرق الدفع بعد</p>
          <button onClick={handleInit} className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-semibold text-sm hover:bg-indigo-700 transition-colors">
            تهيئة طرق الدفع
          </button>
        </div>
      )}
      {methods.map((m: any) => (
        <div key={m.method} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center text-2xl border border-gray-100">
                {METHOD_ICONS[m.method] ?? "💰"}
              </div>
              <div>
                <p className="font-bold text-gray-900">{m.label}</p>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${m.isEnabled ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                  {m.isEnabled ? "✅ مفعّل" : "⏸️ معطّل"}
                </span>
              </div>
            </div>
            <button
              onClick={() => editing === m.method ? setEditing(null) : startEdit(m)}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-semibold transition-colors"
            >
              {editing === m.method ? "إلغاء" : "تعديل"}
            </button>
          </div>

          {editing === m.method && (
            <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">الاسم المعروض</label>
                <input
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none text-right text-sm"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  {m.method === "iban" ? "رقم الإيبان" : "رابط الدفع"}
                </label>
                <input
                  value={form.details}
                  onChange={(e) => setForm({ ...form, details: e.target.value })}
                  placeholder={METHOD_HINTS[m.method] ?? ""}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none text-sm"
                  dir="ltr"
                />
                <p className="text-xs text-gray-400 mt-1">{METHOD_HINTS[m.method]}</p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id={`enabled-${m.method}`}
                  checked={form.isEnabled}
                  onChange={(e) => setForm({ ...form, isEnabled: e.target.checked })}
                  className="w-4 h-4 accent-indigo-600"
                />
                <label htmlFor={`enabled-${m.method}`} className="text-sm font-semibold text-gray-700">
                  تفعيل هذه الطريقة
                </label>
              </div>
              <button
                onClick={() => handleSave(m.method)}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition-colors"
              >
                حفظ التغييرات
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function OrderAccountBadges({ profile }: { profile: any }) {
  if (!profile) return <span className="text-xs text-gray-300 italic">لا توجد حسابات</span>;
  const hasDiscord = !!profile.discordUsername;
  const hasFivem = !!profile.fivemName;
  if (!hasDiscord && !hasFivem) return <span className="text-xs text-gray-300 italic">لا توجد حسابات مرتبطة</span>;
  return (
    <div className="flex flex-wrap gap-1.5 mt-1">
      {hasDiscord && (
        <span className="inline-flex items-center gap-1 text-xs bg-indigo-50 text-indigo-600 border border-indigo-200 px-2 py-0.5 rounded-full font-medium">
          🎮 {profile.discordUsername}
        </span>
      )}
      {hasFivem && (
        <span className="inline-flex items-center gap-1 text-xs bg-orange-50 text-orange-600 border border-orange-200 px-2 py-0.5 rounded-full font-medium">
          🟠 {profile.fivemName}
        </span>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    pending: { label: "⏳ قيد المراجعة", cls: "bg-yellow-100 text-yellow-700 border-yellow-200" },
    completed: { label: "✅ مكتمل", cls: "bg-green-100 text-green-700 border-green-200" },
    rejected: { label: "❌ مرفوض", cls: "bg-red-100 text-red-700 border-red-200" },
  };
  const s = map[status] ?? { label: status, cls: "bg-gray-100 text-gray-600 border-gray-200" };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${s.cls}`}>
      {s.label}
    </span>
  );
}

function ApiKeysManager() {
  const keys = useQuery(api.apiKeys.listApiKeys) ?? [];
  const createKey = useMutation(api.apiKeys.createApiKey);
  const revokeKey = useMutation(api.apiKeys.revokeApiKey);
  const deleteKey = useMutation(api.apiKeys.deleteApiKey);
  const [name, setName] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!name.trim()) return;
    setLoading(true);
    try {
      const key = await createKey({ name: name.trim() });
      setNewKey(key);
      setName("");
      toast.success("تم إنشاء المفتاح ✅");
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-bold text-gray-900 mb-4">🔑 إنشاء مفتاح API جديد</h3>
        <div className="flex gap-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اسم المفتاح (مثال: تطبيق الجوال)"
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none text-right"
            dir="rtl"
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          />
          <button
            onClick={handleCreate}
            disabled={loading || !name.trim()}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50"
          >
            إنشاء
          </button>
        </div>

        {newKey && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-xl">
            <p className="text-sm font-bold text-green-800 mb-2">✅ تم إنشاء المفتاح — احفظه الآن، لن يظهر مرة أخرى!</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs bg-white border border-green-200 rounded-lg px-3 py-2 font-mono break-all text-green-700">
                {newKey}
              </code>
              <button
                onClick={() => { navigator.clipboard.writeText(newKey); toast.success("تم النسخ!"); }}
                className="px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-xs font-bold"
              >
                📋 نسخ
              </button>
            </div>
            <button onClick={() => setNewKey(null)} className="mt-2 text-xs text-green-600 hover:underline">
              إغلاق
            </button>
          </div>
        )}
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100 rounded-2xl p-5">
        <h3 className="font-bold text-indigo-900 mb-3">📖 توثيق API</h3>
        <p className="text-sm text-indigo-700 mb-3">استخدم مفتاح API للوصول إلى بيانات المتجر برمجياً:</p>
        <div className="space-y-2 text-xs font-mono">
          <div className="bg-white rounded-xl p-3 border border-indigo-100">
            <p className="text-gray-400 mb-1">// التحقق من مفتاح API</p>
            <p className="text-gray-800">GET /api/validate?key=YOUR_API_KEY</p>
          </div>
          <div className="bg-white rounded-xl p-3 border border-indigo-100">
            <p className="text-gray-400 mb-1">// قائمة المنتجات</p>
            <p className="text-gray-800">GET /api/products?key=YOUR_API_KEY</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50">
          <h3 className="font-bold text-gray-900">المفاتيح الموجودة</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">الاسم</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">الحالة</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">الاستخدامات</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {keys.map((k: any) => (
              <tr key={k._id} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{k.name}</td>
                <td className="px-4 py-3">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${k.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                    {k.isActive ? "✅ نشط" : "⏸️ معطّل"}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500">{k.usageCount}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {k.isActive && (
                      <button
                        onClick={async () => { await revokeKey({ keyId: k._id }); toast.success("تم تعطيل المفتاح"); }}
                        className="px-3 py-1 bg-yellow-50 text-yellow-600 hover:bg-yellow-100 rounded-lg text-xs font-semibold"
                      >
                        تعطيل
                      </button>
                    )}
                    <button
                      onClick={async () => { if (confirm("حذف المفتاح؟")) { await deleteKey({ keyId: k._id }); toast.success("تم الحذف"); } }}
                      className="px-3 py-1 bg-red-50 text-red-500 hover:bg-red-100 rounded-lg text-xs font-semibold"
                    >
                      حذف
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {keys.length === 0 && (
          <div className="text-center py-10 text-gray-400">لا توجد مفاتيح API بعد</div>
        )}
      </div>
    </div>
  );
}

function ProductForm({ existing, onDone }: { existing?: any; onDone: () => void }) {
  const create = useMutation(api.products.create);
  const update = useMutation(api.products.update);
  const generateUploadUrl = useMutation(api.products.generateUploadUrl);
  const dbCategories = useQuery(api.siteSettings.getCategories) ?? CATEGORIES;

  const [title, setTitle] = useState(existing?.title || "");
  const [description, setDescription] = useState(existing?.description || "");
  const [price, setPrice] = useState(existing?.price?.toString() || "0");
  const [category, setCategory] = useState(existing?.category || "");
  const [tags, setTags] = useState(existing?.tags?.join(", ") || "");
  const [isPublished, setIsPublished] = useState(existing?.isPublished ?? true);
  const [uploading, setUploading] = useState(false);
  const [fileId, setFileId] = useState<Id<"_storage"> | undefined>(existing?.fileId);
  const [previewImageId, setPreviewImageId] = useState<Id<"_storage"> | undefined>(existing?.previewImageId);

  const effectiveCategory = category || dbCategories[0] || "";

  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);

  async function uploadFile(file: File, type: "file" | "image") {
    setUploading(true);
    try {
      const url = await generateUploadUrl();
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      const { storageId } = await res.json();
      if (type === "file") setFileId(storageId);
      else setPreviewImageId(storageId);
      toast.success(type === "file" ? "تم رفع الملف ✅" : "تم رفع الصورة ✅");
    } catch {
      toast.error("فشل رفع الملف");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const tagsArr = tags.split(",").map((t: string) => t.trim()).filter(Boolean);
    try {
      if (existing) {
        await update({
          productId: existing._id,
          title, description,
          price: parseFloat(price) || 0,
          category: effectiveCategory, tags: tagsArr,
          fileId, previewImageId, isPublished,
        });
        toast.success("تم تحديث المنتج ✅");
      } else {
        await create({
          title, description,
          price: parseFloat(price) || 0,
          category: effectiveCategory, tags: tagsArr,
          fileId, previewImageId, isPublished,
        });
        toast.success("تم إضافة المنتج ✅");
      }
      onDone();
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    }
  }

  const inputCls = "w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none text-right text-sm";

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-2xl" dir="rtl">
      <h3 className="text-xl font-black text-gray-900 mb-6">
        {existing ? "✏️ تعديل المنتج" : "➕ إضافة منتج جديد"}
      </h3>

      <div className="grid gap-5">
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1.5">اسم المنتج *</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required className={inputCls} placeholder="مثال: قالب CV احترافي" />
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1.5">الوصف *</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={3} className={inputCls} placeholder="وصف تفصيلي للمنتج..." />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">السعر (ر.س)</label>
            <input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={inputCls} placeholder="0 = مجاني" />
            {parseFloat(price) === 0 && <p className="text-xs text-green-600 mt-1 font-medium">🆓 سيكون مجانياً</p>}
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">الفئة</label>
            <select value={effectiveCategory} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              {dbCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1.5">الوسوم (مفصولة بفاصلة)</label>
          <input value={tags} onChange={(e) => setTags(e.target.value)} className={inputCls} placeholder="مثال: تصميم, CV, احترافي" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
            <label className="block text-sm font-bold text-gray-700 mb-2">📎 الملف الرقمي</label>
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
              className="w-full px-4 py-2 bg-white border border-gray-200 hover:border-indigo-300 text-gray-700 rounded-xl text-sm font-medium transition-colors disabled:opacity-50">
              {fileId ? "✅ تغيير الملف" : "رفع الملف"}
            </button>
            <input ref={fileRef} type="file" className="hidden" onChange={(e) => e.target.files?.[0] && uploadFile(e.target.files[0], "file")} />
          </div>

          <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
            <label className="block text-sm font-bold text-gray-700 mb-2">🖼️ صورة المعاينة</label>
            <button type="button" onClick={() => imageRef.current?.click()} disabled={uploading}
              className="w-full px-4 py-2 bg-white border border-gray-200 hover:border-indigo-300 text-gray-700 rounded-xl text-sm font-medium transition-colors disabled:opacity-50">
              {previewImageId ? "✅ تغيير الصورة" : "رفع صورة"}
            </button>
            <input ref={imageRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadFile(e.target.files[0], "image")} />
          </div>
        </div>

        <div className="flex items-center gap-3 bg-indigo-50 rounded-xl p-3 border border-indigo-100">
          <input type="checkbox" id="published" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="w-4 h-4 accent-indigo-600" />
          <label htmlFor="published" className="text-sm font-bold text-indigo-700">نشر المنتج (سيظهر في المتجر)</label>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={uploading}
            className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50 shadow-md shadow-indigo-200">
            {uploading ? "⏳ جاري الرفع..." : existing ? "💾 حفظ التعديلات" : "✅ إضافة المنتج"}
          </button>
          <button type="button" onClick={onDone}
            className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold transition-colors">
            إلغاء
          </button>
        </div>
      </div>
    </form>
  );
}

function Spinner() {
  return (
    <div className="flex justify-center py-16">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
    </div>
  );
}
