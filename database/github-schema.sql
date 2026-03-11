-- AgentHQ GitHub Integration Schema
-- Run this in the Supabase SQL Editor after schema.sql

-- commits table
CREATE TABLE commits (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id UUID REFERENCES agents(id) ON DELETE SET NULL,
  sha TEXT NOT NULL,
  message TEXT NOT NULL,
  author TEXT NOT NULL,
  branch TEXT DEFAULT 'main',
  files_changed JSONB DEFAULT '[]',
  additions INT DEFAULT 0,
  deletions INT DEFAULT 0,
  repo TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- pull_requests table
CREATE TABLE pull_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  pr_number INT NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'approved', 'merged', 'closed')),
  branch TEXT,
  base_branch TEXT DEFAULT 'main',
  files_changed INT DEFAULT 0,
  additions INT DEFAULT 0,
  deletions INT DEFAULT 0,
  reviewers JSONB DEFAULT '[]',
  repo TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- deployments table
CREATE TABLE deployments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  environment TEXT DEFAULT 'production',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'success', 'failure')),
  sha TEXT,
  repo TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE commits;
ALTER PUBLICATION supabase_realtime ADD TABLE pull_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE deployments;

-- RLS open for MVP
ALTER TABLE commits ENABLE ROW LEVEL SECURITY;
ALTER TABLE pull_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE deployments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all on commits" ON commits FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on pull_requests" ON pull_requests FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on deployments" ON deployments FOR ALL USING (true) WITH CHECK (true);

-- Index
CREATE INDEX idx_commits_created ON commits(created_at DESC);
CREATE INDEX idx_prs_status ON pull_requests(status);
CREATE INDEX idx_deployments_status ON deployments(status);
