-- Institution members: links users to institutions with roles
CREATE TABLE IF NOT EXISTS institution_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'TEACHER' CHECK (role IN ('ADMIN', 'TEACHER', 'STUDENT', 'PARENT')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (institution_id, user_id)
);

-- Indexes
CREATE INDEX idx_institution_members_institution ON institution_members(institution_id);
CREATE INDEX idx_institution_members_user ON institution_members(user_id);

-- RLS
ALTER TABLE institution_members ENABLE ROW LEVEL SECURITY;

-- Members can see others in same institution
CREATE POLICY "members_select" ON institution_members
  FOR SELECT USING (
    institution_id = (auth.jwt() ->> 'institution_id')::UUID
  );

-- Only ADMINs can insert members
CREATE POLICY "admin_insert" ON institution_members
  FOR INSERT WITH CHECK (
    institution_id = (auth.jwt() ->> 'institution_id')::UUID
    AND (auth.jwt() ->> 'role') = 'ADMIN'
  );

-- Exception: allow first ADMIN insert during onboarding (no members yet)
-- Handled by service role key on the server during institution setup

-- ADMINs can update roles
CREATE POLICY "admin_update" ON institution_members
  FOR UPDATE USING (
    institution_id = (auth.jwt() ->> 'institution_id')::UUID
    AND (auth.jwt() ->> 'role') = 'ADMIN'
  );

-- ADMINs can remove members (not themselves)
CREATE POLICY "admin_delete" ON institution_members
  FOR DELETE USING (
    institution_id = (auth.jwt() ->> 'institution_id')::UUID
    AND (auth.jwt() ->> 'role') = 'ADMIN'
    AND user_id != auth.uid()
  );

-- Updated_at trigger
CREATE TRIGGER set_institution_members_updated_at
  BEFORE UPDATE ON institution_members
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
