import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staff-auth";

export async function GET() {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  const { user } = session;
  return NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      institution: { id: user.institution.id, name: user.institution.name, type: user.institution.type },
    },
  });
}
