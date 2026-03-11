-- AgentHQ Database Schema for Supabase
-- Run this in the Supabase SQL Editor

-- Companies table
CREATE TABLE companies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'My AI Lab',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Agents table
CREATE TABLE agents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Assistant',
  avatar TEXT DEFAULT '/avatars/default.png',
  status TEXT DEFAULT 'idle' CHECK (status IN ('idle', 'working', 'thinking', 'offline')),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Events table
CREATE TABLE events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id UUID REFERENCES agents(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  message TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_events_agent_id ON events(agent_id);
CREATE INDEX idx_events_created_at ON events(created_at DESC);
CREATE INDEX idx_agents_company_id ON agents(company_id);

-- Enable Realtime on events and agents tables
ALTER PUBLICATION supabase_realtime ADD TABLE events;
ALTER PUBLICATION supabase_realtime ADD TABLE agents;

-- Enable Row Level Security (open for MVP, lock down later)
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

-- Open policies for MVP (replace with auth-based policies in production)
CREATE POLICY "Allow all on companies" ON companies FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on agents" ON agents FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on events" ON events FOR ALL USING (true) WITH CHECK (true);

-- Seed data: default company and sample agents
INSERT INTO companies (id, name) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Stark AI Labs');

INSERT INTO agents (name, role, avatar, status, company_id) VALUES
  ('Claude Dev', 'Code Assistant', '/avatars/claude.png', 'idle', '00000000-0000-0000-0000-000000000001'),
  ('Research Agent', 'Researcher', '/avatars/researcher.png', 'idle', '00000000-0000-0000-0000-000000000001'),
  ('Test Agent', 'QA Engineer', '/avatars/tester.png', 'idle', '00000000-0000-0000-0000-000000000001'),
  ('Refactor Agent', 'Code Reviewer', '/avatars/reviewer.png', 'idle', '00000000-0000-0000-0000-000000000001');
