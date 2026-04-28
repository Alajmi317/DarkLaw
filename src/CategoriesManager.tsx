import { useState } from "react";
import { toast } from "sonner";

export default function CategoriesManager({
  categories,
  setCategories,
}: {
  categories: string[];
  setCategories: (args: { categories: string[] }) => Promise<any>;
}) {
  const [newCat, setNewCat] = useState("");
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [editVal, setEditVal] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleAdd() {
    const trimmed = newCat.trim();
    if (!trimmed || categories.includes(trimmed)) return;
    setSaving(true);
    try {
      await setCategories({ categories: [...categories, trimmed] });
      toast.success("تمت إضافة الفئة ✅");
      setNewCat("");
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(idx: number) {
    const updated = categories.filter((_, i) => i !== idx);
    setSaving(true);
    try {
      await setCategories({ categories: updated });
      toast.success("تم حذف الفئة");
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    } finally {
      setSaving(false);
    }
  }

  async function handleEdit(idx: number) {
    const trimmed = editVal.trim();
    if (!trimmed) return;
    const updated = categories.map((c, i) => (i === idx ? trimmed : c));
    setSaving(true);
    try {
      await setCategories({ categories: updated });
      toast.success("تم تعديل الفئة ✅");
      setEditIdx(null);
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    } finally {
      setSaving(false);
    }
  }

  async function handleMove(idx: number, dir: -1 | 1) {
    const updated = [...categories];
    const target = idx + dir;
    if (target < 0 || target >= updated.length) return;
    [updated[idx], updated[target]] = [updated[target], updated[idx]];
    try {
      await setCategories({ categories: updated });
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ");
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <h3 className="font-black text-gray-900 text-lg mb-1">🗂️ إدارة الفئات</h3>
      <p className="text-gray-400 text-xs mb-5">
        تحكم في فئات المنتجات التي تظهر في المتجر ولوحة الإدارة — إضافة وحذف وتعديل وترتيب
      </p>

      <div className="space-y-2 mb-5">
        {categories.map((cat, idx) => (
          <div
            key={idx}
            className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl border border-gray-100"
          >
            <div className="flex flex-col gap-0.5 flex-shrink-0">
              <button
                onClick={() => handleMove(idx, -1)}
                disabled={idx === 0 || saving}
                className="text-gray-300 hover:text-gray-600 disabled:opacity-20 text-xs px-1 leading-none"
              >
                ▲
              </button>
              <button
                onClick={() => handleMove(idx, 1)}
                disabled={idx === categories.length - 1 || saving}
                className="text-gray-300 hover:text-gray-600 disabled:opacity-20 text-xs px-1 leading-none"
              >
                ▼
              </button>
            </div>

            {editIdx === idx ? (
              <input
                value={editVal}
                onChange={(e) => setEditVal(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-lg border border-indigo-300 text-sm outline-none text-right"
                dir="rtl"
                onKeyDown={(e) => e.key === "Enter" && handleEdit(idx)}
                autoFocus
              />
            ) : (
              <span className="flex-1 text-sm font-semibold text-gray-800 text-right">
                {cat}
              </span>
            )}

            <div className="flex gap-1.5 flex-shrink-0">
              {editIdx === idx ? (
                <>
                  <button
                    onClick={() => handleEdit(idx)}
                    disabled={saving}
                    className="px-3 py-1 bg-indigo-600 text-white rounded-lg text-xs font-bold"
                  >
                    حفظ
                  </button>
                  <button
                    onClick={() => setEditIdx(null)}
                    className="px-3 py-1 bg-gray-200 text-gray-600 rounded-lg text-xs font-bold"
                  >
                    إلغاء
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setEditIdx(idx);
                      setEditVal(cat);
                    }}
                    className="px-3 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg text-xs font-bold"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(idx)}
                    disabled={saving}
                    className="px-3 py-1 bg-red-50 text-red-500 hover:bg-red-100 rounded-lg text-xs font-bold"
                  >
                    🗑️
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {categories.length === 0 && (
          <p className="text-center text-gray-300 py-6 text-sm">
            لا توجد فئات — أضف فئة أدناه
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <input
          value={newCat}
          onChange={(e) => setNewCat(e.target.value)}
          placeholder="اسم الفئة الجديدة..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-400 outline-none text-sm text-right"
          dir="rtl"
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
        />
        <button
          onClick={handleAdd}
          disabled={saving || !newCat.trim()}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm disabled:opacity-50"
        >
          ➕ إضافة
        </button>
      </div>
    </div>
  );
}
