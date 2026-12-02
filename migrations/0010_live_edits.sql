-- On-page edits by the owner (worker/live.ts). Each row is one content field
-- (a repository file and a YAML path in it) with its new text, or for a
-- picture the R2 key of the uploaded image (under cms/ in BACKUPS). Pages
-- show these at once; "Publish" commits them to GitHub and sets
-- published_sha, and the rows are deleted once the live build includes that
-- commit (worker/cms.ts, cmsDeploy). Site text only: no visitor data.
CREATE TABLE live_edits (
  file TEXT NOT NULL,
  path TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('text', 'image')),
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  published_sha TEXT,
  PRIMARY KEY (file, path)
);
