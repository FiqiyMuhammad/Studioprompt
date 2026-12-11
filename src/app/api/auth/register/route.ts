import { NextResponse } from "next/server";
import {
  ensureStudentUsersTable,
  getPool,
  StudentUserRow,
  toStudentUser,
} from "@/lib/server/db";
import { hashPassword, isValidEmail } from "@/lib/server/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      fullName?: string;
      program?: string;
    };

    const normalizedEmail = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!isValidEmail(normalizedEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    await ensureStudentUsersTable();
    const pool = getPool();

    const existing = await pool.query<{ id: string }>(
      "SELECT id FROM public.student_users WHERE email = $1 LIMIT 1",
      [normalizedEmail]
    );

    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: "This email is already registered. Please sign in." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const fullName = (body.fullName ?? "").trim();
    const program = body.program?.trim() || null;

    const inserted = await pool.query<StudentUserRow>(
      `INSERT INTO public.student_users (email, password_hash, full_name, program)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, full_name, program, created_at`,
      [normalizedEmail, passwordHash, fullName, program]
    );

    const user = toStudentUser(inserted.rows[0]);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("[auth/register] error:", err);
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
