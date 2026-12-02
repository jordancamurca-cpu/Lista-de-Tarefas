require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'tarefas.json');

/**
 * Lê URL e chave do Supabase aceitando tanto nomes manuais (.env) quanto os
 * nomes criados automaticamente pela integração oficial Supabase + Vercel.
 */
function getSupabaseEnv() {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  ).trim();

  const key = (
    process.env.SUPABASE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  return { url, key };
}

/**
 * Verifica se as variáveis de ambiente do Supabase estão preenchidas
 * com valores reais (não vazios e não placeholders).
 */
function temConfiguracaoSupabase() {
  const { url, key } = getSupabaseEnv();

  if (!url || !key) {
    return false;
  }

  const placeholders = ['sua-url', 'sua-chave', 'your-url', 'your-key', 'example'];
  const urlLower = url.toLowerCase();
  const keyLower = key.toLowerCase();

  return !placeholders.some((p) => urlLower.includes(p) || keyLower.includes(p));
}

let supabaseClient = null;

function getSupabaseClient() {
  if (!supabaseClient) {
    const { url, key } = getSupabaseEnv();
    supabaseClient = createClient(url, key);
  }
  return supabaseClient;
}

/**
 * Retorna o modo de armazenamento ativo: 'supabase' ou 'local'.
 */
function getModo() {
  return temConfiguracaoSupabase() ? 'supabase' : 'local';
}

// ============================================================================
// Persistência Local (arquivo JSON) — usada enquanto não configuramos o Supabase
// ============================================================================

function lerBancoLocal() {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  if (!fs.existsSync(DATA_FILE)) {
    const inicial = { nextId: 1, tarefas: [] };
    fs.writeFileSync(DATA_FILE, JSON.stringify(inicial, null, 2), 'utf-8');
    return inicial;
  }

  const conteudo = fs.readFileSync(DATA_FILE, 'utf-8');
  const dados = JSON.parse(conteudo);

  return {
    nextId: typeof dados.nextId === 'number' ? dados.nextId : 1,
    tarefas: Array.isArray(dados.tarefas) ? dados.tarefas : [],
  };
}

function salvarBancoLocal(dados) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(dados, null, 2), 'utf-8');
}

// ============================================================================
// Operações CRUD unificadas (Supabase ou Local)
// ============================================================================

async function listarTarefas() {
  if (getModo() === 'supabase') {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('tarefas')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao listar tarefas no Supabase: ${error.message}`);
    }

    return data || [];
  }

  const banco = lerBancoLocal();
  // Ordena da mais recente para a mais antiga (mesmo comportamento do Supabase)
  return [...banco.tarefas].sort((a, b) => {
    const diffData = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (diffData !== 0) {
      return diffData;
    }
    return b.id - a.id;
  });
}

async function criarTarefa({ titulo, descricao }) {
  if (getModo() === 'supabase') {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('tarefas')
      .insert([{ titulo, descricao, concluida: false }])
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao criar tarefa no Supabase: ${error.message}`);
    }

    return data;
  }

  const banco = lerBancoLocal();
  const novaTarefa = {
    id: banco.nextId,
    titulo,
    descricao,
    concluida: false,
    created_at: new Date().toISOString(),
  };

  banco.nextId += 1;
  banco.tarefas.push(novaTarefa);
  salvarBancoLocal(banco);

  return novaTarefa;
}

async function atualizarTarefa(id, campos) {
  if (getModo() === 'supabase') {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('tarefas')
      .update(campos)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Erro ao atualizar tarefa no Supabase: ${error.message}`);
    }

    return data;
  }

  const banco = lerBancoLocal();
  const indice = banco.tarefas.findIndex((item) => item.id === id);

  if (indice === -1) {
    return null;
  }

  const tarefaAtualizada = {
    ...banco.tarefas[indice],
    ...campos,
  };

  banco.tarefas[indice] = tarefaAtualizada;
  salvarBancoLocal(banco);

  return tarefaAtualizada;
}

async function excluirTarefa(id) {
  if (getModo() === 'supabase') {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('tarefas')
      .delete()
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Erro ao excluir tarefa no Supabase: ${error.message}`);
    }

    return data;
  }

  const banco = lerBancoLocal();
  const indice = banco.tarefas.findIndex((item) => item.id === id);

  if (indice === -1) {
    return null;
  }

  const [tarefaRemovida] = banco.tarefas.splice(indice, 1);
  salvarBancoLocal(banco);

  return tarefaRemovida;
}

module.exports = {
  getModo,
  listarTarefas,
  criarTarefa,
  atualizarTarefa,
  excluirTarefa,
};
