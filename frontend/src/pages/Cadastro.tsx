import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { CampoTexto } from '../components/CampoTexto';
import {
  validarNome,
  validarEmail,
  validarSenhaForte,
  cpfValido,
  mascaraCpf,
  somenteDigitos,
} from '../utils/validacoes';
import { cadastrarMock as cadastrar } from '../services/mock';

type Campo = 'nome' | 'email' | 'senha' | 'cpf';

type ConfigCampo = {
  name: Campo;
  label: string;
  type?: string;
  inputMode?: 'text' | 'numeric' | 'email';
  placeholder?: string;
};

const campos: ConfigCampo[] = [
  { name: 'nome', label: 'Nome completo' },
  { name: 'email', label: 'E-mail', type: 'email' },
  { name: 'cpf', label: 'CPF', inputMode: 'numeric', placeholder: '000.000.000-00' },
  { name: 'senha', label: 'Senha', type: 'password' },
];

const vazio = { nome: '', email: '', senha: '', cpf: '' };

const regras: Record<Campo, (v: string) => string> = {
  nome: validarNome,
  email: validarEmail,
  senha: validarSenhaForte,
  cpf: (v) => (cpfValido(v) ? '' : 'CPF inválido'),
};

export default function Cadastro() {
  const navigate = useNavigate();
  const [form, setForm] = useState(vazio);
  const [erros, setErros] = useState<Partial<Record<Campo, string>>>({});
  const [tocado, setTocado] = useState<Partial<Record<Campo, boolean>>>({});
  const [enviando, setEnviando] = useState(false);
  const [erroGeral, setErroGeral] = useState('');

  const formValido = campos.every((c) => !regras[c.name](form[c.name]));

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const name = e.target.name as Campo;
    const value = name === 'cpf' ? mascaraCpf(e.target.value) : e.target.value;
    setForm((f) => ({ ...f, [name]: value }));
    setErros((er) => ({ ...er, [name]: regras[name](value) }));
  }

  function handleBlur(e: React.FocusEvent<HTMLInputElement>) {
    const name = e.target.name as Campo;
    setTocado((t) => ({ ...t, [name]: true }));
    setErros((er) => ({ ...er, [name]: regras[name](form[name]) }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: Partial<Record<Campo, string>> = {};
    campos.forEach((c) => {
      novos[c.name] = regras[c.name](form[c.name]);
    });
    setErros(novos);
    setTocado({ nome: true, email: true, senha: true, cpf: true });
    if (campos.some((c) => novos[c.name])) return;

    setEnviando(true);
    setErroGeral('');
    try {
      await cadastrar({
        nome: form.nome.trim(),
        email: form.email.trim(),
        senha: form.senha,
        cpf: somenteDigitos(form.cpf),
      });
      navigate('/login', { state: { msg: 'Conta criada com sucesso! Faça seu login.' } });
    } catch (err) {
      setErroGeral((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="auth">
      <aside className="auth-painel">
        <h2>Crie sua conta.</h2>
        <p>UniAcesso</p>
      </aside>

      <main className="auth-area">
        <form className="auth-form auth-form-larga" onSubmit={handleSubmit} noValidate>
          <h1>Criar conta</h1>

          {erroGeral && <p className="erro-geral" role="alert">{erroGeral}</p>}

          <div className="grade">
            {campos.map((c) => (
              <CampoTexto
                key={c.name}
                label={c.label}
                name={c.name}
                type={c.type}
                inputMode={c.inputMode}
                placeholder={c.placeholder}
                value={form[c.name]}
                onChange={handleChange}
                onBlur={handleBlur}
                erro={tocado[c.name] ? erros[c.name] : ''}
              />
            ))}
          </div>

          <button className="btn" disabled={!formValido || enviando}>
            {enviando ? 'Cadastrando…' : 'Cadastrar'}
          </button>

          <p>
            Já tem conta? <Link to="/login">Entrar</Link>
          </p>
        </form>
      </main>
    </div>
  );
}
