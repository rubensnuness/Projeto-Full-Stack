import pool from '../database/connection.js';
import Usuario from '../models/usuario.model.js';

async function listar() {
  const [linhas] = await pool.execute('SELECT * FROM usuarios ORDER BY id');
  return linhas.map((linha) => Usuario.fromRow(linha));
}

async function buscarPorId(id) {
  const [linhas] = await pool.execute('SELECT * FROM usuarios WHERE id = ?', [id]);
  return linhas[0] ? Usuario.fromRow(linhas[0]) : null;
}

async function buscarPorEmail(email) {
  const [linhas] = await pool.execute('SELECT * FROM usuarios WHERE email = ?', [email]);
  return linhas[0] ? Usuario.fromRow(linhas[0]) : null;
}

async function criar({ nome, email, senhaHash, cpf }) {
  const [resultado] = await pool.execute(
    'INSERT INTO usuarios (nome, email, senha_hash, cpf) VALUES (?, ?, ?, ?)',
    [nome, email, senhaHash, cpf]
  );
  return new Usuario({
    id: resultado.insertId,
    nome,
    email,
    senhaHash,
    cpf,
    criadoEm: new Date(),
  });
}

async function atualizar(id, { nome, email, cpf }) {
  const atual = await buscarPorId(id);
  if (!atual) return null;

  const novo = {
    nome: nome ?? atual.nome,
    email: email ?? atual.email,
    cpf: cpf ?? atual.cpf,
  };

  await pool.execute(
    'UPDATE usuarios SET nome = ?, email = ?, cpf = ? WHERE id = ?',
    [novo.nome, novo.email, novo.cpf, id]
  );
  return new Usuario({ ...atual, ...novo });
}

async function remover(id) {
  const [resultado] = await pool.execute('DELETE FROM usuarios WHERE id = ?', [id]);
  return resultado.affectedRows > 0;
}

export default { listar, buscarPorId, buscarPorEmail, criar, atualizar, remover };
