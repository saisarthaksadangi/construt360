ALTER TYPE document_category ADD VALUE IF NOT EXISTS 'PROJECT_DOCUMENT';
ALTER TYPE document_category ADD VALUE IF NOT EXISTS 'SITE_DOCUMENT';
ALTER TYPE document_category ADD VALUE IF NOT EXISTS 'EMPLOYEE_DOCUMENT';
ALTER TYPE document_category ADD VALUE IF NOT EXISTS 'CONTRACTOR_AGREEMENT';
ALTER TYPE document_category ADD VALUE IF NOT EXISTS 'SUPPLIER_DOCUMENT';
ALTER TYPE document_category ADD VALUE IF NOT EXISTS 'PURCHASE_ORDER';
ALTER TYPE document_category ADD VALUE IF NOT EXISTS 'INVOICE';
ALTER TYPE document_category ADD VALUE IF NOT EXISTS 'BOQ';
ALTER TYPE document_category ADD VALUE IF NOT EXISTS 'QUALITY_REPORT';

ALTER TABLE documents
  ADD COLUMN tags text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN entity_type varchar(40),
  ADD COLUMN entity_id uuid,
  ADD COLUMN expires_at date,
  ADD COLUMN approval_status varchar(20) NOT NULL DEFAULT 'PENDING',
  ADD COLUMN approved_by_id uuid,
  ADD COLUMN approved_at timestamptz,
  ADD COLUMN archived_at timestamptz,
  ADD COLUMN upload_status varchar(20) NOT NULL DEFAULT 'READY',
  ADD COLUMN drawing_number varchar(100),
  ADD COLUMN revision varchar(30),
  ADD COLUMN issue_date date,
  ADD COLUMN supersedes_document_id uuid;

ALTER TABLE document_versions
  ADD COLUMN mime_type varchar(100) NOT NULL DEFAULT 'application/octet-stream',
  ADD COLUMN upload_status varchar(20) NOT NULL DEFAULT 'READY';

ALTER TABLE notifications
  ADD COLUMN category varchar(40) NOT NULL DEFAULT 'GENERAL';

CREATE TABLE document_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  version_number integer NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  downloaded_at timestamptz NOT NULL DEFAULT now(),
  ip_address varchar(45)
);
CREATE INDEX idx_document_downloads_document ON document_downloads(document_id, downloaded_at);
CREATE INDEX idx_document_downloads_company_user ON document_downloads(company_id, user_id);

CREATE TABLE notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_notification_preferences_company_user UNIQUE (company_id, user_id)
);

CREATE TABLE communication_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  site_id uuid REFERENCES sites(id) ON DELETE CASCADE,
  scope_type varchar(20) NOT NULL DEFAULT 'COMPANY',
  title varchar(255) NOT NULL,
  content text NOT NULL,
  priority varchar(20) NOT NULL DEFAULT 'NORMAL',
  category varchar(80) NOT NULL DEFAULT 'GENERAL',
  author_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  author_name varchar(255) NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_announcements_company_date ON communication_announcements(company_id, published_at);
CREATE INDEX idx_announcements_project_date ON communication_announcements(project_id, published_at);
CREATE INDEX idx_announcements_site_date ON communication_announcements(site_id, published_at);
