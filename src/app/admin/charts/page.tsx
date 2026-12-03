import { redirect } from "next/navigation";

// Old chart editor — replaced by Admin → Game Results → Monthly chart editor.
export default function AdminChartsPage() {
  redirect("/admin/results");
}
