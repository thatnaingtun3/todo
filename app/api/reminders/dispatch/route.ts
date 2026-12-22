import { connection } from "next/server";
import { getPool } from "@/lib/db";

type DueRow = {
  id: string;
  title: string;
  notes: string;
  dueAt: string | Date;
  remindPhone: string;
};

function twilioConfig() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_PHONE;
  if (!sid || !token || !from) return null;
  return { sid, token, from };
}

async function sendSms(
  config: { sid: string; token: string; from: string },
  to: string,
  body: string
): Promise<boolean> {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(config.sid)}/Messages.json`;
  const auth = Buffer.from(`${config.sid}:${config.token}`).toString("base64");
  const params = new URLSearchParams({ To: to, From: config.from, Body: body });
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });
  if (!res.ok) {
    console.error("Twilio send failed", res.status, await res.text());
  }
  return res.ok;
}

async function dispatch() {
  const pool = getPool();
  const { rows } = await pool.query<DueRow>(
    `SELECT id, title, notes, due_at AS "dueAt", remind_phone AS "remindPhone"
     FROM todos
     WHERE done = false
       AND remind_phone IS NOT NULL
       AND due_at IS NOT NULL
       AND due_at <= now()
       AND reminder_sent_at IS NULL
     ORDER BY due_at ASC
     LIMIT 20`
  );

  const config = twilioConfig();
  if (!config) {
    return Response.json({ configured: false, due: rows.length, sent: 0 });
  }

  let sent = 0;
  for (const row of rows) {
    const due = new Date(row.dueAt);
    const timeText = Number.isNaN(due.getTime())
      ? ""
      : ` (${due.toLocaleString("en-US", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" })} UTC)`;
    const message = `Reminder: ${row.title}${timeText}`;
    try {
      if (await sendSms(config, row.remindPhone, message)) {
        await pool.query(
          `UPDATE todos SET reminder_sent_at = now() WHERE id = $1`,
          [row.id]
        );
        sent += 1;
      }
    } catch (error) {
      console.error("Reminder dispatch failed", row.id, error);
    }
  }

  return Response.json({ configured: true, due: rows.length, sent });
}

export async function GET() {
  await connection();
  try {
    return await dispatch();
  } catch (error) {
    console.error("GET /api/reminders/dispatch failed", error);
    return Response.json({ error: "Failed to dispatch reminders" }, { status: 500 });
  }
}

export async function POST() {
  await connection();
  try {
    return await dispatch();
  } catch (error) {
    console.error("POST /api/reminders/dispatch failed", error);
    return Response.json({ error: "Failed to dispatch reminders" }, { status: 500 });
  }
}
