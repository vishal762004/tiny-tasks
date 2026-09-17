-- Create the database once. If it already exists, skip this statement in pgAdmin.
CREATE DATABASE tiny_tasks_prashant;

-- After creating the database, connect to tiny_tasks_prashant and run:

-- PostgreSQL stores priority as a constrained enum so invalid values cannot enter the table.
CREATE TYPE todo_priority AS ENUM ('low', 'medium', 'high');

-- Main task table. Snake_case is used here; the API maps these names to camelCase.
CREATE TABLE IF NOT EXISTS todos (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  priority todo_priority NOT NULL DEFAULT 'medium',
  due_date DATE,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes support the two most common dashboard queries.
CREATE INDEX IF NOT EXISTS idx_todos_completed ON todos(completed);
CREATE INDEX IF NOT EXISTS idx_todos_created_at ON todos(created_at DESC);
