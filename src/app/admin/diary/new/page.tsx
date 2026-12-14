import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DiaryEditor } from "@/components/admin/DiaryEditor";
import { getAdminCookieName, verifyAdminSessionCookieValue } from "@/lib/admin-auth";

export const runtime = "nodejs";

export default async function NewDiaryPage() {
  const cookie = (await cookies()).get(getAdminCookieName())?.value;
  if (!verifyAdminSessionCookieValue(cookie)) {
    redirect("/admin");
  }

  return <DiaryEditor mode="create" />;
}
