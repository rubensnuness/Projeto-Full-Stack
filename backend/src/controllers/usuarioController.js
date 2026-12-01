import bcrypt from 'bcrypt';
import * as usuarioRepository from '../repositories/usuarioRepository.js';

export async function cadastrar(req, res) {
  const { nome, email, senha, cpf } = req.body;

  if (!nome || !email || !senha || !cpf) {
    return res.status(400).json({ erro: 'Preencha nome, e-mail, senha e CPF.' });
  }

  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailValido) {
    return res.status(400).json({ erro: 'E-mail inválido.' });
  }
  if (senha.length < 8) {
    return res.status(400).json({ erro: 'A senha deve ter no mínimo 8 caracteres.' });
  }
  const cpfLimpo = String(cpf).replace(/\D/g, '');
  if (cpfLimpo.length !== 11) {
    return res.status(400).json({ erro: 'CPF deve ter 11 dígitos.' });
  }

  try {
    const senhaHash = await bcrypt.hash(senha, 10);
    const id = await usuarioRepository.criar({ nome, email, senhaHash, cpf: cpfLimpo });
    return res.status(201).json({ id, nome, email });
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'E-mail ou CPF já cadastrado.' });
    }
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}

export async function listar(req, res) {
  try {
    const usuarios = await usuarioRepository.listar();
    return res.json(usuarios);
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
}
