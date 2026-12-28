ALTER TABLE ideas ADD COLUMN kind text NOT NULL DEFAULT 'reference',
  ADD COLUMN color text, ADD COLUMN board_order integer NOT NULL DEFAULT 0;
