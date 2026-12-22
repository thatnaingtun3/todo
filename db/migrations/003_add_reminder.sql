ALTER TABLE todos
  ADD COLUMN IF NOT EXISTS remind_phone text,
  ADD COLUMN IF NOT EXISTS reminder_sent_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_todos_due_unsent
  ON todos (due_at)
  WHERE reminder_sent_at IS NULL AND remind_phone IS NOT NULL AND done = false;
