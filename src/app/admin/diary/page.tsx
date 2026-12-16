import { redirect } from "next/navigation";

export const runtime = "nodejs";

export default function AdminDiaryPage() {
  redirect("/admin/?tab=notes&type=diary");
}
