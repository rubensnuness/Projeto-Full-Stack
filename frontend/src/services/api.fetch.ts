import type { NovoUsuario, Usuario } from './tipos';

const API = import.meta.env.VITE_API_URL;

async function requisitar<T>(
  caminho: string,
  opcoes: RequestInit = {},
  comToken = false
): Promise<T> {
  const headers = new Headers(opcoes.headers);
  if (opcoes.body) headers.set('Content-Type', 'application/json');
  const token = localStorage.getItem('token');
  if (comToken && token) headers.set('Authorization', `Bearer ${token}`);

  const sinais = [AbortSignal.timeout(8000)];
  if (opcoes.signal) sinais.push(opcoes.signal);

  let res: Response;
  try {
    res = await fetch(`${API}${caminho}`, {
      ...opcoes,
      headers,
      signal: AbortSignal.any(sinais),
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new Error('Não foi possível conectar ao servidor. Tente novamente.', { cause: e });
  }

  const dados = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && comToken) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    throw new Error(dados.erro ?? 'Erro inesperado');
  }
  return dados as T;
}

export function login(email: string, senha: string) {
  return requisitar<{ token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, senha }),
  });
}

export function cadastrar(dados: NovoUsuario) {
  return requisitar<Usuario>('/usuarios', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

export function listarUsuarios(signal?: AbortSignal) {
  return requisitar<Usuario[]>('/usuarios', { signal }, true);
}