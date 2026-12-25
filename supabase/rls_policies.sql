-- ============================================================================
-- Optional Row-Level Security (RLS) Policies for Supabase PostgreSQL
-- Apply this file when deploying with Supabase Auth / Supabase Postgres.
-- ============================================================================

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE practice_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE speech_transcripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE grammar_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_speeches ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_vocabulary ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_statistics ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_profiles_isolation ON user_profiles USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY user_settings_isolation ON user_settings USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY practice_sessions_isolation ON practice_sessions USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY speech_transcripts_isolation ON speech_transcripts USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY grammar_corrections_isolation ON grammar_corrections USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY generated_speeches_isolation ON generated_speeches USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY saved_vocabulary_isolation ON saved_vocabulary USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY conversation_sessions_isolation ON conversation_sessions USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY conversation_messages_isolation ON conversation_messages USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY quiz_attempts_isolation ON quiz_attempts USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY learning_statistics_isolation ON learning_statistics USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
