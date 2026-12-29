CREATE TABLE ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  url text NOT NULL,
  image text,
  title text NOT NULL,
  item text,
  created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX idea_project_url ON ideas(project_id, url);
--> statement-breakpoint
CREATE TABLE project_shares (
  project_id uuid PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
  digest text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL
);
