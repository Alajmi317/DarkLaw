import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import ProductModal from "./ProductModal";
import { useLang } from "./LanguageContext";

const CATEGORIES_AR = ["all", "مابات", "سيارات", "سكربتات", "ايتمات", "أخرى"];
const CATEGORIES_EN = ["all", "Maps", "Cars", "Scripts", "Items", "Other"];

const CATEGORY_ICONS: Record<string, string> = {
  all: "✦",
  مابات: "🗺️", Maps: "🗺️",
  سيارات: "🚗", Cars: "🚗",
  سكربتات: "⚙️", Scripts: "⚙️",
  ايتمات: "🎁", Items: "🎁",
  أخرى: "📦", Other: "📦",
  الرواعي: "🐎",
  السيارات: "🚗",
  السكنات: "🏠",
};

// Map EN category display name → AR stored value
const EN_TO_AR: Record<string, string> = {
  Maps: "مابات",
  Cars: "سيارات",
  Scripts: "سكربتات",
  Items: "ايتمات",
  Other: "أخرى",
};
const AR_TO_EN: Record<string, string> = {
  مابات: "Maps",
  سيارات: "Cars",
  سكربتات: "Scripts",
  ايتمات: "Items",
  أخرى: "Other",
};

export default function StoreFront() {
  const { t, isRTL, lang } = useLang();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Id<"products"> | null>(null);
  const [sortBy, setSortBy] = useState<"newest" | "popular" | "price_asc" | "price_desc">("newest");

  const dbCategories = useQuery(api.siteSettings.getCategories) ?? ["السيارات", "الرواعي", "السكنات", "أخرى"];

  // Always query with the stored category value
  const queryCategory = selectedCategory === "all" ? undefined : selectedCategory;

  const products = useQuery(api.products.listPublished, {
    category: queryCategory,
  });

  let filtered = products?.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  filtered = [...filtered].sort((a, b) => {
    if (sortBy === "popular") return b.downloadCount - a.downloadCount;
    if (sortBy === "price_asc") return a.price - b.price;
    if (sortBy === "price_desc") return b.price - a.price;
    return 0;
  });

  const freeCount = filtered.filter((p) => p.price === 0).length;
  const paidCount = filtered.filter((p) => p.price > 0).length;

  const CATEGORIES = ["all", ...dbCategories];

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-violet-900/30 via-[#0a0a0f]/50 to-[#0a0a0f]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-violet-600/15 rounded-full blur-[140px] pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 py-20 text-center" dir={isRTL ? "rtl" : "ltr"}>
          <div className="inline-flex items-center gap-2 bg-violet-500/10 border border-violet-500/20 backdrop-blur-sm px-4 py-1.5 rounded-full text-sm font-medium mb-6 text-violet-300">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
            {t("متجر رقمي متكامل", "Full Digital Store")}
          </div>
          <h1 className="text-5xl md:text-6xl font-black mb-5 leading-tight text-white tracking-tight">
            ⚖️ {t("نوفا ار بي | NOVA RP", "NOVA RP | نوفا ار بي")}
          </h1>
          <p className="text-white/40 text-lg mb-10 max-w-xl mx-auto">
            {t("ملفات رقمية عالية الجودة لتطوير مشاريعك في GTA وأكثر", "High-quality digital files to develop your GTA projects and more")}
          </p>

          {/* Search */}
          <div className="max-w-lg mx-auto relative">
            <input
              type="text"
              placeholder={t("ابحث عن منتج...", "Search for a product...")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white placeholder-white/30 outline-none focus:border-violet-500/50 focus:bg-white/8 transition-all text-base backdrop-blur-sm ${isRTL ? "text-right" : "text-left"}`}
              dir={isRTL ? "rtl" : "ltr"}
            />
            <span className={`absolute ${isRTL ? "left-4" : "right-4"} top-1/2 -translate-y-1/2 text-white/30 text-xl`}>🔍</span>
          </div>

          {products && (
            <div className="flex items-center justify-center gap-4 mt-8 text-sm" dir={isRTL ? "rtl" : "ltr"}>
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full text-white/50">
                <span>📦</span><span>{products.length} {t("منتج", "products")}</span>
              </div>
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full text-white/50">
                <span>🆓</span><span>{freeCount} {t("مجاني", "free")}</span>
              </div>
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full text-white/50">
                <span>💎</span><span>{paidCount} {t("مدفوع", "paid")}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-12">
        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8" dir={isRTL ? "rtl" : "ltr"}>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all border ${
                  selectedCategory === cat
                    ? "bg-violet-600 text-white border-violet-600 shadow-lg shadow-violet-500/30"
                    : "bg-white/5 text-white/50 border-white/10 hover:border-violet-500/40 hover:text-white/80"
                }`}
              >
                <span>{CATEGORY_ICONS[cat] ?? "📁"}</span>
                {cat === "all" ? t("الكل", "All") : cat}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-4 py-2 rounded-xl border border-white/10 text-sm text-white/60 bg-white/5 outline-none focus:border-violet-500/40 cursor-pointer"
            dir={isRTL ? "rtl" : "ltr"}
          >
            <option value="newest" className="bg-[#1a1a2e]">{t("الأحدث", "Newest")}</option>
            <option value="popular" className="bg-[#1a1a2e]">{t("الأكثر تحميلاً", "Most Downloaded")}</option>
            <option value="price_asc" className="bg-[#1a1a2e]">{t("السعر: الأقل أولاً", "Price: Low to High")}</option>
            <option value="price_desc" className="bg-[#1a1a2e]">{t("السعر: الأعلى أولاً", "Price: High to Low")}</option>
          </select>
        </div>

        {search && (
          <p className={`text-sm text-white/30 mb-4 ${isRTL ? "text-right" : "text-left"}`} dir={isRTL ? "rtl" : "ltr"}>
            {t('نتائج البحث عن', 'Search results for')} "<span className="font-semibold text-violet-400">{search}</span>": {filtered.length} {t("منتج", "products")}
          </p>
        )}

        {/* Grid */}
        {products === undefined ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white/5 rounded-2xl border border-white/5 overflow-hidden animate-pulse">
                <div className="h-44 bg-white/5"></div>
                <div className="p-4 space-y-2">
                  <div className="h-3 bg-white/5 rounded w-1/3"></div>
                  <div className="h-4 bg-white/5 rounded w-3/4"></div>
                  <div className="h-3 bg-white/5 rounded w-full"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 text-white/20">
            <p className="text-6xl mb-4">📭</p>
            <p className="text-xl font-semibold text-white/30 mb-2">{t("لا توجد منتجات", "No products found")}</p>
            <p className="text-sm">{t("جرّب تغيير الفئة أو كلمة البحث", "Try changing the category or search term")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((product) => (
              <ProductCard key={product._id} product={product} onOpen={() => setSelectedProduct(product._id)} />
            ))}
          </div>
        )}
      </div>

      {selectedProduct && (
        <ProductModal productId={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
    </div>
  );
}

function ProductCard({ product, onOpen }: { product: any; onOpen: () => void }) {
  const { t, isRTL } = useLang();
  const displayCategory = product.category;

  return (
    <div
      onClick={onOpen}
      className="group bg-[#0f0f1a] rounded-2xl border border-white/5 hover:border-violet-500/30 shadow-sm hover:shadow-xl hover:shadow-violet-500/10 transition-all duration-300 cursor-pointer overflow-hidden"
    >
      <div className="h-44 bg-gradient-to-br from-violet-900/20 to-indigo-900/20 flex items-center justify-center overflow-hidden relative">
        {product.previewImageUrl ? (
          <img src={product.previewImageUrl} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <span className="text-5xl opacity-30">📁</span>
        )}
        <div className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold shadow-lg ${
          product.price === 0 ? "bg-emerald-500 text-white" : "bg-violet-600 text-white"
        }`}>
          {product.price === 0 ? `🆓 ${t("مجاني", "Free")}` : `$${product.price}`}
        </div>
        <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm text-white/70 text-xs px-2 py-1 rounded-full">
          ⬇️ {product.downloadCount}
        </div>
      </div>

      <div className="p-4" dir={isRTL ? "rtl" : "ltr"}>
        <span className="text-xs bg-violet-500/10 text-violet-400 border border-violet-500/20 px-2.5 py-1 rounded-full font-medium">
          {displayCategory}
        </span>
        <h3 className="font-bold text-white mt-2.5 mb-1.5 line-clamp-1 text-base">{product.title}</h3>
        <p className="text-white/40 text-sm line-clamp-2 leading-relaxed mb-3">{product.description}</p>

        {product.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {product.tags.slice(0, 3).map((tag: string) => (
              <span key={tag} className="text-xs text-white/25 bg-white/5 px-2 py-0.5 rounded-full">#{tag}</span>
            ))}
          </div>
        )}

        <button className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-sm font-semibold transition-all mt-1 shadow-lg shadow-violet-500/20 group-hover:shadow-violet-500/40">
          {product.price === 0 ? t("احصل مجاناً 🎁", "Get for Free 🎁") : t("اشترِ الآن 💳", "Buy Now 💳")}
        </button>
      </div>
    </div>
  );
}
