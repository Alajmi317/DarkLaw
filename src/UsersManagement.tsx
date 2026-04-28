import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { toast } from "sonner";
import UserProfileModal from "./UserProfileModal";
import { PERMISSIONS, PERMISSION_GROUPS, ROLE_PRESETS } from "../convex/permissions";

type PermKey = keyof typeof PERMISSIONS;

const ROLE_COLORS = [
  "#6366f1","#10b981","#f59e0b","#ef4444","#3b82f6",
  "#ec4899","#8b5cf6","#14b8a6","#f97316","#64748b",
];
const ROLE_ICONS = ["⭐","🔥","💎","🦅","🛡️","⚡","🎯","👑","🌟","🏆","🎖️","🦁","🐉","🌙","☀️","🎪","🚀","🌊","🎭","🦊"];

export default function UsersManagement({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const [subTab, setSubTab] = useState<"users" | "roles">("users");
  const myPermissions = useQuery(api.admin.getMyPermissions) ?? [];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 bg-white p-1.5 rounded-2xl border border-gray-100 shadow-sm w-fit">
        <button onClick={() => setSubTab("users")} className={`px-5 py-2 rounded-xl text-sm font-bold transition-all ${subTab === "users" ? "bg-indigo-600 text-white shadow-md" : "text-gray-500 hover:bg-gray-50"}`}>
          👥 المستخدمون
        </button>
        <button onClick={() => setSubTab("roles")} className={`px-5 py-2 rounded-xl text-sm font-bold transition-all ${subTab === "roles" ? "bg-indigo-600 text-white shadow-md" : "text-gray-500 hover:bg-gray-50"}`}>
          🎖️ الرتب
        </button>
      </div>
      {subTab === "users" && <UsersTable isSuperAdmin={isSuperAdmin} myPermissions={myPermissions} />}
      {subTab === "roles" && <RolesManager isSuperAdmin={isSuperAdmin} myPermissions={myPermissions} />}
    </div>
  );
}

function UsersTable({ isSuperAdmin, myPermissions }: { isSuperAdmin: boolean; myPermissions: string[] }) {
  const users = useQuery(api.admin.listAllUsers) ?? [];
  const roles = useQuery(api.roles.listRoles) ?? [];
  const setPermissions = useMutation(api.admin.setAdminPermissions);
  const assignRole = useMutation(api.roles.assignRole);
  const banUser = useMutation(api.roles.banUser);

  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterAdmin, setFilterAdmin] = useState("all");
  const [viewingProfile, setViewingProfile] = useState<Id<"users"> | null>(null);
  const [editingPerms, setEditingPerms] = useState<string | null>(null);
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [banningUser, setBanningUser] = useState<any | null>(null);
  const [banReason, setBanReason] = useState("");

  // Only show permissions the caller can grant
  const grantablePerms = (Object.keys(PERMISSIONS) as PermKey[]).filter(
    (p) => p !== "super_admin" || isSuperAdmin
  ).filter(
    (p) => isSuperAdmin || myPermissions.includes(p)
  );

  const filtered = users.filter((u: any) => {
    const matchSearch = u.username.toLowerCase().includes(search.toLowerCase()) || (u.email || "").toLowerCase().includes(search.toLowerCase());
    const matchRole = filterRole === "all" || (filterRole === "none" ? !u.role : u.role?._id === filterRole);
    const matchAdmin = filterAdmin === "all" || (filterAdmin === "admin" ? u.isAdmin : !u.isAdmin);
    return matchSearch && matchRole && matchAdmin;
  });

  async function savePerms(userId: Id<"users">) {
    try {
      await setPermissions({ targetUserId: userId, permissions: selectedPerms });
      toast.success("تم تحديث الصلاحيات ✅");
      setEditingPerms(null);
    } catch (e: any) { toast.error(e.message || "حدث خطأ"); }
  }

  async function handleAssignRole(userId: Id<"users">, roleId: string) {
    try {
      await assignRole({ targetUserId: userId, roleId: roleId === "none" ? undefined : roleId as Id<"roles"> });
      toast.success("تم تعيين الرتبة ✅");
      setEditingRole(null);
    } catch (e: any) { toast.error(e.message || "حدث خطأ"); }
  }

  async function handleBan(user: any) {
    try {
      await banUser({ targetUserId: user.userId, isBanned: !user.isBanned, banReason: banReason || undefined });
      toast.success(user.isBanned ? "تم رفع الحظر ✅" : "تم حظر المستخدم");
      setBanningUser(null); setBanReason("");
    } catch (e: any) { toast.error(e.message || "حدث خطأ"); }
  }

  return (
    <div className="space-y-4">
      {viewingProfile && <UserProfileModal userId={viewingProfile} onClose={() => setViewingProfile(null)} />}

      {banningUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl" dir="rtl">
            <h3 className="font-black text-gray-900 text-lg mb-4">{banningUser.isBanned ? "🔓 رفع الحظر" : "🚫 حظر المستخدم"}</h3>
            <p className="text-gray-600 text-sm mb-4">{banningUser.isBanned ? `رفع الحظر عن ${banningUser.username}؟` : `حظر ${banningUser.username}؟`}</p>
            {!banningUser.isBanned && (
              <input value={banReason} onChange={(e) => setBanReason(e.target.value)} placeholder="سبب الحظر (اختياري)" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 outline-none text-sm mb-4 text-right" dir="rtl" />
            )}
            <div className="flex gap-2">
              <button onClick={() => handleBan(banningUser)} className={`flex-1 py-2.5 rounded-xl font-bold text-sm text-white ${banningUser.isBanned ? "bg-green-500 hover:bg-green-600" : "bg-red-500 hover:bg-red-600"}`}>
                {banningUser.isBanned ? "رفع الحظر" : "حظر"}
              </button>
              <button onClick={() => { setBanningUser(null); setBanReason(""); }} className="flex-1 py-2.5 rounded-xl font-bold text-sm bg-gray-100 text-gray-700">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 بحث بالاسم أو الإيميل..." className="flex-1 min-w-48 px-4 py-2 rounded-xl border border-gray-200 outline-none text-sm text-right focus:border-indigo-400" dir="rtl" />
          <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 outline-none bg-white" dir="rtl">
            <option value="all">كل الرتب</option>
            <option value="none">بدون رتبة</option>
            {roles.map((r: any) => <option key={r._id} value={r._id}>{r.icon} {r.name}</option>)}
          </select>
          <select value={filterAdmin} onChange={(e) => setFilterAdmin(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 outline-none bg-white" dir="rtl">
            <option value="all">الكل</option>
            <option value="admin">مشرفون فقط</option>
            <option value="user">مستخدمون فقط</option>
          </select>
          <span className="text-xs text-gray-400 font-medium bg-gray-50 px-3 py-1.5 rounded-full">{filtered.length} مستخدم</span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" dir="rtl">
            <thead className="bg-gradient-to-l from-indigo-50 to-purple-50 border-b border-gray-100">
              <tr>
                <th className="text-right px-4 py-3 font-bold text-gray-700">المستخدم</th>
                <th className="text-right px-4 py-3 font-bold text-gray-700">الإيميل</th>
                <th className="text-right px-4 py-3 font-bold text-gray-700">الرتبة</th>
                <th className="text-right px-4 py-3 font-bold text-gray-700">الصلاحيات</th>
                <th className="text-right px-4 py-3 font-bold text-gray-700">الحالة</th>
                <th className="text-right px-4 py-3 font-bold text-gray-700">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user: any) => {
                const isTargetSuperAdmin = user.permissions.includes("super_admin");
                const canEdit = isSuperAdmin || !isTargetSuperAdmin;
                return (
                  <tr key={user._id} className={`border-b border-gray-50 hover:bg-indigo-50/20 transition-colors ${user.isBanned ? "bg-red-50/30" : ""}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-black text-sm flex-shrink-0 overflow-hidden shadow-sm">
                          {user.discordAvatar ? <img src={user.discordAvatar} alt="" className="w-full h-full object-cover" /> : user.username[0]?.toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-gray-900">{user.username}</span>
                            {isTargetSuperAdmin && <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-bold">👑</span>}
                            {user.isBanned && <span className="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full font-bold">🚫</span>}
                          </div>
                          <div className="flex gap-1 mt-0.5">
                            {user.discordId && <span className="text-[10px] bg-[#5865F2]/10 text-[#5865F2] px-1.5 py-0.5 rounded-full">Discord</span>}
                            {user.fivemName && <span className="text-[10px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full">FiveM</span>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{user.email || "—"}</td>
                    <td className="px-4 py-3">
                      {editingRole === user.userId ? (
                        <select defaultValue={user.role?._id ?? "none"} onChange={(e) => handleAssignRole(user.userId, e.target.value)} className="px-2 py-1 rounded-lg border border-gray-200 text-xs outline-none bg-white" dir="rtl" autoFocus onBlur={() => setEditingRole(null)}>
                          <option value="none">بدون رتبة</option>
                          {roles.map((r: any) => <option key={r._id} value={r._id}>{r.icon} {r.name}</option>)}
                        </select>
                      ) : (
                        <button onClick={() => setEditingRole(user.userId)} className="group">
                          {user.role ? (
                            <span className="text-xs px-2.5 py-1 rounded-full font-bold border" style={{ backgroundColor: user.role.color + "20", color: user.role.color, borderColor: user.role.color + "40" }}>
                              {user.role.icon} {user.role.name}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-300 group-hover:text-indigo-400 transition-colors border border-dashed border-gray-200 group-hover:border-indigo-300 px-2 py-0.5 rounded-full">+ رتبة</span>
                          )}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 max-w-[200px]">
                      {editingPerms === user.userId ? (
                        <PermissionsEditor
                          selected={selectedPerms}
                          grantable={grantablePerms}
                          onChange={setSelectedPerms}
                          onSave={() => savePerms(user.userId)}
                          onCancel={() => setEditingPerms(null)}
                          onRemoveAll={() => { setSelectedPerms([]); setTimeout(() => savePerms(user.userId), 0); }}
                        />
                      ) : (
                        <button onClick={() => { if (!canEdit) return; setEditingPerms(user.userId); setSelectedPerms(user.permissions); }} className="flex flex-wrap gap-1 group text-right" disabled={!canEdit}>
                          {user.permissions.length === 0 ? (
                            <span className="text-xs text-gray-300 group-hover:text-indigo-400 transition-colors">{canEdit ? "+ صلاحيات" : "—"}</span>
                          ) : (
                            <>
                              {user.permissions.slice(0, 3).map((p: string) => {
                                const info = (PERMISSIONS as any)[p];
                                return (
                                  <span key={p} className="text-xs px-1.5 py-0.5 rounded-full font-medium" style={{ backgroundColor: (info?.color ?? "#6366f1") + "15", color: info?.color ?? "#6366f1" }}>
                                    {info?.icon ?? "•"} {info?.label?.slice(0, 8) ?? p}
                                  </span>
                                );
                              })}
                              {user.permissions.length > 3 && <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full">+{user.permissions.length - 3}</span>}
                            </>
                          )}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${user.isAdmin ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-500"}`}>
                        {user.isAdmin ? "🛡️ مشرف" : "👤 عادي"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        <button onClick={() => setViewingProfile(user.userId)} className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-xs font-semibold transition-colors" title="عرض البروفايل">👤</button>
                        <button onClick={() => { setBanningUser(user); setBanReason(""); }} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${user.isBanned ? "bg-green-50 hover:bg-green-100 text-green-600" : "bg-red-50 hover:bg-red-100 text-red-500"}`} title={user.isBanned ? "رفع الحظر" : "حظر"}>
                          {user.isBanned ? "🔓" : "🚫"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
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

function PermissionsEditor({ selected, grantable, onChange, onSave, onCancel, onRemoveAll }: {
  selected: string[];
  grantable: PermKey[];
  onChange: (p: string[]) => void;
  onSave: () => void;
  onCancel: () => void;
  onRemoveAll: () => void;
}) {
  const groups = Object.entries(PERMISSION_GROUPS) as [string, any][];
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-black text-gray-900 text-xl">🛡️ تعديل الصلاحيات</h3>
          <div className="flex gap-2">
            <button onClick={() => onChange(grantable.filter(p => p !== "super_admin"))} className="text-xs px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-xl font-bold hover:bg-indigo-100">تحديد الكل</button>
            <button onClick={() => onChange([])} className="text-xs px-3 py-1.5 bg-red-50 text-red-500 rounded-xl font-bold hover:bg-red-100">إلغاء الكل</button>
          </div>
        </div>

        <div className="space-y-4">
          {groups.map(([groupKey, group]) => {
            const groupPerms = grantable.filter(p => (PERMISSIONS[p] as any).group === groupKey);
            if (groupPerms.length === 0) return null;
            const allSelected = groupPerms.every(p => selected.includes(p));
            return (
              <div key={groupKey} className="border border-gray-100 rounded-2xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{group.icon}</span>
                    <span className="font-bold text-gray-800 text-sm">{group.label}</span>
                    <span className="text-xs text-gray-400 bg-white px-2 py-0.5 rounded-full border border-gray-100">
                      {groupPerms.filter(p => selected.includes(p)).length}/{groupPerms.length}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      if (allSelected) {
                        onChange(selected.filter(p => !groupPerms.includes(p as PermKey)));
                      } else {
                        const newPerms = [...new Set([...selected, ...groupPerms])];
                        onChange(newPerms);
                      }
                    }}
                    className={`text-xs px-2.5 py-1 rounded-lg font-bold transition-all ${allSelected ? "bg-red-50 text-red-500 hover:bg-red-100" : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"}`}
                  >
                    {allSelected ? "إلغاء المجموعة" : "تحديد المجموعة"}
                  </button>
                </div>
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {groupPerms.map((perm) => {
                    const info = PERMISSIONS[perm] as any;
                    const isSelected = selected.includes(perm);
                    return (
                      <button
                        key={perm}
                        onClick={() => {
                          if (perm === "super_admin") { onChange(["super_admin"]); return; }
                          onChange(isSelected
                            ? selected.filter(p => p !== perm)
                            : [...selected.filter(p => p !== "super_admin"), perm]
                          );
                        }}
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 text-right transition-all ${isSelected ? "border-current shadow-sm" : "border-gray-100 hover:border-gray-200 bg-gray-50/50"}`}
                        style={isSelected ? { backgroundColor: info.color + "12", borderColor: info.color + "50" } : {}}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-base flex-shrink-0 ${isSelected ? "shadow-sm" : "bg-white border border-gray-100"}`}
                          style={isSelected ? { backgroundColor: info.color + "20" } : {}}>
                          {info.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-gray-800 truncate">{info.label}</p>
                          <p className="text-[10px] text-gray-400 truncate">{info.description}</p>
                        </div>
                        <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${isSelected ? "border-current" : "border-gray-300"}`}
                          style={isSelected ? { backgroundColor: info.color, borderColor: info.color } : {}}>
                          {isSelected && <span className="text-white text-[8px] font-black">✓</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2 mt-5 pt-4 border-t border-gray-100">
          <button onClick={onSave} className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors shadow-md shadow-indigo-200">
            💾 حفظ الصلاحيات ({selected.length})
          </button>
          <button onClick={onRemoveAll} className="px-4 py-3 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl font-bold text-sm transition-colors">
            🗑️ إزالة الكل
          </button>
          <button onClick={onCancel} className="px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-sm transition-colors">
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}

function RolesManager({ isSuperAdmin, myPermissions }: { isSuperAdmin: boolean; myPermissions: string[] }) {
  const roles = useQuery(api.roles.listRoles) ?? [];
  const createRole = useMutation(api.roles.createRole);
  const updateRole = useMutation(api.roles.updateRole);
  const deleteRole = useMutation(api.roles.deleteRole);

  const [showForm, setShowForm] = useState(false);
  const [editingRole, setEditingRole] = useState<any | null>(null);
  const [form, setForm] = useState({ name: "", color: "#6366f1", icon: "⭐", permissions: [] as string[], isDefault: false });

  const grantablePerms = (Object.keys(PERMISSIONS) as PermKey[]).filter(
    (p) => p !== "super_admin" || isSuperAdmin
  ).filter(
    (p) => isSuperAdmin || myPermissions.includes(p)
  );

  function openCreate() {
    setEditingRole(null);
    setForm({ name: "", color: "#6366f1", icon: "⭐", permissions: [], isDefault: false });
    setShowForm(true);
  }

  function openEdit(role: any) {
    setEditingRole(role);
    setForm({ name: role.name, color: role.color, icon: role.icon, permissions: role.permissions, isDefault: !!role.isDefault });
    setShowForm(true);
  }

  function applyPreset(preset: typeof ROLE_PRESETS[0]) {
    const allowed = preset.permissions.filter(p => grantablePerms.includes(p as PermKey));
    setForm(f => ({ ...f, name: preset.name, icon: preset.icon, color: preset.color, permissions: allowed }));
  }

  async function handleSave() {
    if (!form.name.trim()) { toast.error("اسم الرتبة مطلوب"); return; }
    try {
      if (editingRole) {
        await updateRole({ roleId: editingRole._id, ...form });
        toast.success("تم تحديث الرتبة ✅");
      } else {
        await createRole(form);
        toast.success("تم إنشاء الرتبة ✅");
      }
      setShowForm(false);
    } catch (e: any) { toast.error(e.message || "حدث خطأ"); }
  }

  async function handleDelete(roleId: Id<"roles">) {
    if (!confirm("حذف هذه الرتبة؟")) return;
    try { await deleteRole({ roleId }); toast.success("تم حذف الرتبة"); }
    catch (e: any) { toast.error(e.message || "حدث خطأ"); }
  }

  const groups = Object.entries(PERMISSION_GROUPS) as [string, any][];

  return (
    <div className="space-y-4">
      {showForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <h3 className="font-black text-gray-900 text-xl mb-5">{editingRole ? "✏️ تعديل الرتبة" : "➕ رتبة جديدة"}</h3>

            <div className="space-y-4">
              {/* Presets */}
              {!editingRole && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">⚡ قوالب جاهزة</label>
                  <div className="flex flex-wrap gap-2">
                    {ROLE_PRESETS.map((preset) => (
                      <button key={preset.name} onClick={() => applyPreset(preset)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-dashed border-gray-200 hover:border-indigo-400 text-xs font-bold text-gray-600 hover:text-indigo-600 transition-all">
                        <span>{preset.icon}</span>{preset.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Name */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">اسم الرتبة *</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثال: عضو مميز" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-400 outline-none text-sm text-right" dir="rtl" />
              </div>

              {/* Icon + Color row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">الأيقونة</label>
                  <div className="flex flex-wrap gap-1.5">
                    {ROLE_ICONS.map((icon) => (
                      <button key={icon} onClick={() => setForm({ ...form, icon })}
                        className={`w-8 h-8 rounded-lg text-base flex items-center justify-center transition-all border-2 ${form.icon === icon ? "border-indigo-500 bg-indigo-50 scale-110" : "border-gray-200 hover:border-indigo-300"}`}>
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">اللون</label>
                  <div className="flex flex-wrap gap-2">
                    {ROLE_COLORS.map((c) => (
                      <button key={c} onClick={() => setForm({ ...form, color: c })}
                        className={`w-7 h-7 rounded-full transition-all border-2 ${form.color === c ? "scale-125 border-gray-800" : "border-transparent hover:scale-110"}`}
                        style={{ backgroundColor: c }} />
                    ))}
                  </div>
                  <div className="mt-2">
                    <span className="text-xs px-3 py-1.5 rounded-full font-bold border inline-flex items-center gap-1.5"
                      style={{ backgroundColor: form.color + "20", color: form.color, borderColor: form.color + "40" }}>
                      {form.icon} {form.name || "معاينة"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Permissions by group */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">الصلاحيات المرتبطة</label>
                <div className="space-y-2">
                  {groups.map(([groupKey, group]) => {
                    const groupPerms = grantablePerms.filter(p => (PERMISSIONS[p] as any).group === groupKey);
                    if (groupPerms.length === 0) return null;
                    return (
                      <div key={groupKey} className="border border-gray-100 rounded-xl overflow-hidden">
                        <div className="flex items-center justify-between px-3 py-2 bg-gray-50">
                          <span className="text-xs font-bold text-gray-600">{group.icon} {group.label}</span>
                          <button onClick={() => {
                            const allSel = groupPerms.every(p => form.permissions.includes(p));
                            setForm(f => ({
                              ...f,
                              permissions: allSel
                                ? f.permissions.filter(p => !groupPerms.includes(p as PermKey))
                                : [...new Set([...f.permissions, ...groupPerms])]
                            }));
                          }} className="text-[10px] px-2 py-0.5 bg-white border border-gray-200 rounded-lg text-gray-500 hover:border-indigo-300 hover:text-indigo-600 font-bold">
                            {groupPerms.every(p => form.permissions.includes(p)) ? "إلغاء" : "تحديد"}
                          </button>
                        </div>
                        <div className="p-2 flex flex-wrap gap-1.5">
                          {groupPerms.map((perm) => {
                            const info = PERMISSIONS[perm] as any;
                            const isSel = form.permissions.includes(perm);
                            return (
                              <button key={perm} onClick={() => setForm(f => ({
                                ...f,
                                permissions: isSel ? f.permissions.filter(p => p !== perm) : [...f.permissions, perm]
                              }))}
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${isSel ? "border-current shadow-sm" : "border-gray-200 bg-gray-50 text-gray-500 hover:border-gray-300"}`}
                                style={isSel ? { backgroundColor: info.color + "15", color: info.color, borderColor: info.color + "40" } : {}}>
                                {info.icon} {info.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  {form.permissions.length} صلاحية محددة
                </p>
              </div>

              {/* Default */}
              <div className="flex items-center gap-3 bg-amber-50 rounded-xl p-3 border border-amber-100">
                <input type="checkbox" id="isDefault" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="w-4 h-4 accent-amber-500" />
                <label htmlFor="isDefault" className="text-sm font-bold text-amber-700">رتبة افتراضية للمستخدمين الجدد</label>
              </div>
            </div>

            <div className="flex gap-2 mt-5">
              <button onClick={handleSave} className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors">
                {editingRole ? "💾 حفظ" : "✅ إنشاء"}
              </button>
              <button onClick={() => setShowForm(false)} className="px-5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-sm">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <h3 className="font-black text-gray-900 text-lg">🎖️ الرتب ({roles.length})</h3>
        <button onClick={openCreate} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition-colors shadow-md shadow-indigo-200">➕ رتبة جديدة</button>
      </div>

      {roles.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <p className="text-5xl mb-4">🎖️</p>
          <p className="text-gray-500 font-semibold mb-4">لا توجد رتب بعد</p>
          <button onClick={openCreate} className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700">إنشاء أول رتبة</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((role: any) => (
            <div key={role._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all group">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-sm" style={{ backgroundColor: role.color + "20" }}>
                    {role.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-base" style={{ color: role.color }}>{role.name}</span>
                      {role.isDefault && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold">افتراضية</span>}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{role.permissions.length} صلاحية</p>
                  </div>
                </div>
                <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(role)} className="w-8 h-8 bg-gray-100 hover:bg-indigo-100 text-gray-600 hover:text-indigo-600 rounded-lg flex items-center justify-center text-sm transition-colors">✏️</button>
                  <button onClick={() => handleDelete(role._id)} className="w-8 h-8 bg-gray-100 hover:bg-red-100 text-gray-600 hover:text-red-500 rounded-lg flex items-center justify-center text-sm transition-colors">🗑️</button>
                </div>
              </div>

              {/* Permissions grouped */}
              {role.permissions.length > 0 ? (
                <div className="space-y-1.5">
                  {groups.map(([groupKey, group]) => {
                    const gPerms = role.permissions.filter((p: string) => (PERMISSIONS as any)[p]?.group === groupKey);
                    if (gPerms.length === 0) return null;
                    return (
                      <div key={groupKey} className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 w-4">{group.icon}</span>
                        <div className="flex flex-wrap gap-1">
                          {gPerms.map((p: string) => {
                            const info = (PERMISSIONS as any)[p];
                            return (
                              <span key={p} className="text-[10px] px-1.5 py-0.5 rounded-full font-medium" style={{ backgroundColor: (info?.color ?? "#6366f1") + "15", color: info?.color ?? "#6366f1" }}>
                                {info?.icon} {info?.label}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-gray-300">لا توجد صلاحيات</p>
              )}

              <div className="mt-3 pt-3 border-t border-gray-50">
                <div className="w-full h-1.5 rounded-full bg-gray-100">
                  <div className="h-1.5 rounded-full transition-all" style={{ backgroundColor: role.color, width: `${Math.min(100, (role.permissions.length / Object.keys(PERMISSIONS).length) * 100)}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
