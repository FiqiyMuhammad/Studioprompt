import { NextResponse } from "next/server";
import {
  ensureStudentUsersTable,
  getPool,
  StudentUserRow,
  toStudentUser,
} from "@/lib/server/db";
import { isValidEmail, setSessionCookie, verifyPassword } from "@/lib/server/auth";

interface DbLoginRow extends StudentUserRow {
  password_hash: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const normalizedEmail = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!isValidEmail(normalizedEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    await ensureStudentUsersTable();
    const pool = getPool();

    const result = await pool.query<DbLoginRow>(
      `SELECT id, email, password_hash, full_name, program, created_at
       FROM public.student_users
       WHERE email = $1
       LIMIT 1`,
      [normalizedEmail]
    );

    const row = result.rows[0];
    if (!row) {
      return NextResponse.json(
        { error: "Account not found. Please create an account in Register." },
        { status: 401 }
      );
    }

    if (!verifyPassword(password, row.password_hash)) {
      return NextResponse.json(
        { error: "Incorrect password." },
        { status: 401 }
      );
    }

    const user = toStudentUser(row);
    await setSessionCookie(user);
    return NextResponse.json({ user }, { status: 200 });
  } catch (err) {
    console.error("[auth/login] error:", err);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
