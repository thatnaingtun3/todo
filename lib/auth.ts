import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { getPool } from "./db";
import { neonAuth } from "./neon-auth";

const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: string,
  keylen: number
) => Promise<Buffer>;

export const SESSION_COOKIE = "todo_session";
const SESSION_DAYS = 30;

export type AuthUser = { id: string; email: string; name: string };

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scrypt(password, salt, 64)).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  if (expected.length === 0) return false;
  const actual = await scrypt(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await getPool().query(
    `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
    [hashToken(token), userId, expires]
  );
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

/**
 * Returns the local users row for a Neon Auth user. The row is created on
 * first sign-in so todos keep a uuid owner while Neon Auth owns passwords.
 */
async function linkNeonUser(email: string, name: string): Promise<AuthUser> {
  const { rows } = await getPool().query<AuthUser>(
    `INSERT INTO users (email, name, password_hash)
     VALUES (lower($1), $2, '')
     ON CONFLICT (email) DO UPDATE SET email = users.email
     RETURNING id, email, name`,
    [email, name || ""]
  );
  return rows[0];
}

export async function getSessionUser(): Promise<AuthUser | null> {
  // Neon Auth (Managed Better Auth) session first.
  try {
    const { data } = await neonAuth.getSession();
    if (data?.user?.email) {
      return await linkNeonUser(data.user.email, data.user.name ?? "");
    }
  } catch (error) {
    console.error("Neon Auth session check failed", error);
  }

  // Fallback: existing local session cookie.
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const { rows } = await getPool().query<AuthUser>(
    `SELECT u.id, u.email, u.name
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)]
  );
  return rows[0] ?? null;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await getPool().query(`DELETE FROM sessions WHERE token_hash = $1`, [
      hashToken(token),
    ]);
  }
  store.delete(SESSION_COOKIE);
}
