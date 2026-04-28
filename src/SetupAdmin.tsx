import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { toast } from "sonner";

export default function SetupAdmin() {
  const makeMeAdmin = useMutation(api.admin.makeMeAdmin);
  const isAdmin = useQuery(api.admin.isAdmin);

  async function handleSetup() {
    try {
      await makeMeAdmin();
      toast.success("تم تعيينك كمدير! 🎉");
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  if (isAdmin) return null;

  return (
    <button
      onClick={handleSetup}
      className="text-xs text-gray-300 hover:text-gray-500 transition-colors"
    >
      إعداد المدير
    </button>
  );
}
