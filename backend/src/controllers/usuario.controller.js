import bcrypt from 'bcrypt';
import repo from '../repositories/usuario.repository.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const soDigitos = (valor) => valor.replace(/\D/g, '');
const ehTexto = (valor) => typeof valor === 'string';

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
  if (![nome, email, senha, cpf].every(ehTexto)) {
    return res.status(400).json({ erro: 'Todos os campos devem ser texto' });
  }

  const nomeLimpo = nome.trim();
  const emailLimpo = email.trim();
  const cpfLimpo = soDigitos(cpf);

  if (!nomeLimpo) {
    return res.status(400).json({ erro: 'Campos obrigatórios' });
  }
  if (nomeLimpo.length > 120) {
    return res.status(400).json({ erro: 'O nome deve ter no máximo 120 caracteres' });
  }
  if (emailLimpo.length > 160 || !EMAIL_REGEX.test(emailLimpo)) {
    return res.status(400).json({ erro: 'E-mail inválido' });
  }
  if (senha.length < 8 || senha.length > 72) {
    return res.status(400).json({ erro: 'A senha deve ter entre 8 e 72 caracteres' });
  }
  if (cpfLimpo.length !== 11) {
    return res.status(400).json({ erro: 'CPF deve ter 11 dígitos' });
  }

  if (await repo.buscarPorEmail(emailLimpo)) {
    return res.status(409).json({ erro: 'E-mail já cadastrado' });
  }

  const senhaHash = await bcrypt.hash(senha, 10);

  try {
    const usuario = await repo.criar({
      nome: nomeLimpo,
      email: emailLimpo,
      senhaHash,
      cpf: cpfLimpo,
    });
    return res.status(201).json(usuario);
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'E-mail ou CPF já cadastrado' });
    }
    throw erro;
  }
}

export async function atualizar(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(404).json({ erro: 'Não encontrado' });
  }

  const { nome, email, cpf } = req.body ?? {};
  const novos = {};

  if (nome !== undefined) {
    if (!ehTexto(nome) || !nome.trim()) {
      return res.status(400).json({ erro: 'Nome inválido' });
    }
    if (nome.trim().length > 120) {
      return res.status(400).json({ erro: 'O nome deve ter no máximo 120 caracteres' });
    }
    novos.nome = nome.trim();
  }

  if (email !== undefined) {
    if (!ehTexto(email) || email.trim().length > 160 || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ erro: 'E-mail inválido' });
    }
    novos.email = email.trim();
  }

  if (cpf !== undefined) {
    if (!ehTexto(cpf) || soDigitos(cpf).length !== 11) {
      return res.status(400).json({ erro: 'CPF deve ter 11 dígitos' });
    }
    novos.cpf = soDigitos(cpf);
  }

  if (Object.keys(novos).length === 0) {
    return res.status(400).json({ erro: 'Informe ao menos um campo para atualizar' });
  }

  if (novos.email) {
    const existente = await repo.buscarPorEmail(novos.email);
    if (existente && existente.id !== id) {
      return res.status(409).json({ erro: 'E-mail já cadastrado' });
    }
  }

  try {
    const usuario = await repo.atualizar(id, novos);
    if (!usuario) {
      return res.status(404).json({ erro: 'Não encontrado' });
    }
    return res.status(200).json(usuario);
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'E-mail ou CPF já cadastrado' });
    }
    throw erro;
  }
}

export async function remover(req, res) {
  const id = Number(req.params.id);
  const removido = Number.isInteger(id) ? await repo.remover(id) : false;
  if (!removido) {
    return res.status(404).json({ erro: 'Não encontrado' });
  }
  return res.sendStatus(204);
}
