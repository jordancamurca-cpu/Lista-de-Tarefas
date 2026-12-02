// ============================================================================
// Configuração da URL do Back-end (API)
// - Quando você roda localmente (localhost, 127.0.0.1 ou abrindo o arquivo),
//   ele aponta automaticamente para http://localhost:3000/api/tarefas.
// - Quando publicarmos na Vercel (Etapa 6/7), basta trocar o endereço abaixo
//   pela URL gerada do seu Back-end na Vercel.
// ============================================================================
const URL_API_LOCAL = 'http://localhost:3000/api/tarefas';
const URL_API_PRODUCAO = 'https://lista-de-tarefas-ep4o.vercel.app/api/tarefas';

const ehAmbienteLocal =
  window.location.protocol === 'file:' ||
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1' ||
  window.location.hostname === '';

const API_URL = ehAmbienteLocal ? URL_API_LOCAL : URL_API_PRODUCAO;

// Estado da aplicação em memória
let tarefas = [];
let filtroAtual = 'todas';
let idEmEdicao = null;
let idParaExcluir = null;

// Elementos da interface
const formTarefa = document.getElementById('form-tarefa');
const inputTitulo = document.getElementById('titulo');
const inputDescricao = document.getElementById('descricao');
const btnAdicionar = document.getElementById('btn-adicionar');

const listaTarefas = document.getElementById('lista-tarefas');
const estadoLista = document.getElementById('estado-lista');
const botoesFiltro = document.querySelectorAll('.btn-filtro');

const countTotal = document.getElementById('count-total');
const countPendentes = document.getElementById('count-pendentes');
const countConcluidas = document.getElementById('count-concluidas');
const apiStatus = document.getElementById('api-status');
const apiStatusTexto = apiStatus.querySelector('.api-status-texto');

// Elementos do modal de edição
const modalEdicao = document.getElementById('modal-edicao');
const formEdicao = document.getElementById('form-edicao');
const editTitulo = document.getElementById('edit-titulo');
const editDescricao = document.getElementById('edit-descricao');
const btnFecharEdicao = document.getElementById('btn-fechar-edicao');
const btnCancelarEdicao = document.getElementById('btn-cancelar-edicao');
const btnSalvarEdicao = document.getElementById('btn-salvar-edicao');

// Elementos do modal de exclusão
const modalExclusao = document.getElementById('modal-exclusao');
const exclusaoNomeTarefa = document.getElementById('exclusao-nome-tarefa');
const btnFecharExclusao = document.getElementById('btn-fechar-exclusao');
const btnCancelarExclusao = document.getElementById('btn-cancelar-exclusao');
const btnConfirmarExclusao = document.getElementById('btn-confirmar-exclusao');

const toastContainer = document.getElementById('toast-container');

// ============================================================================
// Funções auxiliares de interface
// ============================================================================

function atualizarStatusApi(estado, texto) {
  apiStatus.classList.remove('api-status--carregando', 'api-status--online', 'api-status--offline');
  apiStatus.classList.add(`api-status--${estado}`);
  apiStatusTexto.textContent = texto;
}

function mostrarToast(mensagem, tipo = 'sucesso') {
  const toast = document.createElement('div');
  toast.className = `toast toast--${tipo}`;
  toast.textContent = mensagem;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3500);
}

function formatarData(dataIso) {
  if (!dataIso) {
    return '';
  }
  const data = new Date(dataIso);
  if (Number.isNaN(data.getTime())) {
    return '';
  }
  return data.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function atualizarContadores() {
  const total = tarefas.length;
  const concluidas = tarefas.filter((t) => Boolean(t.concluida)).length;
  const pendentes = total - concluidas;

  countTotal.textContent = String(total);
  countPendentes.textContent = String(pendentes);
  countConcluidas.textContent = String(concluidas);
}

function obterTarefasFiltradas() {
  if (filtroAtual === 'pendentes') {
    return tarefas.filter((t) => !t.concluida);
  }
  if (filtroAtual === 'concluidas') {
    return tarefas.filter((t) => Boolean(t.concluida));
  }
  return tarefas;
}

function renderizarTarefas() {
  atualizarContadores();
  listaTarefas.innerHTML = '';

  const filtradas = obterTarefasFiltradas();

  if (filtradas.length === 0) {
    estadoLista.hidden = false;
    estadoLista.className = 'estado-lista';

    if (tarefas.length === 0) {
      estadoLista.textContent = 'Nenhuma tarefa cadastrada ainda. Adicione sua primeira tarefa acima!';
    } else if (filtroAtual === 'pendentes') {
      estadoLista.textContent = 'Você não tem nenhuma tarefa pendente.';
    } else {
      estadoLista.textContent = 'Nenhuma tarefa concluída até o momento.';
    }
    return;
  }

  estadoLista.hidden = true;

  for (const tarefa of filtradas) {
    const item = document.createElement('li');
    item.className = `tarefa-item ${tarefa.concluida ? 'tarefa-item--concluida' : ''}`;

    const principal = document.createElement('div');
    principal.className = 'tarefa-principal';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'tarefa-checkbox';
    checkbox.checked = Boolean(tarefa.concluida);
    checkbox.setAttribute('aria-label', `Marcar "${tarefa.titulo}" como concluída`);
    checkbox.addEventListener('change', () => alternarConclusao(tarefa));

    const conteudo = document.createElement('div');
    conteudo.className = 'tarefa-conteudo';

    const linhaTitulo = document.createElement('div');
    linhaTitulo.className = 'tarefa-titulo-linha';

    const tituloEl = document.createElement('span');
    tituloEl.className = 'tarefa-titulo';
    tituloEl.textContent = tarefa.titulo;

    const badge = document.createElement('span');
    badge.className = 'tarefa-badge';
    badge.textContent = tarefa.concluida ? 'Concluída' : 'Pendente';

    linhaTitulo.appendChild(tituloEl);
    linhaTitulo.appendChild(badge);
    conteudo.appendChild(linhaTitulo);

    if (tarefa.descricao) {
      const descEl = document.createElement('p');
      descEl.className = 'tarefa-descricao';
      descEl.textContent = tarefa.descricao;
      conteudo.appendChild(descEl);
    }

    const dataFormatada = formatarData(tarefa.created_at);
    if (dataFormatada) {
      const dataEl = document.createElement('span');
      dataEl.className = 'tarefa-data';
      dataEl.textContent = `Criada em ${dataFormatada}`;
      conteudo.appendChild(dataEl);
    }

    principal.appendChild(checkbox);
    principal.appendChild(conteudo);

    const acoes = document.createElement('div');
    acoes.className = 'tarefa-acoes';

    const btnEditar = document.createElement('button');
    btnEditar.type = 'button';
    btnEditar.className = 'btn btn-secundario btn-pequeno';
    btnEditar.textContent = 'Editar';
    btnEditar.addEventListener('click', () => abrirModalEdicao(tarefa));

    const btnExcluir = document.createElement('button');
    btnExcluir.type = 'button';
    btnExcluir.className = 'btn btn-perigo btn-pequeno';
    btnExcluir.textContent = 'Excluir';
    btnExcluir.addEventListener('click', () => abrirModalExclusao(tarefa));

    acoes.appendChild(btnEditar);
    acoes.appendChild(btnExcluir);

    item.appendChild(principal);
    item.appendChild(acoes);
    listaTarefas.appendChild(item);
  }
}

// ============================================================================
// Comunicação com a API (Métodos HTTP: GET, POST, PUT, DELETE)
// ============================================================================

async function extrairErro(resposta) {
  try {
    const dados = await resposta.json();
    if (dados && dados.erro) {
      return dados.erro;
    }
  } catch {
    // Ignora se a resposta não for JSON
  }
  return `Erro HTTP ${resposta.status}`;
}

/**
 * GET /api/tarefas -> Busca todas as tarefas no Back-end
 */
async function carregarTarefas() {
  estadoLista.hidden = false;
  estadoLista.className = 'estado-lista';
  estadoLista.textContent = 'Carregando tarefas...';

  try {
    const resposta = await fetch(API_URL);
    if (!resposta.ok) {
      throw new Error(await extrairErro(resposta));
    }

    tarefas = await resposta.json();
    atualizarStatusApi('online', 'API conectada');
    renderizarTarefas();
  } catch (erro) {
    atualizarStatusApi('offline', 'API desconectada');
    listaTarefas.innerHTML = '';
    estadoLista.hidden = false;
    estadoLista.className = 'estado-lista estado-lista--erro';
    estadoLista.textContent =
      'Não foi possível conectar ao Back-end. Verifique se o servidor local está rodando na porta 3000 (npm start dentro da pasta backend).';
    console.error('Erro ao carregar tarefas:', erro);
  }
}

/**
 * POST /api/tarefas -> Cadastra uma nova tarefa
 */
async function criarTarefa(titulo, descricao) {
  btnAdicionar.disabled = true;
  btnAdicionar.textContent = 'Adicionando...';

  try {
    const resposta = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo, descricao }),
    });

    if (!resposta.ok) {
      throw new Error(await extrairErro(resposta));
    }

    const novaTarefa = await resposta.json();
    tarefas.unshift(novaTarefa);
    formTarefa.reset();
    inputTitulo.focus();
    renderizarTarefas();
    mostrarToast('Tarefa cadastrada com sucesso!');
  } catch (erro) {
    mostrarToast(erro.message || 'Erro ao cadastrar tarefa.', 'erro');
  } finally {
    btnAdicionar.disabled = false;
    btnAdicionar.textContent = 'Adicionar tarefa';
  }
}

/**
 * PUT /api/tarefas/:id -> Marca ou desmarca uma tarefa como concluída
 */
async function alternarConclusao(tarefa) {
  try {
    const resposta = await fetch(`${API_URL}/${tarefa.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ concluida: !tarefa.concluida }),
    });

    if (!resposta.ok) {
      throw new Error(await extrairErro(resposta));
    }

    const atualizada = await resposta.json();
    tarefas = tarefas.map((t) => (t.id === atualizada.id ? atualizada : t));
    renderizarTarefas();
    mostrarToast(
      atualizada.concluida ? 'Tarefa marcada como concluída!' : 'Tarefa reaberta como pendente.'
    );
  } catch (erro) {
    renderizarTarefas();
    mostrarToast(erro.message || 'Erro ao atualizar status da tarefa.', 'erro');
  }
}

/**
 * PUT /api/tarefas/:id -> Salva edição de título e descrição
 */
async function salvarEdicao(id, titulo, descricao) {
  btnSalvarEdicao.disabled = true;
  btnSalvarEdicao.textContent = 'Salvando...';

  try {
    const resposta = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo, descricao }),
    });

    if (!resposta.ok) {
      throw new Error(await extrairErro(resposta));
    }

    const atualizada = await resposta.json();
    tarefas = tarefas.map((t) => (t.id === atualizada.id ? atualizada : t));
    fecharModalEdicao();
    renderizarTarefas();
    mostrarToast('Tarefa atualizada com sucesso!');
  } catch (erro) {
    mostrarToast(erro.message || 'Erro ao salvar alterações.', 'erro');
  } finally {
    btnSalvarEdicao.disabled = false;
    btnSalvarEdicao.textContent = 'Salvar alterações';
  }
}

/**
 * DELETE /api/tarefas/:id -> Exclui uma tarefa
 */
async function excluirTarefa(id) {
  btnConfirmarExclusao.disabled = true;
  btnConfirmarExclusao.textContent = 'Excluindo...';

  try {
    const resposta = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE',
    });

    if (!resposta.ok) {
      throw new Error(await extrairErro(resposta));
    }

    tarefas = tarefas.filter((t) => t.id !== id);
    fecharModalExclusao();
    renderizarTarefas();
    mostrarToast('Tarefa excluída com sucesso!');
  } catch (erro) {
    mostrarToast(erro.message || 'Erro ao excluir tarefa.', 'erro');
  } finally {
    btnConfirmarExclusao.disabled = false;
    btnConfirmarExclusao.textContent = 'Excluir';
  }
}

// ============================================================================
// Controle dos modais e eventos da página
// ============================================================================

function abrirModalEdicao(tarefa) {
  idEmEdicao = tarefa.id;
  editTitulo.value = tarefa.titulo;
  editDescricao.value = tarefa.descricao || '';
  modalEdicao.hidden = false;
  editTitulo.focus();
}

function fecharModalEdicao() {
  idEmEdicao = null;
  modalEdicao.hidden = true;
}

function abrirModalExclusao(tarefa) {
  idParaExcluir = tarefa.id;
  exclusaoNomeTarefa.textContent = `"${tarefa.titulo}"`;
  modalExclusao.hidden = false;
  btnConfirmarExclusao.focus();
}

function fecharModalExclusao() {
  idParaExcluir = null;
  modalExclusao.hidden = true;
}

formTarefa.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const titulo = inputTitulo.value.trim();
  const descricao = inputDescricao.value.trim();

  if (!titulo) {
    mostrarToast('Digite um título para a tarefa.', 'erro');
    inputTitulo.focus();
    return;
  }

  criarTarefa(titulo, descricao);
});

formEdicao.addEventListener('submit', (evento) => {
  evento.preventDefault();
  if (idEmEdicao === null) {
    return;
  }

  const titulo = editTitulo.value.trim();
  const descricao = editDescricao.value.trim();

  if (!titulo) {
    mostrarToast('O título da tarefa não pode ficar vazio.', 'erro');
    editTitulo.focus();
    return;
  }

  salvarEdicao(idEmEdicao, titulo, descricao);
});

botoesFiltro.forEach((botao) => {
  botao.addEventListener('click', () => {
    botoesFiltro.forEach((b) => b.classList.remove('ativo'));
    botao.classList.add('ativo');
    filtroAtual = botao.dataset.filtro || 'todas';
    renderizarTarefas();
  });
});

btnFecharEdicao.addEventListener('click', fecharModalEdicao);
btnCancelarEdicao.addEventListener('click', fecharModalEdicao);

btnFecharExclusao.addEventListener('click', fecharModalExclusao);
btnCancelarExclusao.addEventListener('click', fecharModalExclusao);
btnConfirmarExclusao.addEventListener('click', () => {
  if (idParaExcluir !== null) {
    excluirTarefa(idParaExcluir);
  }
});

// Fecha modais ao clicar no fundo escuro ou pressionar ESC
modalEdicao.addEventListener('click', (evento) => {
  if (evento.target === modalEdicao) {
    fecharModalEdicao();
  }
});

modalExclusao.addEventListener('click', (evento) => {
  if (evento.target === modalExclusao) {
    fecharModalExclusao();
  }
});

document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape') {
    if (!modalEdicao.hidden) fecharModalEdicao();
    if (!modalExclusao.hidden) fecharModalExclusao();
  }
});

// Carrega as tarefas assim que a página abre
document.addEventListener('DOMContentLoaded', carregarTarefas);
