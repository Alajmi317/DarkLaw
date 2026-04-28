// Central permissions registry — single source of truth
export const PERMISSIONS = {
  // ─── Server Owner ─────────────────────────────────────
  server_owner: {
    label: "مالك السيرفر",
    description: "تحكم كامل بكل شيء في الموقع",
    icon: "🦅",
    group: "super",
    color: "#dc2626",
  },

  // ─── Super ───────────────────────────────────────────
  super_admin: {
    label: "مشرف عام",
    description: "صلاحية كاملة على كل شيء",
    icon: "👑",
    group: "super",
    color: "#f59e0b",
  },

  // ─── Products ────────────────────────────────────────
  manage_products: {
    label: "إدارة المنتجات",
    description: "إضافة وتعديل وحذف المنتجات",
    icon: "📦",
    group: "products",
    color: "#6366f1",
  },
  publish_products: {
    label: "نشر المنتجات",
    description: "نشر وإخفاء المنتجات في المتجر",
    icon: "📢",
    group: "products",
    color: "#6366f1",
  },
  edit_prices: {
    label: "تعديل الأسعار",
    description: "تغيير أسعار المنتجات",
    icon: "💲",
    group: "products",
    color: "#6366f1",
  },
  upload_files: {
    label: "رفع الملفات",
    description: "رفع ملفات المنتجات والصور",
    icon: "📤",
    group: "products",
    color: "#6366f1",
  },

  // ─── Orders ──────────────────────────────────────────
  manage_orders: {
    label: "إدارة الطلبات",
    description: "عرض وقبول ورفض الطلبات",
    icon: "🛒",
    group: "orders",
    color: "#10b981",
  },
  approve_orders: {
    label: "قبول الطلبات",
    description: "قبول طلبات الشراء فقط",
    icon: "✅",
    group: "orders",
    color: "#10b981",
  },
  reject_orders: {
    label: "رفض الطلبات",
    description: "رفض طلبات الشراء فقط",
    icon: "❌",
    group: "orders",
    color: "#10b981",
  },
  view_payment_proofs: {
    label: "عرض إيصالات الدفع",
    description: "الاطلاع على إيصالات الدفع المرفوعة",
    icon: "🧾",
    group: "orders",
    color: "#10b981",
  },
  manage_payment_methods: {
    label: "إدارة طرق الدفع",
    description: "تفعيل وتعطيل وتعديل طرق الدفع",
    icon: "💳",
    group: "orders",
    color: "#10b981",
  },

  // ─── Users ───────────────────────────────────────────
  manage_admins: {
    label: "إدارة المشرفين",
    description: "إضافة وتعديل صلاحيات المشرفين",
    icon: "🛡️",
    group: "users",
    color: "#8b5cf6",
  },
  view_users: {
    label: "عرض المستخدمين",
    description: "الاطلاع على بيانات المستخدمين",
    icon: "👥",
    group: "users",
    color: "#8b5cf6",
  },
  ban_users: {
    label: "حظر المستخدمين",
    description: "حظر ورفع حظر المستخدمين",
    icon: "🚫",
    group: "users",
    color: "#8b5cf6",
  },
  assign_roles: {
    label: "تعيين الرتب",
    description: "تعيين وتغيير رتب المستخدمين",
    icon: "🎖️",
    group: "users",
    color: "#8b5cf6",
  },
  manage_roles: {
    label: "إدارة الرتب",
    description: "إنشاء وتعديل وحذف الرتب",
    icon: "🏷️",
    group: "users",
    color: "#8b5cf6",
  },

  // ─── Support ─────────────────────────────────────────
  manage_support: {
    label: "إدارة الدعم الفني",
    description: "الرد على تذاكر الدعم وإغلاقها",
    icon: "🎧",
    group: "support",
    color: "#ec4899",
  },
  view_all_tickets: {
    label: "عرض كل التذاكر",
    description: "الاطلاع على جميع تذاكر الدعم",
    icon: "📋",
    group: "support",
    color: "#ec4899",
  },

  // ─── System ──────────────────────────────────────────
  manage_api_keys: {
    label: "إدارة مفاتيح API",
    description: "إنشاء وإلغاء مفاتيح API",
    icon: "🔑",
    group: "system",
    color: "#f97316",
  },
  view_stats: {
    label: "عرض الإحصائيات",
    description: "الاطلاع على إحصائيات المتجر",
    icon: "📊",
    group: "system",
    color: "#f97316",
  },
  manage_settings: {
    label: "إدارة الإعدادات",
    description: "تعديل إعدادات المتجر العامة",
    icon: "⚙️",
    group: "system",
    color: "#f97316",
  },
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;

export const PERMISSION_GROUPS = {
  super: { label: "صلاحيات عليا", icon: "👑", color: "#f59e0b" },
  products: { label: "المنتجات", icon: "📦", color: "#6366f1" },
  orders: { label: "الطلبات والمدفوعات", icon: "🛒", color: "#10b981" },
  users: { label: "المستخدمون والرتب", icon: "👥", color: "#8b5cf6" },
  support: { label: "الدعم الفني", icon: "🎧", color: "#ec4899" },
  system: { label: "النظام والإعدادات", icon: "⚙️", color: "#f97316" },
} as const;

// Server ranks (fixed, not editable)
export const SERVER_RANKS = [
  { id: "server_owner", label: "Server Owner", labelAr: "مالك السيرفر", icon: "🦅", color: "#dc2626", gradient: "from-red-600 to-red-800" },
  { id: "owner", label: "Owner", labelAr: "أونر", icon: "👑", color: "#f59e0b", gradient: "from-amber-500 to-yellow-600" },
  { id: "co_owner", label: "Co-Owner", labelAr: "كو أونر", icon: "🌟", color: "#f97316", gradient: "from-orange-500 to-orange-700" },
  { id: "founder", label: "Founder", labelAr: "فاوندر", icon: "🏛️", color: "#8b5cf6", gradient: "from-violet-600 to-purple-700" },
  { id: "co_founder", label: "Co-Founder", labelAr: "كو فاوندر", icon: "💎", color: "#6366f1", gradient: "from-indigo-500 to-indigo-700" },
  { id: "ceo", label: "CEO", labelAr: "سي إي أو", icon: "🎯", color: "#10b981", gradient: "from-emerald-500 to-emerald-700" },
] as const;

export type ServerRankId = typeof SERVER_RANKS[number]["id"];

// Preset role templates
export const ROLE_PRESETS = [
  {
    name: "مشرف محتوى",
    icon: "📝",
    color: "#6366f1",
    permissions: ["manage_products", "publish_products", "edit_prices", "upload_files", "view_stats"],
  },
  {
    name: "مشرف مبيعات",
    icon: "💰",
    color: "#10b981",
    permissions: ["manage_orders", "approve_orders", "reject_orders", "view_payment_proofs", "manage_payment_methods", "view_stats"],
  },
  {
    name: "مشرف مجتمع",
    icon: "🤝",
    color: "#8b5cf6",
    permissions: ["view_users", "ban_users", "assign_roles", "manage_support", "view_all_tickets"],
  },
  {
    name: "مشرف دعم",
    icon: "🎧",
    color: "#ec4899",
    permissions: ["manage_support", "view_all_tickets", "view_users"],
  },
  {
    name: "مشرف تقني",
    icon: "⚙️",
    color: "#f97316",
    permissions: ["manage_api_keys", "view_stats", "manage_settings"],
  },
  {
    name: "مشرف عام مساعد",
    icon: "🛡️",
    color: "#f59e0b",
    permissions: [
      "manage_products", "publish_products", "edit_prices", "upload_files",
      "manage_orders", "approve_orders", "reject_orders", "view_payment_proofs",
      "view_users", "ban_users", "assign_roles",
      "manage_support", "view_all_tickets",
      "view_stats",
    ],
  },
];
