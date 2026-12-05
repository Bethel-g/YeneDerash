import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSessionToken, setStaffSessionCookie } from "@/lib/staff-auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    if (!email || !password) {
      return NextResponse.json({ ok: false, message: "Email and password are required." }, { status: 400 });
    }

    const user = await prisma.staffUser.findUnique({
      where: { email },
      include: { institution: true },
    });
    if (!user || !user.active || !user.institution.active) {
      return NextResponse.json({ ok: false, message: "Invalid credentials." }, { status: 401 });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ ok: false, message: "Invalid credentials." }, { status: 401 });
    }

    const token = createSessionToken({ uid: user.id, email: user.email });
    await setStaffSessionCookie(token);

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
  } catch (err) {
    console.error("POST /api/staff/login error", err);
    return NextResponse.json({ ok: false, message: "Login failed." }, { status: 500 });
  }
}
