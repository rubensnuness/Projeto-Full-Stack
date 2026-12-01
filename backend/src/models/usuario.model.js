export default class Usuario {
  constructor({ id, nome, email, senhaHash, cpf, criadoEm }) {
    this.id = id;
    this.nome = nome;
    this.email = email;
    this.senhaHash = senhaHash;
    this.cpf = cpf;
    this.criadoEm = criadoEm;
  }

  static fromRow(row) {
    return new Usuario({
      id: row.id,
      nome: row.nome,
      email: row.email,
      senhaHash: row.senha_hash,
      cpf: row.cpf,
      criadoEm: row.criado_em,
    });
  }

  toJSON() {
    const { senhaHash, ...publico } = this;
    return publico;
  }
}
