-- ============================================================================
-- Script SQL para criar a tabela de tarefas no Supabase (PostgreSQL)
-- Como usar na próxima etapa (Etapa 2):
--   1. Acesse o seu projeto no Supabase.
--   2. No menu lateral, clique em "SQL Editor".
--   3. Clique em "New query", cole este conteúdo e clique em "Run".
--
-- IMPORTANTE: Nunca coloque senhas ou chaves secretas do Supabase em arquivos
-- públicos. As credenciais (SUPABASE_URL e SUPABASE_KEY) ficam apenas nas
-- variáveis de ambiente (.env local e configurações da Vercel).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.tarefas (
  -- Identificador único gerado automaticamente para cada tarefa
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

  -- Título ou nome curto da tarefa (obrigatório)
  titulo TEXT NOT NULL,

  -- Detalhamento opcional da tarefa
  descricao TEXT NOT NULL DEFAULT '',

  -- Indica se a tarefa já foi finalizada (true) ou ainda está pendente (false)
  concluida BOOLEAN NOT NULL DEFAULT FALSE,

  -- Data e hora em que a tarefa foi criada
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Libera acesso à tabela tarefas pela API do Supabase para o Back-end
ALTER TABLE public.tarefas DISABLE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.tarefas TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
