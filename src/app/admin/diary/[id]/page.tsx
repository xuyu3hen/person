import { redirect } from "next/navigation";

export const runtime = "nodejs";

export default async function EditDiaryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/admin/?tab=notes&type=diary&id=${encodeURIComponent(id)}`);
}
