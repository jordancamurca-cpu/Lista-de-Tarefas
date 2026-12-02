const app = require('./app');
const { getModo } = require('./store');

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  const modo = getModo();
  console.log('====================================================');
  console.log('Servidor da Lista de Tarefas iniciado!');
  console.log(`URL local:   http://localhost:${PORT}`);
  console.log(`Rota da API: http://localhost:${PORT}/api/tarefas`);
  console.log(
    `Banco ativo: ${
      modo === 'supabase'
        ? 'Supabase (PostgreSQL na nuvem)'
        : 'Local (arquivo JSON em backend/data/tarefas.json)'
    }`
  );
  console.log('====================================================');
});
