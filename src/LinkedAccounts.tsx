import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { toast } from "sonner";
import { useLang } from "./LanguageContext";

export default function LinkedAccounts({ onClose }: { onClose: () => void }) {
  const { t, isRTL } = useLang();
  const profile = useQuery(api.admin.getMyProfile);
  const updateLinked = useMutation(api.admin.updateLinkedAccounts);

  const [discordId, setDiscordId] = useState("");
  const [discordUsername, setDiscordUsername] = useState("");
  const [fivemName, setFivemName] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);

  if (profile && !initialized) {
    setDiscordId(profile.discordId ?? "");
    setDiscordUsername(profile.discordUsername ?? "");
    setFivemName(profile.fivemName ?? "");
    setInitialized(true);
  }

  async function handleSave() {
    setLoading(true);
    try {
      await updateLinked({
        discordId: discordId.trim() || undefined,
        discordUsername: discordUsername.trim() || undefined,
        fivemName: fivemName.trim() || undefined,
      });
      toast.success(t("تم حفظ الحسابات المرتبطة ✅", "Linked accounts saved ✅"));
      onClose();
    } catch (e: any) {
      toast.error(e.message || t("حدث خطأ", "An error occurred"));
    } finally {
      setLoading(false);
    }
  }

  const inputCls =
    "w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none text-sm";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden" dir={isRTL ? "rtl" : "ltr"}>
        {/* Header */}
        <div className="bg-gradient-to-br from-indigo-600 to-purple-600 px-6 py-5 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black">🔗 {t("ربط الحسابات", "Link Accounts")}</h2>
              <p className="text-indigo-200 text-sm mt-0.5">{t("اربط حساب Discord وFiveM بحسابك", "Link your Discord and FiveM accounts")}</p>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors text-lg"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Discord Section */}
          <div className="bg-[#5865F2]/5 border border-[#5865F2]/20 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-[#5865F2] flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057c.002.022.015.043.03.056a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                </svg>
              </div>
              <span className="font-bold text-[#5865F2] text-base">Discord</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                {t("معرّف Discord (ID)", "Discord ID")}
              </label>
              <input value={discordId} onChange={(e) => setDiscordId(e.target.value)}
                placeholder={t("مثال: 123456789012345678", "e.g. 123456789012345678")}
                className={inputCls} dir="ltr" />
              <p className="text-xs text-gray-400 mt-1">
                {t("يمكنك إيجاده من: الإعدادات ← متقدم ← وضع المطور", "Find it in: Settings → Advanced → Developer Mode")}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                {t("اسم مستخدم Discord", "Discord Username")}
              </label>
              <input value={discordUsername} onChange={(e) => setDiscordUsername(e.target.value)}
                placeholder={t("مثال: username#0000 أو username", "e.g. username#0000 or username")}
                className={inputCls} dir="ltr" />
            </div>
          </div>

          {/* FiveM Section */}
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center text-white font-black text-sm">5M</div>
              <span className="font-bold text-orange-600 text-base">FiveM</span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                {t("اسم اللاعب في FiveM", "FiveM Player Name")}
              </label>
              <input value={fivemName} onChange={(e) => setFivemName(e.target.value)}
                placeholder={t("مثال: PlayerName", "e.g. PlayerName")}
                className={inputCls} dir="ltr" />
              <p className="text-xs text-gray-400 mt-1">
                {t("الاسم الذي يظهر في السيرفر", "The name shown in the server")}
              </p>
            </div>
          </div>

          {profile && (profile.discordId || profile.fivemName) && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-3">
              <p className="text-xs font-bold text-green-700 mb-2">✅ {t("الحسابات المرتبطة حالياً:", "Currently linked accounts:")}</p>
              <div className="space-y-1">
                {profile.discordId && (
                  <div className="flex items-center gap-2 text-xs text-green-600">
                    <span className="w-4 h-4 bg-[#5865F2] rounded flex items-center justify-center text-white text-[8px] font-bold">D</span>
                    <span>{profile.discordUsername || profile.discordId}</span>
                  </div>
                )}
                {profile.fivemName && (
                  <div className="flex items-center gap-2 text-xs text-green-600">
                    <span className="w-4 h-4 bg-orange-500 rounded flex items-center justify-center text-white text-[8px] font-bold">5</span>
                    <span>{profile.fivemName}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button onClick={handleSave} disabled={loading}
              className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50 shadow-md shadow-indigo-200">
              {loading ? `⏳ ${t("جاري الحفظ...", "Saving...")}` : `💾 ${t("حفظ", "Save")}`}
            </button>
            <button onClick={onClose}
              className="px-5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-sm transition-colors">
              {t("إلغاء", "Cancel")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
