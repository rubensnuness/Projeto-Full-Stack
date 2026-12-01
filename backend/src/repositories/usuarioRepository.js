import { pool } from '../config/db.js';

export async function criar({ nome, email, senhaHash, cpf }) {
  const [resultado] = await pool.execute(
    'INSERT INTO usuarios (nome, email, senha_hash, cpf) VALUES (?, ?, ?, ?)',
    [nome, email, senhaHash, cpf]
  );
  return resultado.insertId;
}

export async function buscarPorEmail(email) {
  const [linhas] = await pool.execute(
    'SELECT * FROM usuarios WHERE email = ?',
    [email]
  );
  return linhas[0];
}

export async function listar() {
  const [linhas] = await pool.execute(
    'SELECT id, nome, email, cpf, criado_em FROM usuarios ORDER BY id'
  );
  return linhas;
}
