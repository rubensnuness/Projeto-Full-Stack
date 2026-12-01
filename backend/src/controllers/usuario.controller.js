import bcrypt from 'bcrypt';
import repo from '../repositories/usuario.repository.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const soDigitos = (valor) => String(valor).replace(/\D/g, '');

export async function listar(req, res) {
  const usuarios = await repo.listar();
  return res.status(200).json(usuarios);
}

export async function buscarPorId(req, res) {
  const id = Number(req.params.id);
  const usuario = Number.isInteger(id) ? await repo.buscarPorId(id) : null;
  if (!usuario) {
    return res.status(404).json({ erro: 'Não encontrado' });
  }
  return res.status(200).json(usuario);
}

export async function criar(req, res) {
  const { nome, email, senha, cpf } = req.body ?? {};

  if (!nome || !email || !senha || !cpf) {
    return res.status(400).json({ erro: 'Campos obrigatórios' });
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ erro: 'E-mail inválido' });
  }
  if (String(senha).length < 8) {
    return res.status(400).json({ erro: 'A senha deve ter no mínimo 8 caracteres' });
  }
  if (soDigitos(cpf).length !== 11) {
    return res.status(400).json({ erro: 'CPF deve ter 11 dígitos' });
  }

  if (await repo.buscarPorEmail(email)) {
    return res.status(409).json({ erro: 'E-mail já cadastrado' });
  }

  const senhaHash = await bcrypt.hash(senha, 10);
  const usuario = await repo.criar({ nome, email, senhaHash, cpf: soDigitos(cpf) });
  return res.status(201).json(usuario);
}

export async function atualizar(req, res) {
  const id = Number(req.params.id);
  const { nome, email, cpf } = req.body ?? {};

  if (!Number.isInteger(id)) {
    return res.status(404).json({ erro: 'Não encontrado' });
  }
  if (email !== undefined && !EMAIL_REGEX.test(email)) {
    return res.status(400).json({ erro: 'E-mail inválido' });
  }
  if (cpf !== undefined && soDigitos(cpf).length !== 11) {
    return res.status(400).json({ erro: 'CPF deve ter 11 dígitos' });
  }

  if (email) {
    const existente = await repo.buscarPorEmail(email);
    if (existente && existente.id !== id) {
      return res.status(409).json({ erro: 'E-mail já cadastrado' });
    }
  }

  const usuario = await repo.atualizar(id, {
    nome,
    email,
    cpf: cpf !== undefined ? soDigitos(cpf) : undefined,
  });
  if (!usuario) {
    return res.status(404).json({ erro: 'Não encontrado' });
  }
  return res.status(200).json(usuario);
}

export async function remover(req, res) {
  const id = Number(req.params.id);
  const removido = Number.isInteger(id) ? await repo.remover(id) : false;
  if (!removido) {
    return res.status(404).json({ erro: 'Não encontrado' });
  }
  return res.sendStatus(204);
}