-- tester_kin Phase 1 schema (SYSTEM_DESIGN.md §4.1)

CREATE TABLE IF NOT EXISTS application (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  seed_urls   TEXT[] NOT NULL DEFAULT '{}',
  status     TEXT NOT NULL DEFAULT 'draft',
  config     JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS crawl_run (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES application(id) ON DELETE CASCADE,
  started_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at    TIMESTAMPTZ,
  urls_count     INT
);

CREATE TABLE IF NOT EXISTS url (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES application(id) ON DELETE CASCADE,
  url            TEXT NOT NULL,
  status_code    INT,
  content_hash   TEXT,
  crawled_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS page_object (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES application(id) ON DELETE CASCADE,
  url_id         UUID REFERENCES url(id) ON DELETE SET NULL,
  definition     JSONB NOT NULL,
  content_hash   TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS module_map (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES application(id) ON DELETE CASCADE,
  definition     JSONB NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS test_case (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES application(id) ON DELETE CASCADE,
  module_map_id  UUID REFERENCES module_map(id) ON DELETE SET NULL,
  definition     JSONB NOT NULL,
  priority       TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS test_script (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES application(id) ON DELETE CASCADE,
  test_case_ids  UUID[] NOT NULL DEFAULT '{}',
  file_path      TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS test_run (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES application(id) ON DELETE CASCADE,
  script_path    TEXT,
  status         TEXT NOT NULL,
  report_path    TEXT,
  started_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at    TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS cache_entry (
  cache_key  TEXT NOT NULL PRIMARY KEY,
  kind       TEXT NOT NULL,
  payload    JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS job (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES application(id) ON DELETE CASCADE,
  status         TEXT NOT NULL DEFAULT 'pending',
  current_step   TEXT,
  error_message  TEXT,
  started_at     TIMESTAMPTZ,
  finished_at    TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_url_application ON url(application_id);
CREATE INDEX IF NOT EXISTS idx_page_object_application ON page_object(application_id);
CREATE INDEX IF NOT EXISTS idx_page_object_content_hash ON page_object(content_hash);
CREATE INDEX IF NOT EXISTS idx_test_case_application ON test_case(application_id);
CREATE INDEX IF NOT EXISTS idx_job_application ON job(application_id);
CREATE INDEX IF NOT EXISTS idx_job_status ON job(status);
