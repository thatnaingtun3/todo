ALTER TABLE todos
  ADD COLUMN IF NOT EXISTS due_at timestamptz,
  ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS priority smallint NOT NULL DEFAULT 0
    CHECK (priority BETWEEN 0 AND 3),
  ADD COLUMN IF NOT EXISTS list_name text NOT NULL DEFAULT 'All Tasks',
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS sort_order double precision NOT NULL DEFAULT 0;

UPDATE todos SET completed_at = created_at WHERE done AND completed_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_todos_due_at ON todos (due_at);
CREATE INDEX IF NOT EXISTS idx_todos_list ON todos (list_name);
