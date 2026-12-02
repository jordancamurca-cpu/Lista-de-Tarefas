require('dotenv/config');

const express = require('express');
const cors = require('cors');
const {
  getModo,
  listarTarefas,
  criarTarefa,
  atualizarTarefa,
  excluirTarefa,
} = require('./store');

const app = express();

// ============================================================================
// Configuração do CORS:
// Controla quais endereços de Front-end podem conversar com esta API.
// Se FRONTEND_URL estiver configurada no .env (ex.: URL da Vercel), apenas
// essas origens serão liberadas. Caso contrário, libera '*' para facilitar
// os testes locais durante o desenvolvimento.
// ============================================================================
function configurarCors() {
  const frontendUrl = (process.env.FRONTEND_URL || '').trim();

  if (!frontendUrl) {
    return cors();
  }

  const origensPermitidas = frontendUrl
    .split(',')
    .map((origem) => origem.trim())
    .filter(Boolean);

  return cors({
    origin(origin, callback) {
      // Permite requisições sem cabeçalho Origin (ex.: curl, Insomnia, navegador direto)
      if (!origin || origensPermitidas.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origem não permitida pela política de CORS.'));
    },
  });
}

app.use(configurarCors());
app.use(express.json());

/**
 * Valida se o ID recebido na URL é um número inteiro positivo.
 */
function parseIdPositivo(valor) {
  if (!/^\d+$/.test(String(valor))) {
    return null;
  }
  const numero = Number(valor);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : null;
}

// Rota inicial de status da API
app.get('/', (req, res) => {
  res.status(200).json({
    mensagem: 'API da Lista de Tarefas funcionando!',
    modo: getModo(),
    endpoints: [
      'GET /api/tarefas',
      'POST /api/tarefas',
      'PUT /api/tarefas/:id',
      'DELETE /api/tarefas/:id',
    ],
  });
});

// GET /api/tarefas -> Consultar / listar todas as tarefas
app.get('/api/tarefas', async (req, res, next) => {
  try {
    const tarefas = await listarTarefas();
    res.status(200).json(tarefas);
  } catch (erro) {
    next(erro);
  }
});

// POST /api/tarefas -> Cadastrar uma nova tarefa
app.post('/api/tarefas', async (req, res, next) => {
  try {
    const { titulo, descricao } = req.body || {};

    if (typeof titulo !== 'string' || titulo.trim() === '') {
      return res.status(400).json({ erro: 'O título da tarefa é obrigatório.' });
    }

    if (descricao !== undefined && typeof descricao !== 'string') {
      return res.status(400).json({ erro: 'A descrição deve ser um texto.' });
    }

    const novaTarefa = await criarTarefa({
      titulo: titulo.trim(),
      descricao: typeof descricao === 'string' ? descricao.trim() : '',
    });

    res.status(201).json(novaTarefa);
  } catch (erro) {
    next(erro);
  }
});

// PUT /api/tarefas/:id -> Editar título, descrição ou marcar como concluída
app.put('/api/tarefas/:id', async (req, res, next) => {
  try {
    const id = parseIdPositivo(req.params.id);
    if (!id) {
      return res.status(400).json({ erro: 'ID da tarefa inválido.' });
    }

    const { titulo, descricao, concluida } = req.body || {};
    const camposAtualizados = {};

    if (titulo !== undefined) {
      if (typeof titulo !== 'string' || titulo.trim() === '') {
        return res.status(400).json({ erro: 'O título da tarefa não pode ficar vazio.' });
      }
      camposAtualizados.titulo = titulo.trim();
    }

    if (descricao !== undefined) {
      if (typeof descricao !== 'string') {
        return res.status(400).json({ erro: 'A descrição deve ser um texto.' });
      }
      camposAtualizados.descricao = descricao.trim();
    }

    if (concluida !== undefined) {
      if (typeof concluida !== 'boolean') {
        return res.status(400).json({ erro: 'O campo concluida deve ser verdadeiro ou falso.' });
      }
      camposAtualizados.concluida = concluida;
    }

    if (Object.keys(camposAtualizados).length === 0) {
      return res.status(400).json({
        erro: 'Informe ao menos um campo para atualizar: titulo, descricao ou concluida.',
      });
    }

    const tarefaAtualizada = await atualizarTarefa(id, camposAtualizados);

    if (!tarefaAtualizada) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    res.status(200).json(tarefaAtualizada);
  } catch (erro) {
    next(erro);
  }
});

// DELETE /api/tarefas/:id -> Excluir uma tarefa
app.delete('/api/tarefas/:id', async (req, res, next) => {
  try {
    const id = parseIdPositivo(req.params.id);
    if (!id) {
      return res.status(400).json({ erro: 'ID da tarefa inválido.' });
    }

    const tarefaRemovida = await excluirTarefa(id);

    if (!tarefaRemovida) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    res.status(200).json({
      mensagem: 'Tarefa excluída com sucesso.',
      tarefa: tarefaRemovida,
    });
  } catch (erro) {
    next(erro);
  }
});

// Tratamento global de erros
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido enviado na requisição.' });
  }

  console.error('Erro na API:', err);
  res.status(500).json({
    erro: err.message || 'Erro interno ao processar a solicitação.',
  });
});

module.exports = app;
