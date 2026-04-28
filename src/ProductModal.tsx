import { useState, useRef } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { toast } from "sonner";
import { useLang } from "./LanguageContext";

type PaymentMethod = "iban" | "knet" | "applepay" | "paypal";

const METHOD_INFO: Record<PaymentMethod, { icon: string; label: string }> = {
  iban: { icon: "🏦", label: "Bank Transfer" },
  knet: { icon: "💳", label: "K-Net" },
  applepay: { icon: "🍎", label: "Apple Pay" },
  paypal: { icon: "🅿️", label: "PayPal" },
};

export default function ProductModal({ productId, onClose }: { productId: Id<"products">; onClose: () => void }) {
  const { t, isRTL } = useLang();
  const product = useQuery(api.products.getById, { productId });
  const purchaseStatus = useQuery(api.orders.hasPurchased, { productId });
  const myOrder = useQuery(api.orders.getMyOrder, { productId });
  const downloadUrl = useQuery(api.orders.getDownloadUrl, { productId });
  const paymentMethods = useQuery(api.paymentSettings.getPaymentMethods);
  const myProfile = useQuery(api.admin.getMyProfile);
  const updateLinked = useMutation(api.admin.updateLinkedAccounts);
  const purchase = useMutation(api.orders.purchase);
  const generateProofUrl = useMutation(api.orders.generateProofUploadUrl);
  const uploadProof = useMutation(api.orders.uploadPaymentProof);

  const [step, setStep] = useState<"info" | "verify_accounts" | "choose_method" | "payment">("info");
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<Id<"orders"> | null>(null);
  const proofRef = useRef<HTMLInputElement | null>(null);

  // Account verification fields
  const [discordUsername, setDiscordUsername] = useState("");
  const [discordId, setDiscordId] = useState("");
  const [fivemName, setFivemName] = useState("");
  const [savingAccounts, setSavingAccounts] = useState(false);
  const [accountsInitialized, setAccountsInitialized] = useState(false);

  if (myProfile && !accountsInitialized) {
    setDiscordUsername(myProfile.discordUsername ?? "");
    setDiscordId(myProfile.discordId ?? "");
    setFivemName(myProfile.fivemName ?? "");
    setAccountsInitialized(true);
  }

  const hasPurchased = purchaseStatus === "completed";
  const isPending = purchaseStatus === "pending";
  const isRejected = purchaseStatus === "rejected";
  const enabledMethods = (paymentMethods ?? []).filter((m: any) => m.isEnabled);

  async function handleSaveAccounts() {
    setSavingAccounts(true);
    try {
      await updateLinked({
        discordId: discordId.trim() || undefined,
        discordUsername: discordUsername.trim() || undefined,
        fivemName: fivemName.trim() || undefined,
      });
      setStep("choose_method");
    } catch (e: any) {
      toast.error(e.message || t("حدث خطأ", "An error occurred"));
    } finally {
      setSavingAccounts(false);
    }
  }

  async function handleFreeGet() {
    try {
      await purchase({ productId });
      toast.success(t("تم الحصول على المنتج مجاناً! 🎉", "Product obtained for free! 🎉"));
    } catch (e: any) {
      toast.error(e.message || t("حدث خطأ", "An error occurred"));
    }
  }

  async function handleSelectMethod(method: PaymentMethod) {
    setSelectedMethod(method);
    try {
      const orderId = await purchase({ productId, paymentMethod: method });
      if (orderId) setCurrentOrderId(orderId);
      setStep("payment");
    } catch (e: any) {
      if (e.message?.includes("Already purchased")) {
        if (myOrder) setCurrentOrderId(myOrder._id);
        setStep("payment");
      } else {
        toast.error(e.message || t("حدث خطأ", "An error occurred"));
      }
    }
  }

  async function handleUploadProof() {
    if (!proofFile || !currentOrderId) return;
    setUploading(true);
    try {
      const url = await generateProofUrl();
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": proofFile.type }, body: proofFile });
      const { storageId } = await res.json();
      await uploadProof({ orderId: currentOrderId, proofStorageId: storageId });
      toast.success(t("تم رفع الإيصال ✅ سيتم مراجعة طلبك قريباً", "Receipt uploaded ✅ Your order will be reviewed shortly"));
      setProofFile(null);
    } catch {
      toast.error(t("فشل رفع الإيصال", "Failed to upload receipt"));
    } finally {
      setUploading(false);
    }
  }

  function handleBackStep() {
    if (step === "payment") setStep("choose_method");
    else if (step === "choose_method") setStep("verify_accounts");
    else if (step === "verify_accounts") setStep("info");
  }

  if (!product) {
    return (
      <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
        <div className="bg-[#0f0f1a] rounded-2xl p-8 border border-white/10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500 mx-auto"></div>
        </div>
      </div>
    );
  }

  const methodDetails = paymentMethods?.find((m: any) => m.method === selectedMethod);

  // Step indicator
  const steps = [
    { key: "info", label: t("المنتج", "Product"), icon: "📦" },
    { key: "verify_accounts", label: t("حساباتك", "Accounts"), icon: "🔗" },
    { key: "choose_method", label: t("الدفع", "Payment"), icon: "💳" },
    { key: "payment", label: t("التأكيد", "Confirm"), icon: "✅" },
  ];
  const stepIndex = steps.findIndex(s => s.key === step);

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-[#0f0f1a] rounded-2xl max-w-lg w-full shadow-2xl shadow-black/50 border border-white/10 overflow-hidden max-h-[90vh] overflow-y-auto" dir={isRTL ? "rtl" : "ltr"}>
        {/* Image */}
        <div className="h-48 bg-gradient-to-br from-violet-900/30 to-indigo-900/30 flex items-center justify-center overflow-hidden relative flex-shrink-0">
          {product.previewImageUrl ? (
            <img src={product.previewImageUrl} alt={product.title} className="w-full h-full object-cover" />
          ) : (
            <span className="text-7xl opacity-20">📁</span>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f0f1a]/60 to-transparent" />
          <button onClick={onClose} className="absolute top-3 left-3 w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center text-white/70 hover:text-white transition-colors border border-white/10">✕</button>
          {step !== "info" && (
            <button onClick={handleBackStep} className="absolute top-3 right-3 w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center text-white/70 hover:text-white transition-colors border border-white/10 text-sm">←</button>
          )}
        </div>

        {/* Step Progress (only for paid products during purchase flow) */}
        {step !== "info" && product.price > 0 && (
          <div className="px-6 pt-4 pb-0">
            <div className="flex items-center justify-between">
              {steps.slice(1).map((s, i) => {
                const idx = i + 1;
                const isActive = stepIndex === idx;
                const isDone = stepIndex > idx;
                return (
                  <div key={s.key} className="flex items-center flex-1">
                    <div className={`flex flex-col items-center gap-1 flex-shrink-0 ${i > 0 ? "" : ""}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                        isDone ? "bg-emerald-500 text-white" :
                        isActive ? "bg-violet-600 text-white ring-2 ring-violet-400/40" :
                        "bg-white/10 text-white/30"
                      }`}>
                        {isDone ? "✓" : s.icon}
                      </div>
                      <span className={`text-[10px] font-semibold ${isActive ? "text-violet-400" : isDone ? "text-emerald-400" : "text-white/20"}`}>
                        {s.label}
                      </span>
                    </div>
                    {i < 2 && (
                      <div className={`flex-1 h-0.5 mx-1 mb-4 rounded-full transition-all ${stepIndex > idx ? "bg-emerald-500" : "bg-white/10"}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="p-6">
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs bg-violet-500/10 text-violet-400 border border-violet-500/20 px-3 py-1 rounded-full font-medium">{product.category}</span>
            <span className="text-xs text-white/30">⬇️ {product.downloadCount}</span>
          </div>
          <h2 className="text-xl font-bold text-white mb-1">{product.title}</h2>

          {/* ── STEP: INFO ── */}
          {step === "info" && (
            <>
              <p className="text-white/40 mb-4 leading-relaxed text-sm">{product.description}</p>
              {product.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {product.tags.map((tag: string) => (
                    <span key={tag} className="text-xs bg-white/5 text-white/30 px-2 py-1 rounded-full">#{tag}</span>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between mb-5">
                <span className="text-3xl font-bold text-violet-400">
                  {product.price === 0 ? t("مجاني", "Free") : `$${product.price}`}
                </span>
              </div>

              {hasPurchased ? (
                <a href={downloadUrl || "#"} download target="_blank" rel="noopener noreferrer"
                  className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-white transition-colors ${downloadUrl ? "bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-500/20" : "bg-white/10 cursor-not-allowed"}`}>
                  ⬇️ {t("تحميل الملف", "Download File")}
                </a>
              ) : isPending ? (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-center">
                  <p className="text-amber-400 font-semibold">⏳ {t("الطلب قيد المراجعة", "Order Under Review")}</p>
                  <p className="text-amber-400/60 text-sm mt-1">{t("سيتم تفعيل التحميل بعد التحقق من الدفع", "Download will be activated after payment verification")}</p>
                </div>
              ) : isRejected ? (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-center">
                  <p className="text-red-400 font-semibold">❌ {t("تم رفض الطلب", "Order Rejected")}</p>
                  <p className="text-red-400/60 text-sm mt-1 mb-3">{t("يمكنك المحاولة مجدداً بطريقة دفع مختلفة", "You can try again with a different payment method")}</p>
                  <button onClick={() => setStep("verify_accounts")} className="w-full py-2.5 rounded-xl font-semibold text-white bg-violet-600 hover:bg-violet-500 transition-colors text-sm">
                    🔄 {t("إعادة المحاولة", "Try Again")}
                  </button>
                </div>
              ) : product.price === 0 ? (
                <button onClick={handleFreeGet} className="w-full py-3 rounded-xl font-semibold text-white bg-violet-600 hover:bg-violet-500 transition-all shadow-lg shadow-violet-500/20">
                  {t("احصل مجاناً 🎁", "Get for Free 🎁")}
                </button>
              ) : (
                <button onClick={() => setStep("verify_accounts")} className="w-full py-3 rounded-xl font-semibold text-white bg-violet-600 hover:bg-violet-500 transition-all shadow-lg shadow-violet-500/20">
                  {t(`اشترِ بـ $${product.price} 💳`, `Buy for $${product.price} 💳`)}
                </button>
              )}
            </>
          )}

          {/* ── STEP: VERIFY ACCOUNTS ── */}
          {step === "verify_accounts" && (
            <div className="mt-2 space-y-4">
              <div className="bg-violet-500/10 border border-violet-500/20 rounded-xl p-3 flex items-start gap-3">
                <span className="text-xl mt-0.5">🔗</span>
                <div>
                  <p className="text-violet-300 font-bold text-sm">{t("تحقق من حساباتك", "Verify Your Accounts")}</p>
                  <p className="text-violet-300/60 text-xs mt-0.5">{t("أدخل معلومات حساباتك لإتمام الشراء", "Enter your account info to complete the purchase")}</p>
                </div>
              </div>

              {/* Discord */}
              <div className="bg-[#5865F2]/10 border border-[#5865F2]/20 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">🎮</span>
                  <p className="font-bold text-white/80 text-sm">Discord</p>
                  {(myProfile?.discordUsername || myProfile?.discordId) && (
                    <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">✓ {t("مرتبط", "Linked")}</span>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white/40 mb-1">{t("اسم المستخدم في Discord", "Discord Username")}</label>
                  <input
                    value={discordUsername}
                    onChange={(e) => setDiscordUsername(e.target.value)}
                    placeholder="مثال: username#1234"
                    className={`w-full px-3 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/20 focus:border-[#5865F2]/50 outline-none text-sm ${isRTL ? "text-right" : "text-left"}`}
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white/40 mb-1">{t("Discord ID (اختياري)", "Discord ID (optional)")}</label>
                  <input
                    value={discordId}
                    onChange={(e) => setDiscordId(e.target.value)}
                    placeholder="مثال: 123456789012345678"
                    className={`w-full px-3 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/20 focus:border-[#5865F2]/50 outline-none text-sm ${isRTL ? "text-right" : "text-left"}`}
                    dir="ltr"
                  />
                </div>
              </div>

              {/* FiveM */}
              <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">🎮</span>
                  <p className="font-bold text-white/80 text-sm">FiveM Nickname</p>
                  {myProfile?.fivemName && (
                    <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">✓ {t("مرتبط", "Linked")}</span>
                  )}
                </div>
                <input
                  value={fivemName}
                  onChange={(e) => setFivemName(e.target.value)}
                  placeholder={t("اسمك في FiveM", "Your FiveM name")}
                  className={`w-full px-3 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/20 focus:border-orange-500/50 outline-none text-sm ${isRTL ? "text-right" : "text-left"}`}
                  dir="ltr"
                />
              </div>

              <button
                onClick={handleSaveAccounts}
                disabled={savingAccounts || (!discordUsername.trim() && !fivemName.trim())}
                className="w-full py-3 rounded-xl font-bold text-white bg-violet-600 hover:bg-violet-500 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50 text-sm"
              >
                {savingAccounts
                  ? t("⏳ جاري الحفظ...", "⏳ Saving...")
                  : t("التالي: اختيار طريقة الدفع ←", "Next: Choose Payment →")}
              </button>
              <p className="text-xs text-white/20 text-center">
                {t("* يجب إدخال Discord أو FiveM على الأقل", "* At least Discord or FiveM is required")}
              </p>
            </div>
          )}

          {/* ── STEP: CHOOSE METHOD ── */}
          {step === "choose_method" && (
            <div className="mt-3">
              <p className="text-sm font-semibold text-white/60 mb-4">{t("اختر طريقة الدفع:", "Choose payment method:")}</p>
              {enabledMethods.length === 0 ? (
                <div className="text-center py-6 text-white/30 text-sm">{t("لا توجد طرق دفع متاحة، تواصل مع الإدارة", "No payment methods available, contact admin")}</div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {enabledMethods.map((m: any) => {
                    const info = METHOD_INFO[m.method as PaymentMethod] ?? { icon: "💰", label: m.label };
                    const methodStyles: Record<string, string> = {
                      applepay: "bg-black/40 border-white/20 hover:border-white/40",
                      paypal: "bg-[#0070ba]/10 border-[#0070ba]/30 hover:border-[#0070ba]/60",
                      knet: "bg-emerald-500/10 border-emerald-500/20 hover:border-emerald-500/50",
                      iban: "bg-blue-500/10 border-blue-500/20 hover:border-blue-500/50",
                    };
                    return (
                      <button key={m.method} onClick={() => handleSelectMethod(m.method as PaymentMethod)}
                        className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all ${methodStyles[m.method] ?? "border-white/10 bg-white/5 hover:border-violet-500/40 hover:bg-violet-500/10"}`}>
                        <span className="text-3xl">{info.icon}</span>
                        <span className="text-sm font-bold text-white/80">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="text-xs text-white/30 text-center mt-4">
                {t("المبلغ:", "Amount:")} <span className="font-bold text-violet-400">${product.price}</span>
              </p>
            </div>
          )}

          {/* ── STEP: PAYMENT ── */}
          {step === "payment" && selectedMethod && (
            <PaymentStep method={selectedMethod} amount={product.price} methodDetails={methodDetails}
              proofRef={proofRef} proofFile={proofFile} setProofFile={setProofFile}
              uploading={uploading} onUpload={handleUploadProof} hasOrderId={!!currentOrderId} />
          )}
        </div>
      </div>
    </div>
  );
}

function PaymentStep({ method, amount, methodDetails, proofRef, proofFile, setProofFile, uploading, onUpload, hasOrderId }: {
  method: PaymentMethod; amount: number; methodDetails: any;
  proofRef: React.RefObject<HTMLInputElement | null>; proofFile: File | null;
  setProofFile: (f: File | null) => void; uploading: boolean; onUpload: () => void; hasOrderId: boolean;
}) {
  const { t } = useLang();
  const details = methodDetails?.details || "";
  const boxCls = "bg-white/5 border border-white/10 rounded-xl p-4 mt-3 space-y-3";
  const titleCls = "font-bold text-white/80 mb-3 text-sm";

  if (method === "iban") {
    return (
      <div className="space-y-3 mt-3">
        <div className={boxCls}>
          <h3 className={titleCls}>🏦 {t("تعليمات التحويل البنكي", "Bank Transfer Instructions")}</h3>
          <div className="space-y-2 text-sm">
            <Row label={t("البنك", "Bank")} value="Boubyan Bank" />
            <Row label={t("المبلغ", "Amount")} value={`$${amount}`} bold />
            <CopyRow label="IBAN" value={details || "KW74BBYN0000000000000747789001"} />
            <CopyRow label="SWIFT" value="BBYNKWKW" />
          </div>
        </div>
        <ProofUpload proofRef={proofRef} proofFile={proofFile} setProofFile={setProofFile} uploading={uploading} onUpload={onUpload} />
      </div>
    );
  }

  if (method === "applepay") {
    return (
      <div className="space-y-3 mt-3">
        <div className="bg-black/40 border border-white/10 rounded-xl p-4 space-y-3">
          <h3 className={titleCls}>🍎 Apple Pay</h3>
          <p className="text-white/40 text-sm">{t("المبلغ:", "Amount:")} <span className="font-bold text-violet-400">${amount}</span></p>
          {details ? (
            <a href={details.startsWith("http") ? details : `https://${details}`} target="_blank" rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 py-3 bg-white text-black rounded-xl font-bold transition-colors hover:bg-gray-100 shadow-lg">
              🍎 {t("ادفع بـ Apple Pay", "Pay with Apple Pay")}
            </a>
          ) : (
            <div className="text-center py-3 text-white/30 text-sm bg-white/5 rounded-xl">{t("تواصل مع الإدارة للحصول على رابط الدفع", "Contact admin for payment link")}</div>
          )}
        </div>
        <ProofUpload proofRef={proofRef} proofFile={proofFile} setProofFile={setProofFile} uploading={uploading} onUpload={onUpload} label={t("📎 ارفع لقطة شاشة الدفع", "📎 Upload payment screenshot")} />
      </div>
    );
  }

  if (method === "paypal") {
    return (
      <div className="space-y-3 mt-3">
        <div className="bg-[#0070ba]/10 border border-[#0070ba]/30 rounded-xl p-4 space-y-3">
          <h3 className={titleCls}>🅿️ PayPal</h3>
          <p className="text-white/40 text-sm">{t("المبلغ:", "Amount:")} <span className="font-bold text-violet-400">${amount}</span></p>
          {details ? (
            <a href={details.startsWith("http") ? details : `https://paypal.me/${details}`} target="_blank" rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 py-3 bg-[#0070ba] hover:bg-[#005ea6] text-white rounded-xl font-bold transition-colors shadow-lg">
              🅿️ {t("ادفع بـ PayPal", "Pay with PayPal")}
            </a>
          ) : (
            <div className="text-center py-3 text-white/30 text-sm bg-white/5 rounded-xl">{t("تواصل مع الإدارة للحصول على رابط الدفع", "Contact admin for payment link")}</div>
          )}
        </div>
        <ProofUpload proofRef={proofRef} proofFile={proofFile} setProofFile={setProofFile} uploading={uploading} onUpload={onUpload} label={t("📎 ارفع لقطة شاشة الدفع", "📎 Upload payment screenshot")} />
      </div>
    );
  }

  if (method === "knet") {
    return (
      <div className="space-y-3 mt-3">
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 space-y-3">
          <h3 className={titleCls}>💳 K-Net</h3>
          <p className="text-white/40 text-sm">{t("المبلغ:", "Amount:")} <span className="font-bold text-violet-400">${amount}</span></p>
          {details ? (
            <a href={details.startsWith("http") ? details : `https://${details}`} target="_blank" rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold transition-colors shadow-lg">
              💳 {t("ادفع بـ K-Net", "Pay with K-Net")}
            </a>
          ) : (
            <div className="text-center py-3 text-white/30 text-sm bg-white/5 rounded-xl">{t("تواصل مع الإدارة للحصول على رابط الدفع", "Contact admin for payment link")}</div>
          )}
        </div>
        <ProofUpload proofRef={proofRef} proofFile={proofFile} setProofFile={setProofFile} uploading={uploading} onUpload={onUpload} label={t("📎 ارفع لقطة شاشة الدفع", "📎 Upload payment screenshot")} />
      </div>
    );
  }

  return null;
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-white/40 font-medium">{label}:</span>
      <span className={`text-white/70 ${bold ? "font-bold" : ""}`}>{value}</span>
    </div>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const { t } = useLang();
  return (
    <div>
      <p className="text-white/40 font-medium mb-1">{label}:</p>
      <div className="flex items-center gap-2">
        <code className="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white/60 break-all">{value}</code>
        <button onClick={() => { navigator.clipboard.writeText(value); toast.success(t("تم النسخ!", "Copied!")); }}
          className="px-2 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-xs transition-colors">📋</button>
      </div>
    </div>
  );
}

function ProofUpload({ proofRef, proofFile, setProofFile, uploading, onUpload, label }: {
  proofRef: React.RefObject<HTMLInputElement | null>; proofFile: File | null;
  setProofFile: (f: File | null) => void; uploading: boolean; onUpload: () => void; label?: string;
}) {
  const { t } = useLang();
  const defaultLabel = t("📎 ارفع إيصال الدفع", "📎 Upload Payment Receipt");
  return (
    <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
      <p className="text-amber-400/80 text-sm font-semibold mb-3">{label ?? defaultLabel}</p>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => proofRef.current?.click()}
          className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 rounded-xl text-sm font-medium transition-colors">
          {proofFile ? t("تغيير الإيصال", "Change Receipt") : t("اختر صورة", "Choose Image")}
        </button>
        {proofFile && <span className="text-emerald-400 text-sm truncate max-w-[140px]">✅ {proofFile.name}</span>}
      </div>
      <input ref={proofRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setProofFile(e.target.files?.[0] ?? null)} />
      {proofFile && (
        <button onClick={onUpload} disabled={uploading}
          className="mt-3 w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-white rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 shadow-lg shadow-amber-500/20">
          {uploading ? t("جاري الرفع...", "Uploading...") : t("إرسال الإيصال", "Send Receipt")}
        </button>
      )}
      <p className="text-xs text-amber-400/40 mt-2 text-center">{t("سيتم مراجعة طلبك خلال 24 ساعة", "Your order will be reviewed within 24 hours")}</p>
    </div>
  );
}
