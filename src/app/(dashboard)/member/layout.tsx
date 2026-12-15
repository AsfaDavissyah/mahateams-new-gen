import { requireAnyRole } from "@/lib/auth/auth";

export default async function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAnyRole(["MEMBER", "ADMIN"]);
  return children;
}
