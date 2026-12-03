import type { NovoUsuario, Usuario } from './tipos';

const espera = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function loginMock(email: string, senha: string) {
  await espera(800);
  if (email === 'ana@email.com' && senha === 'Segura@123') {
    return { token: 'token-falso' };
  }
  throw new Error('Credenciais inválidas');
}

export async function cadastrarMock(dados: NovoUsuario): Promise<Usuario> {
  await espera(800);
  if (dados.email === 'teste@teste.com') {
    throw new Error('E-mail já cadastrado');
  }
  return {
    id: 99,
    nome: dados.nome,
    email: dados.email,
    cpf: dados.cpf,
    criadoEm: new Date().toISOString(),
  };
}
