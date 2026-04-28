import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { toast } from "sonner";
import { useLang } from "./LanguageContext";

export default function UsernameSetup() {
  const { t, isRTL } = useLang();
  const profile = useQuery(api.admin.getMyProfile);
  const setUsername = useMutation(api.admin.setUsername);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);

  if (profile === undefined) return null;

  if (!editing && profile?.username) {
    return (
      <button
        onClick={() => { setValue(profile.username); setEditing(true); }}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-white/60 hover:bg-white/5 hover:text-white transition-all text-right"
        title={t("تغيير اسم المستخدم", "Change username")}
      >
        👤 {profile.username}
      </button>
    );
  }

  if (!editing && !profile?.username) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-amber-400 hover:bg-amber-500/10 transition-all text-right"
      >
        ✏️ {t("اختر اسم مستخدم", "Choose username")}
      </button>
    );
  }

  async function handleSave() {
    if (!value.trim()) return;
    setLoading(true);
    try {
      await setUsername({ username: value.trim() });
      toast.success(t("تم حفظ اسم المستخدم ✅", "Username saved ✅"));
      setEditing(false);
    } catch (e: any) {
      toast.error(e.message || t("حدث خطأ", "An error occurred"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSave()}
        placeholder={t("اسم المستخدم", "Username")}
        className={`text-sm px-3 py-1.5 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/30 focus:border-violet-500/50 outline-none w-32 ${isRTL ? "text-right" : "text-left"}`}
        dir={isRTL ? "rtl" : "ltr"}
        disabled={loading}
      />
      <button
        onClick={handleSave}
        disabled={loading || !value.trim()}
        className="text-xs bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-xl transition-colors disabled:opacity-50"
      >
        {t("حفظ", "Save")}
      </button>
      {profile?.username && (
        <button
          onClick={() => setEditing(false)}
          className="text-xs text-white/30 hover:text-white/60 px-2 py-1.5"
        >
          {t("إلغاء", "Cancel")}
        </button>
      )}
    </div>
  );
}
