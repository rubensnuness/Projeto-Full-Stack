import express from 'express';
import cors from 'cors';
import pool from './src/database/connection.js';
import usuarioRoutes from './src/routes/usuario.routes.js';
import authRoutes from './src/routes/auth.routes.js';

const app = express();

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/health/db', async (req, res) => {
  const [linhas] = await pool.query('SELECT 1 AS ok');
  res.json({ banco: 'ok', resultado: linhas[0].ok });
});

app.use('/usuarios', usuarioRoutes);
app.use('/auth', authRoutes);

app.use((erro, req, res, next) => {
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido' });
  }
  console.error(erro);
  return res.status(500).json({ erro: 'Erro interno do servidor' });
});

const porta = process.env.PORT ?? 3000;
app.listen(porta, (erro) => {
  if (erro) {
    console.error(`Não foi possível iniciar na porta ${porta}: ${erro.message}`);
    process.exit(1);
  }
  console.log(`API rodando em http://localhost:${porta}`);
});
