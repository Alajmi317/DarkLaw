import { useState, useRef } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { toast } from "sonner";
import { SERVER_RANKS, PERMISSIONS, PERMISSION_GROUPS } from "../convex/permissions";
import CategoriesManager from "./CategoriesManager";

type PermKey = keyof typeof PERMISSIONS;

export default function SiteSettingsPanel() {
  const settings = useQuery(api.siteSettings.getSettings) ?? {};
  const setSetting = useMutation(api.siteSettings.setSetting);
  const deleteUser = useMutation(api.siteSettings.deleteUser);
  const setUserServerRank = useMutation(api.siteSettings.setUserServerRank);
  const generateUploadUrl = useMutation(api.siteSettings.generateUploadUrl);
  const serverImageUrl = useQuery(api.siteSettings.getServerImageUrl);
  const users = useQuery(api.admin.listAllUsers) ?? [];
  const categories = useQuery(api.siteSettings.getCategories) ?? [];
  const setCategories = useMutation(api.siteSettings.setCategories);

  const [siteName, setSiteName] = useState("");
  const [siteEmoji, setSiteEmoji] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [deletingUser, setDeletingUser] = useState<any | null>(null);
  const [rankingUser, setRankingUser] = useState<any | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const currentName = settings["site_name"] ?? "نوفا ار بي | NOVA RP";
  const currentEmoji = settings["site_emoji"] ?? "⚖️";

  async function handleServerImageUpload(file: File) {
    setUploadingImage(true);
    try {
      const uploadUrl = await generateUploadUrl();
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      const { storageId } = await res.json();
      await setSetting({ key: "server_image_id", value: storageId });
      toast.success("تم رفع صورة السيرفر ✅");
    } catch (e: any) {
      toast.error(e.message || "فشل رفع الصورة");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSaveName() {
    const name = siteName.trim() || currentName;
    const emoji = siteEmoji.trim() || currentEmoji;
    setSavingName(true);
    try {
      await setSetting({ key: "site_name", value: name });
      await setSetting({ key: "site_emoji", value: emoji });
      toast.success("تم حفظ إعدادات الموقع ✅");
      setSiteName("");
      setSiteEmoji("");
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    } finally {
      setSavingName(false);
    }
  }

  async function handleDeleteUser(user: any) {
    try {
      await deleteUser({ targetUserId: user.userId as Id<"users"> });
      toast.success(`تم حذف المستخدم ${user.username} ✅`);
      setDeletingUser(null);
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    }
  }

  async function handleSetRank(userId: Id<"users">, rankId: string | undefined) {
    try {
      await setUserServerRank({ targetUserId: userId, serverRank: rankId });
      toast.success("تم تعيين الرتبة ✅");
      setRankingUser(null);
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    }
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* Delete confirmation modal */}
      {deletingUser && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="font-black text-gray-900 text-lg mb-2">🗑️ حذف المستخدم</h3>
            <p className="text-gray-600 text-sm mb-1">هل أنت متأكد من حذف:</p>
            <p className="font-bold text-red-600 text-base mb-1">{deletingUser.username}</p>
            <p className="text-xs text-gray-400 mb-4">سيتم حذف جميع بياناته وطلباته. لا يمكن التراجع.</p>
            <div className="flex gap-2">
              <button onClick={() => handleDeleteUser(deletingUser)} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm">نعم، احذف</button>
              <button onClick={() => setDeletingUser(null)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-bold text-sm">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* Rank assignment modal */}
      {rankingUser && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="font-black text-gray-900 text-lg mb-4">🎖️ تعيين رتبة السيرفر</h3>
            <p className="text-sm text-gray-500 mb-4">اختر رتبة لـ <span className="font-bold text-gray-800">{rankingUser.username}</span></p>
            <div className="space-y-2 mb-4">
              <button onClick={() => handleSetRank(rankingUser.userId, undefined)} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-gray-200 hover:border-gray-400 text-gray-500 font-semibold text-sm transition-all">
                <span className="text-lg">—</span><span>بدون رتبة</span>
              </button>
              {SERVER_RANKS.map((rank) => (
                <button key={rank.id} onClick={() => handleSetRank(rankingUser.userId, rank.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 font-bold text-sm transition-all ${rankingUser.serverRank === rank.id ? "border-current shadow-md" : "border-gray-100 hover:border-gray-300"}`}
                  style={rankingUser.serverRank === rank.id ? { borderColor: rank.color, backgroundColor: rank.color + "10", color: rank.color } : {}}>
                  <span className="text-xl">{rank.icon}</span>
                  <div className="text-right">
                    <p style={{ color: rank.color }}>{rank.label}</p>
                    <p className="text-xs text-gray-400 font-normal">{rank.labelAr}</p>
                  </div>
                  {rankingUser.serverRank === rank.id && <span className="mr-auto text-xs">✓ محدد</span>}
                </button>
              ))}
            </div>
            <button onClick={() => setRankingUser(null)} className="w-full py-2.5 bg-gray-100 text-gray-700 rounded-xl font-bold text-sm">إلغاء</button>
          </div>
        </div>
      )}

      {/* Site Name Settings */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-black text-gray-900 text-lg mb-1">🌐 إعدادات الموقع</h3>
        <p className="text-gray-400 text-xs mb-5">تغيير اسم الموقع وأيقونته</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">اسم الموقع</label>
            <input value={siteName} onChange={(e) => setSiteName(e.target.value)} placeholder={currentName}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-400 outline-none text-sm text-right" dir="rtl" />
            <p className="text-xs text-gray-400 mt-1">الحالي: <span className="font-semibold text-gray-600">{currentName}</span></p>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">أيقونة الموقع (إيموجي)</label>
            <input value={siteEmoji} onChange={(e) => setSiteEmoji(e.target.value)} placeholder={currentEmoji}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-400 outline-none text-sm text-center text-2xl" maxLength={4} />
            <p className="text-xs text-gray-400 mt-1">الحالي: <span className="font-semibold text-gray-600">{currentEmoji}</span></p>
          </div>
        </div>

        {/* Preview with server image */}
        <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-xl border border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white font-black text-lg shadow-lg overflow-hidden flex-shrink-0">
            {serverImageUrl ? (
              <img src={serverImageUrl} alt="logo" className="w-full h-full object-cover" />
            ) : (
              siteEmoji || currentEmoji
            )}
          </div>
          <span className="text-lg font-black text-gray-800">{siteName || currentName}</span>
          <span className="text-xs text-gray-400 mr-auto">معاينة</span>
        </div>

        <button onClick={handleSaveName} disabled={savingName}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50">
          {savingName ? "⏳ جاري الحفظ..." : "💾 حفظ الإعدادات"}
        </button>
      </div>

      {/* Server Image Upload */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-black text-gray-900 text-lg mb-1">🖼️ صورة السيرفر</h3>
        <p className="text-gray-400 text-xs mb-5">صورة تُعرض في واجهة المتجر وصفحة تسجيل الدخول بجانب اسم الموقع</p>
        <div className="flex flex-col sm:flex-row items-start gap-5">
          <div className="w-36 h-36 rounded-2xl border-2 border-dashed border-gray-200 overflow-hidden flex items-center justify-center bg-gray-50 flex-shrink-0">
            {serverImageUrl ? (
              <img src={serverImageUrl} alt="صورة السيرفر" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center text-gray-300">
                <p className="text-4xl mb-1">🖼️</p>
                <p className="text-xs">لا توجد صورة</p>
              </div>
            )}
          </div>
          <div className="flex-1 space-y-3">
            <p className="text-sm text-gray-500">{serverImageUrl ? "✅ تم رفع صورة للسيرفر" : "⚠️ لم يتم رفع صورة بعد"}</p>
            <p className="text-xs text-gray-400 bg-blue-50 border border-blue-100 rounded-xl p-3">
              💡 الصورة ستظهر بجانب اسم الموقع في الهيدر وصفحة تسجيل الدخول بدلاً من الإيموجي
            </p>
            <input ref={imageInputRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => e.target.files?.[0] && handleServerImageUpload(e.target.files[0])} />
            <button onClick={() => imageInputRef.current?.click()} disabled={uploadingImage}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50">
              {uploadingImage ? "⏳ جاري الرفع..." : serverImageUrl ? "🔄 تغيير الصورة" : "📤 رفع صورة"}
            </button>
            <p className="text-xs text-gray-400">يُنصح بصورة مربعة بدقة 512×512 أو أعلى — PNG أو JPG</p>
          </div>
        </div>
      </div>

      {/* Server Ranks Reference */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-black text-gray-900 text-lg mb-1">🎖️ رتب السيرفر</h3>
        <p className="text-gray-400 text-xs mb-4">الرتب الرسمية للسيرفر — يمكن تعيينها للمستخدمين</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {SERVER_RANKS.map((rank) => (
            <div key={rank.id} className="flex items-center gap-3 p-3 rounded-xl border-2"
              style={{ borderColor: rank.color + "40", backgroundColor: rank.color + "08" }}>
              <span className="text-2xl">{rank.icon}</span>
              <div>
                <p className="font-black text-sm" style={{ color: rank.color }}>{rank.label}</p>
                <p className="text-xs text-gray-400">{rank.labelAr}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Categories Manager */}
      <CategoriesManager categories={categories} setCategories={setCategories} />

      {/* Permissions Overview */}
      <PermissionsOverview users={users} />

      {/* Users Management with Delete + Rank */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
          <div>
            <h3 className="font-black text-gray-900">👥 إدارة المستخدمين الكاملة</h3>
            <p className="text-xs text-gray-400 mt-0.5">حذف المستخدمين وتعيين رتب السيرفر</p>
          </div>
          <span className="text-xs text-gray-400 bg-gray-50 px-3 py-1.5 rounded-full">{users.length} مستخدم</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" dir="rtl">
            <thead className="bg-gradient-to-l from-red-50 to-orange-50 border-b border-gray-100">
              <tr>
                <th className="text-right px-4 py-3 font-bold text-gray-700">المستخدم</th>
                <th className="text-right px-4 py-3 font-bold text-gray-700">رتبة السيرفر</th>
                <th className="text-right px-4 py-3 font-bold text-gray-700">الصلاحيات</th>
                <th className="text-right px-4 py-3 font-bold text-gray-700">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user: any) => {
                const rank = SERVER_RANKS.find((r) => r.id === user.serverRank);
                return (
                  <tr key={user._id} className="border-b border-gray-50 hover:bg-red-50/10 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-white font-black text-sm flex-shrink-0 overflow-hidden shadow-sm">
                          {user.discordAvatar ? <img src={user.discordAvatar} alt="" className="w-full h-full object-cover" /> : user.username[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{user.username}</p>
                          <p className="text-xs text-gray-400">{user.email || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => setRankingUser(user)} className="group">
                        {rank ? (
                          <span className="text-xs px-2.5 py-1 rounded-full font-bold border"
                            style={{ backgroundColor: rank.color + "15", color: rank.color, borderColor: rank.color + "40" }}>
                            {rank.icon} {rank.label}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-300 group-hover:text-red-400 transition-colors border border-dashed border-gray-200 group-hover:border-red-300 px-2 py-0.5 rounded-full">+ رتبة</span>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${user.isAdmin ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-500"}`}>
                        {user.isAdmin ? "🛡️ مشرف" : "👤 عادي"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => setDeletingUser(user)}
                        className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-bold transition-colors">
                        🗑️ حذف
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {users.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <p className="text-4xl mb-3">👥</p>
              <p>لا يوجد مستخدمون</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Permissions Overview Component ──────────────────────────────────────────
function PermissionsOverview({ users }: { users: any[] }) {
  const setPermissions = useMutation(api.admin.setAdminPermissions);
  const [expandedUser, setExpandedUser] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const groups = Object.entries(PERMISSION_GROUPS) as [string, any][];
  const allPerms = Object.keys(PERMISSIONS) as PermKey[];

  const admins = users.filter((u: any) => u.isAdmin || (u.permissions?.length ?? 0) > 0);
  const filtered = admins.filter((u: any) =>
    u.username.toLowerCase().includes(search.toLowerCase())
  );

  const permStats = allPerms.map((p) => ({
    key: p,
    info: PERMISSIONS[p] as any,
    count: users.filter((u: any) => u.permissions?.includes(p)).length,
  }));

  async function savePerms(userId: Id<"users">) {
    try {
      await setPermissions({ targetUserId: userId, permissions: selectedPerms });
      toast.success("تم تحديث الصلاحيات ✅");
      setEditingUser(null);
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    }
  }

  return (
    <div className="space-y-4">
      {/* Permission Stats */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-black text-gray-900 text-lg mb-1">🛡️ إحصائيات الصلاحيات</h3>
        <p className="text-gray-400 text-xs mb-5">نظرة عامة على توزيع الصلاحيات في النظام</p>
        <div className="space-y-4">
          {groups.map(([groupKey, group]) => {
            const gPerms = permStats.filter((p) => (PERMISSIONS[p.key] as any).group === groupKey);
            if (gPerms.length === 0) return null;
            return (
              <div key={groupKey} className="border border-gray-100 rounded-2xl overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 border-b border-gray-100">
                  <span className="text-lg">{group.icon}</span>
                  <span className="font-bold text-gray-700 text-sm">{group.label}</span>
                  <span className="text-xs text-gray-400 mr-auto bg-white px-2 py-0.5 rounded-full border border-gray-100">{gPerms.length} صلاحية</span>
                </div>
                <div className="p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  {gPerms.map(({ key, info, count }) => (
                    <div key={key} className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-100 bg-gray-50/50">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0" style={{ backgroundColor: info.color + "20" }}>
                        {info.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-gray-700 truncate">{info.label}</p>
                        <p className="text-[10px]">
                          {count > 0
                            ? <span style={{ color: info.color }} className="font-semibold">{count} مستخدم</span>
                            : <span className="text-gray-300">لا أحد</span>}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Admins Permissions Editor */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-black text-gray-900">🔐 صلاحيات المشرفين</h3>
            <p className="text-xs text-gray-400 mt-0.5">إدارة صلاحيات كل مشرف بشكل مفصّل</p>
          </div>
          <div className="flex items-center gap-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 بحث..."
              className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs outline-none text-right focus:border-indigo-400" dir="rtl" />
            <span className="text-xs text-gray-400 bg-gray-50 px-3 py-1.5 rounded-full">{filtered.length} مشرف</span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-3">🛡️</p>
            <p>لا يوجد مشرفون</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {filtered.map((user: any) => {
              const isExpanded = expandedUser === user.userId;
              const isEditing = editingUser === user.userId;
              return (
                <div key={user.userId} className="p-4">
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 flex items-center justify-center text-white font-black text-sm flex-shrink-0 overflow-hidden shadow-sm">
                      {user.discordAvatar ? <img src={user.discordAvatar} alt="" className="w-full h-full object-cover" /> : user.username[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-gray-900 text-sm">{user.username}</span>
                        {user.permissions?.includes("server_owner") && (
                          <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full font-bold">🦅 Server Owner</span>
                        )}
                        {user.permissions?.includes("super_admin") && !user.permissions?.includes("server_owner") && (
                          <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-bold">👑 Super Admin</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400">{user.permissions?.length ?? 0} صلاحية</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => {
                          if (isEditing) { setEditingUser(null); }
                          else { setEditingUser(user.userId); setSelectedPerms(user.permissions ?? []); setExpandedUser(user.userId); }
                        }}
                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-xs font-bold transition-colors"
                      >
                        {isEditing ? "إلغاء" : "✏️ تعديل"}
                      </button>
                      <button
                        onClick={() => setExpandedUser(isExpanded && !isEditing ? null : user.userId)}
                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg text-xs font-bold transition-colors"
                      >
                        {isExpanded ? "▲" : "▼"}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-gray-50">
                      {isEditing ? (
                        <div className="space-y-3">
                          <div className="flex gap-2 mb-2">
                            <button onClick={() => setSelectedPerms(allPerms.filter(p => p !== "super_admin"))}
                              className="text-xs px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-xl font-bold hover:bg-indigo-100">تحديد الكل</button>
                            <button onClick={() => setSelectedPerms([])}
                              className="text-xs px-3 py-1.5 bg-red-50 text-red-500 rounded-xl font-bold hover:bg-red-100">إلغاء الكل</button>
                          </div>
                          {groups.map(([groupKey, group]) => {
                            const gPerms = allPerms.filter((p) => (PERMISSIONS[p] as any).group === groupKey);
                            if (gPerms.length === 0) return null;
                            const allSel = gPerms.every((p) => selectedPerms.includes(p));
                            return (
                              <div key={groupKey} className="border border-gray-100 rounded-xl overflow-hidden">
                                <div className="flex items-center justify-between px-3 py-2 bg-gray-50">
                                  <span className="text-xs font-bold text-gray-600">{group.icon} {group.label}</span>
                                  <button
                                    onClick={() => {
                                      if (allSel) setSelectedPerms((prev) => prev.filter((p) => !gPerms.includes(p as PermKey)));
                                      else setSelectedPerms((prev) => [...new Set([...prev, ...gPerms])]);
                                    }}
                                    className="text-[10px] px-2 py-0.5 bg-white border border-gray-200 rounded-lg text-gray-500 hover:border-indigo-300 hover:text-indigo-600 font-bold"
                                  >
                                    {allSel ? "إلغاء" : "تحديد"}
                                  </button>
                                </div>
                                <div className="p-2 flex flex-wrap gap-1.5">
                                  {gPerms.map((perm) => {
                                    const info = PERMISSIONS[perm] as any;
                                    const isSel = selectedPerms.includes(perm);
                                    return (
                                      <button key={perm}
                                        onClick={() => {
                                          if (perm === "super_admin") { setSelectedPerms(["super_admin"]); return; }
                                          setSelectedPerms((prev) => isSel ? prev.filter((p) => p !== perm) : [...prev.filter((p) => p !== "super_admin"), perm]);
                                        }}
                                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${isSel ? "border-current shadow-sm" : "border-gray-200 bg-gray-50 text-gray-500 hover:border-gray-300"}`}
                                        style={isSel ? { backgroundColor: info.color + "15", color: info.color, borderColor: info.color + "40" } : {}}
                                      >
                                        {info.icon} {info.label}
                                        {isSel && <span className="text-[8px] font-black">✓</span>}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                          <div className="flex gap-2 pt-1">
                            <button onClick={() => savePerms(user.userId)}
                              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors">
                              💾 حفظ ({selectedPerms.length} صلاحية)
                            </button>
                            <button onClick={() => { setSelectedPerms([]); setTimeout(() => savePerms(user.userId), 0); }}
                              className="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl font-bold text-sm">
                              🗑️ إزالة الكل
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {(user.permissions?.length ?? 0) === 0 ? (
                            <p className="text-xs text-gray-300 italic">لا توجد صلاحيات</p>
                          ) : groups.map(([groupKey, group]) => {
                            const gPerms = (user.permissions ?? []).filter((p: string) => (PERMISSIONS as any)[p]?.group === groupKey);
                            if (gPerms.length === 0) return null;
                            return (
                              <div key={groupKey} className="flex items-start gap-2">
                                <span className="text-xs text-gray-400 mt-0.5 w-4 flex-shrink-0">{group.icon}</span>
                                <div className="flex flex-wrap gap-1">
                                  {gPerms.map((p: string) => {
                                    const info = (PERMISSIONS as any)[p];
                                    return (
                                      <span key={p} className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                                        style={{ backgroundColor: (info?.color ?? "#6366f1") + "15", color: info?.color ?? "#6366f1" }}>
                                        {info?.icon} {info?.label}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* All Permissions Reference */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-black text-gray-900 text-lg mb-1">📋 مرجع الصلاحيات الكاملة</h3>
        <p className="text-gray-400 text-xs mb-5">جميع الصلاحيات المتاحة في النظام وشرحها</p>
        <div className="space-y-4">
          {groups.map(([groupKey, group]) => {
            const gPerms = allPerms.filter((p) => (PERMISSIONS[p] as any).group === groupKey);
            return (
              <div key={groupKey} className="border border-gray-100 rounded-2xl overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100" style={{ backgroundColor: (group as any).color + "10" }}>
                  <span className="text-xl">{group.icon}</span>
                  <span className="font-black text-gray-800">{group.label}</span>
                  <span className="text-xs text-gray-400 bg-white px-2 py-0.5 rounded-full border border-gray-100 mr-auto">{gPerms.length} صلاحية</span>
                </div>
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {gPerms.map((perm) => {
                    const info = PERMISSIONS[perm] as any;
                    const usersWithPerm = users.filter((u: any) => u.permissions?.includes(perm)).length;
                    return (
                      <div key={perm} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-gray-50 transition-colors">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0" style={{ backgroundColor: info.color + "20" }}>
                          {info.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-gray-800">{info.label}</p>
                          <p className="text-[10px] text-gray-400 truncate">{info.description}</p>
                        </div>
                        <div className="flex-shrink-0">
                          {usersWithPerm > 0
                            ? <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: info.color + "15", color: info.color }}>{usersWithPerm}</span>
                            : <span className="text-[10px] text-gray-300 bg-gray-100 px-2 py-0.5 rounded-full">0</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
