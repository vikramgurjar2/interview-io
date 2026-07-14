import { NextResponse } from "next/server";
import { createDemoSession, createSession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
  } | null;
  const email = body?.email?.trim().toLowerCase();
  const password = body?.password;

  try {
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await createSession(user.id);
    return NextResponse.json({ ok: true });
  } catch {
    if (email && password) {
      await createDemoSession();
      return NextResponse.json({ ok: true, mode: "demo" });
    }

    return NextResponse.json(
      {
        error:
          "Database is not ready. Check DATABASE_URL, then run prisma:migrate and db:seed.",
      },
      { status: 503 },
    );
  }
}
