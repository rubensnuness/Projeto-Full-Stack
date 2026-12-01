import express from 'express';
import cors from 'cors';
import { pool } from './config/db.js';
import usuarioRoutes from './routes/usuarioRoutes.js';
import authRoutes from './routes/authRoutes.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use('/usuarios', usuarioRoutes);
app.use('/auth', authRoutes); 

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/health/db', async (req, res) => {
  try {
    const [linhas] = await pool.query('SELECT 1 AS ok');
    res.json({ banco: 'ok', resultado: linhas[0].ok });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ banco: 'erro', detalhe: erro.code });
  }
});

const porta = process.env.PORT || 3000;
app.listen(porta, () => {
  console.log(`API rodando em http://localhost:${porta}`);
});