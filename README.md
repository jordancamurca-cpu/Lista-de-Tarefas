# Lista de Tarefas — Sistema Full Stack

Projeto criado seguindo as regras do roteiro de aula Full Stack: uma aplicação completa de **Lista de Tarefas (To-Do List)** com cadastro, consulta, edição, conclusão e exclusão de tarefas, pronta para rodar **localmente agora** e depois ser conectada ao **Supabase**, versionada no **GitHub** e publicada na **Vercel**.

---

## 1. Como o sistema funciona (Arquitetura Full Stack)

1. **Front-end (`frontend/`)**: parte visual em **HTML, CSS e JavaScript**, onde o usuário cadastra, lista, edita, conclui e exclui tarefas.
2. **Back-end (`backend/`)**: API em **Node.js e Express** com **CORS** configurado. Recebe as requisições do Front-end, valida os dados e conversa com o banco.
   - Enquanto o Supabase não estiver configurado no `.env`, o Back-end salva os dados automaticamente no arquivo local `backend/data/tarefas.json` para você conseguir testar tudo offline/localmente.
   - Assim que você preencher `SUPABASE_URL` e `SUPABASE_KEY` no `.env` (ou nas variáveis de ambiente da Vercel), ele passa a usar o **PostgreSQL no Supabase** automaticamente.
3. **Banco de Dados (`database/schema.sql`)**: comando SQL para criar a tabela `tarefas` com `id`, `titulo`, `descricao`, `concluida` e `created_at`.

### Métodos HTTP usados na API

| Método | Rota | Função |
| --- | --- | --- |
| `GET` | `/api/tarefas` | Listar todas as tarefas |
| `POST` | `/api/tarefas` | Cadastrar uma nova tarefa |
| `PUT` | `/api/tarefas/:id` | Editar título/descrição ou marcar como concluída |
| `DELETE` | `/api/tarefas/:id` | Excluir uma tarefa |

---

## 2. Como rodar no local agora

### Passo A — Subir o Back-end

Abra o terminal e execute:

```bash
cd /Users/mariocosta/.gemini/antigravity/scratch/lista-de-tarefas/backend
npm start
```

Se der tudo certo, o servidor vai rodar em `http://localhost:3000` e a rota da API ficará em `http://localhost:3000/api/tarefas`.

### Passo B — Abrir o Front-end

Você pode abrir o arquivo diretamente no navegador ou subir um servidor estático simples em outro terminal:

```bash
cd /Users/mariocosta/.gemini/antigravity/scratch/lista-de-tarefas/frontend
npx serve .
```

> **Dica:** O arquivo `frontend/script.js` já detecta automaticamente quando você está rodando localmente e usa `http://localhost:3000/api/tarefas`.

---

## 3. Segurança (Regra de Ouro)

- **Nunca** coloque senhas ou chaves secretas em arquivos públicos.
- O arquivo `backend/.gitignore` já bloqueia `.env`, `node_modules/` e `data/` para que nenhuma credencial ou dado local vá para o GitHub.
- Use `backend/.env.example` apenas como modelo.

---

## 4. Próximas etapas (para fazermos na sequência)

1. **Banco de dados no Supabase**: criar projeto, rodar o script `database/schema.sql` no *SQL Editor* e criar o `backend/.env` com `SUPABASE_URL` e `SUPABASE_KEY`.
2. **GitHub**: criar os repositórios (Back-end e Front-end) e enviar o código com segurança (sem o `.env`).
3. **Vercel**: publicar o Back-end (configurando as variáveis de ambiente e copiando a URL gerada), atualizar `URL_API_PRODUCAO` em `frontend/script.js` e publicar o Front-end como site estático.
