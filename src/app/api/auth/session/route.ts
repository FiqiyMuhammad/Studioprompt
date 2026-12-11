import { NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import {
  ensureStudentUsersTable,
  getPool,
  StudentUserRow,
  toStudentUser,
} from "@/lib/server/db";

export async function GET() {
  try {
    const sessionUser = await getSessionUserFromCookies();
    if (!sessionUser) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    await ensureStudentUsersTable();
    const pool = getPool();
    const res = await pool.query<StudentUserRow>(
      `SELECT id, email, full_name, program, created_at
       FROM public.student_users
       WHERE id = $1
       LIMIT 1`,
      [sessionUser.id]
    );

    const row = res.rows[0];
    if (!row) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    return NextResponse.json({ user: toStudentUser(row) }, { status: 200 });
  } catch (err) {
    console.error("[auth/session] error:", err);
    return NextResponse.json({ user: null }, { status: 200 });
  }
}
