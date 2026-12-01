import express from 'express';
import cors from 'cors';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

const porta = process.env.PORT || 3000;
app.listen(porta, () => {
  console.log(`API rodando em http://localhost:${porta}`);
});