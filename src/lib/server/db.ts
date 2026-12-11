import { Pool } from "pg";
import type { StudentUser } from "@/types/prompt";

export interface StudentUserRow {
  id: string;
  email: string;
  full_name: string;
  program: string | null;
  created_at: Date;
}

export function toStudentUser(row: StudentUserRow): StudentUser {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    program: row.program ?? undefined,
    createdAt: row.created_at.toISOString(),
  };
}

declare global {
  var __revouPgPool: Pool | undefined;
  var __revouAuthTableReady: Promise<void> | undefined;
}

function createPgPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  return new Pool({
    connectionString,
    ssl: connectionString.includes("localhost")
      ? false
      : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
}

export function getPool(): Pool {
  if (!globalThis.__revouPgPool) {
    globalThis.__revouPgPool = createPgPool();
  }
  return globalThis.__revouPgPool;
}

export async function ensureStudentUsersTable(): Promise<void> {
  if (!globalThis.__revouAuthTableReady) {
    const pool = getPool();
    globalThis.__revouAuthTableReady = pool
      .query(`
        CREATE TABLE IF NOT EXISTS public.student_users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          full_name TEXT NOT NULL DEFAULT '',
          program TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_student_users_email ON public.student_users (email);
      `)
      .then(() => undefined)
      .catch((err) => {
        globalThis.__revouAuthTableReady = undefined;
        throw err;
      });
  }

  return globalThis.__revouAuthTableReady;
}
