export type Usuario = {
  id: number;
  nome: string;
  email: string;
  cpf: string;
  criadoEm: string;
};

export type NovoUsuario = {
  nome: string;
  email: string;
  senha: string;
  cpf: string;
};
