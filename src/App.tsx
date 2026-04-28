import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { useState, useEffect } from "react";
import StoreFront from "./StoreFront";
import AdminPanel from "./AdminPanel";
import MyOrders from "./MyOrders";
import UsernameSetup from "./UsernameSetup";
import LinkedAccounts from "./LinkedAccounts";
import SupportChat from "./SupportChat";
import { ThemeProvider, useTheme } from "./ThemeContext";
import { LangProvider, useLang } from "./LanguageContext";

function DynamicFavicon() {
  const settings = useQuery(api.siteSettings.getSettings) ?? {};
  const serverImageUrl = useQuery(api.siteSettings.getServerImageUrl);
  const siteEmoji = (settings["site_emoji"] as string) ?? "⚖️";
  const siteName = (settings["site_name"] as string) ?? "نوفا ار بي | NOVA RP";
  useEffect(() => {
    const link = document.getElementById("favicon") as HTMLLinkElement | null;
    if (!link) return;
    if (serverImageUrl) {
      link.href = serverImageUrl;
    } else {
      link.href = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>${encodeURIComponent(siteEmoji)}</text></svg>`;
    }
    document.title = `${siteEmoji} ${siteName}`;
  }, [serverImageUrl, siteEmoji, siteName]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <LangProvider>
        <div className="min-h-screen flex flex-col bg-[#0a0a0f] transition-colors duration-300">
          <DynamicFavicon />
          <Toaster richColors position="top-right" />
          <Authenticated>
            <AuthenticatedApp />
          </Authenticated>
          <Unauthenticated>
            <UnauthenticatedApp />
          </Unauthenticated>
        </div>
      </LangProvider>
    </ThemeProvider>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      onClick={toggleTheme}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-white/60 hover:bg-white/5 hover:text-white transition-all text-right"
      title={theme === "dark" ? "Light Mode" : "Dark Mode"}
    >
      {theme === "dark" ? "☀️" : "🌙"}
      <span>{theme === "dark" ? "وضع النهار" : "وضع الليل"}</span>
    </button>
  );
}

function LangToggle() {
  const { lang, toggleLang } = useLang();
  return (
    <button
      onClick={toggleLang}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-white/60 hover:bg-white/5 hover:text-white transition-all text-right"
      title={lang === "ar" ? "Switch to English" : "التبديل للعربية"}
    >
      🌐
      <span>{lang === "ar" ? "English" : "العربية"}</span>
    </button>
  );
}

function UnauthenticatedApp() {
  const { t, isRTL } = useLang();
  const { theme, toggleTheme } = useTheme();
  const { lang, toggleLang } = useLang();
  const settings = useQuery(api.siteSettings.getSettings) ?? {};
  const serverImageUrl = useQuery(api.siteSettings.getServerImageUrl);
  const siteName = settings["site_name"] ?? "نوفا ار بي | NOVA RP";
  const siteEmoji = settings["site_emoji"] ?? "⚖️";
  return (
    <div className="min-h-screen flex flex-col bg-[#0a0a0f] relative overflow-hidden">

      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-violet-600/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none" />

      <header className="relative z-10 border-b border-white/5 px-6 py-4 flex items-center justify-between backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white font-black text-lg shadow-lg shadow-violet-500/30 overflow-hidden flex-shrink-0">
            {serverImageUrl ? (
              <img src={serverImageUrl} alt={siteName} className="w-full h-full object-cover" />
            ) : (
              siteEmoji
            )}
          </div>
          <span className="text-xl font-black text-white tracking-tight">
            NOVA RP
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleLang}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white/70 hover:text-white transition-all"
          >
            🌐 <span>{lang === "ar" ? "EN" : "عر"}</span>
          </button>
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-all"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-8 relative z-10">
        <div className="w-full max-w-md">
          <div className="text-center mb-10" dir={isRTL ? "rtl" : "ltr"}>
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-4xl mx-auto mb-6 shadow-2xl shadow-violet-500/40 ring-1 ring-white/10 overflow-hidden">
              {serverImageUrl ? (
                <img src={serverImageUrl} alt={siteName} className="w-full h-full object-cover" />
              ) : (
                siteEmoji
              )}
            </div>
            <h1 className="text-4xl font-black text-white mb-3 tracking-tight">
              {t("أهلاً بك 👋", "Welcome Back 👋")}
            </h1>
            <p className="text-white/40 text-sm">
            {t(`سجّل دخولك للوصول إلى ${siteName}`, `Sign in to access ${siteName}`)}
            </p>
          </div>
          <div className="bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 p-8 shadow-2xl">
            <SignInForm />
          </div>
        </div>
      </main>
    </div>
  );
}

function AuthenticatedApp() {
  const [page, setPage] = useState<"store" | "orders" | "admin">("store");
  const [showLinkedAccounts, setShowLinkedAccounts] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const isAdmin = useQuery(api.admin.isAdmin);
  const pendingCount = useQuery(api.orders.pendingOrdersCount) ?? 0;
  const profile = useQuery(api.admin.getMyProfile);
  const openTicketsCount = useQuery(api.support.openTicketsCount) ?? 0;
  const { t } = useLang();
  const settings = useQuery(api.siteSettings.getSettings) ?? {};
  const serverImageUrl = useQuery(api.siteSettings.getServerImageUrl);
  const siteName = settings["site_name"] ?? "نوفا ار بي | NOVA RP";
  const siteEmoji = settings["site_emoji"] ?? "⚖️";

  const hasLinkedAccounts = profile?.discordId || profile?.fivemName;
  const hasNotifications = (isAdmin && openTicketsCount > 0);
  const siteNameDisplay = siteName;

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0a0f]">
      {/* Header */}
      <header className="bg-[#0d0d14]/90 backdrop-blur-xl border-b border-white/5 px-4 md:px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white font-black text-lg shadow-lg shadow-violet-500/30 overflow-hidden flex-shrink-0">
            {serverImageUrl ? (
              <img src={serverImageUrl} alt={siteNameDisplay} className="w-full h-full object-cover" />
            ) : (
              siteEmoji
            )}
          </div>
          <span className="text-lg font-black text-white tracking-tight hidden sm:block">
            NOVA RP
          </span>
        </div>

        <nav className="flex items-center gap-1">
          <NavBtn active={page === "store"} onClick={() => setPage("store")}>
            <span className="hidden sm:inline">🏪 </span>{t("المتجر", "Store")}
          </NavBtn>
          <NavBtn active={page === "orders"} onClick={() => setPage("orders")}>
            <span className="hidden sm:inline">📦 </span>{t("طلباتي", "My Orders")}
          </NavBtn>
          {isAdmin && (
            <NavBtn active={page === "admin"} onClick={() => setPage("admin")}>
              <span className="hidden sm:inline">⚙️ </span>
              {t("الإدارة", "Admin")}
              {pendingCount > 0 && (
                <span className="mr-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 inline-flex items-center justify-center font-bold">
                  {pendingCount > 9 ? "9+" : pendingCount}
                </span>
              )}
            </NavBtn>
          )}
        </nav>

        {/* Hamburger menu button */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="relative w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex flex-col items-center justify-center gap-[5px] transition-all"
            title="القائمة"
          >
            <span className={`block w-4 h-0.5 bg-white/70 rounded-full transition-all duration-200 ${showMenu ? "rotate-45 translate-y-[7px]" : ""}`} />
            <span className={`block w-4 h-0.5 bg-white/70 rounded-full transition-all duration-200 ${showMenu ? "opacity-0 scale-x-0" : ""}`} />
            <span className={`block w-4 h-0.5 bg-white/70 rounded-full transition-all duration-200 ${showMenu ? "-rotate-45 -translate-y-[7px]" : ""}`} />
            {hasNotifications && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                {openTicketsCount > 9 ? "9+" : openTicketsCount}
              </span>
            )}
          </button>

          {showMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-12 w-64 bg-[#13131f] border border-white/10 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden z-50" dir="rtl">
                {/* User info */}
                {profile && (
                  <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
                    {profile.discordAvatar ? (
                      <img src={profile.discordAvatar} alt={profile.username} className="w-9 h-9 rounded-full object-cover ring-1 ring-violet-500/40 shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 flex items-center justify-center text-white font-bold shrink-0">
                        {profile.username[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white/90 truncate">{profile.username}</p>
                      <div className="flex gap-1.5 mt-0.5">
                        {profile.discordId && <span className="text-[10px] text-[#5865F2] font-semibold">Discord ✓</span>}
                        {profile.fivemName && <span className="text-[10px] text-orange-400 font-semibold">FiveM ✓</span>}
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-2 space-y-0.5">
                  {profile && (
                    <button
                      onClick={() => { setShowLinkedAccounts(true); setShowMenu(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all text-right ${
                        hasLinkedAccounts ? "text-violet-400 hover:bg-violet-500/10" : "text-amber-400 hover:bg-amber-500/10"
                      }`}
                    >
                      🔗 {hasLinkedAccounts ? t("الحسابات المرتبطة", "Linked Accounts") : t("ربط الحسابات", "Link Accounts")}
                    </button>
                  )}

                  <button
                    onClick={() => { setShowSupport(true); setShowMenu(false); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-emerald-400 hover:bg-emerald-500/10 transition-all text-right"
                  >
                    🎧 {t("الدعم الفني", "Support")}
                    {isAdmin && openTicketsCount > 0 && (
                      <span className="mr-auto bg-red-500 text-white text-[10px] rounded-full w-5 h-5 flex items-center justify-center font-bold shrink-0">
                        {openTicketsCount > 9 ? "9+" : openTicketsCount}
                      </span>
                    )}
                  </button>

                  <div className="border-t border-white/5 pt-1">
                    <LangToggle />
                    <ThemeToggle />
                  </div>

                  <div className="border-t border-white/5 pt-1">
                    <div className="px-1">
                      <UsernameSetup />
                    </div>
                    <div className="px-3 py-1">
                      <SignOutButton />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </header>

      <main className="flex-1 bg-[#0a0a0f]">
        {page === "store" && <StoreFront />}
        {page === "orders" && <MyOrders />}
        {page === "admin" && isAdmin && <AdminPanel />}
      </main>

      <footer className="border-t border-white/5 py-4 text-center text-xs text-white/20">
        © 2025 {siteNameDisplay} — {t("جميع الحقوق محفوظة", "All Rights Reserved")}
      </footer>

      {showLinkedAccounts && <LinkedAccounts onClose={() => setShowLinkedAccounts(false)} />}
      {showSupport && <SupportChat onClose={() => setShowSupport(false)} />}
    </div>
  );
}

function NavBtn({ children, active, onClick }: { children: React.ReactNode; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1 px-3 md:px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
        active
          ? "bg-violet-600 text-white shadow-lg shadow-violet-500/30"
          : "text-white/50 hover:text-white hover:bg-white/5"
      }`}
    >
      {children}
    </button>
  );
}
