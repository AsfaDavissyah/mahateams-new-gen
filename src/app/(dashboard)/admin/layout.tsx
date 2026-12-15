import { requireAnyRole } from "@/lib/auth/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAnyRole(["ADMIN", "SUPER_ADMIN"]);
  return children;
}
