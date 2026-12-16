import { redirect } from "next/navigation";

export const runtime = "nodejs";

export default function NewDiaryPage() {
  redirect("/admin/?tab=notes&type=diary");
}
