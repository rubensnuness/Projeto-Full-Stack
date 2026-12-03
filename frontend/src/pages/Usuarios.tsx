import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { listarUsuarios } from '../services/api';
import type { Usuario } from '../services/tipos';
import { mascaraCpf } from '../utils/validacoes';

export default function Usuarios() {
  const navigate = useNavigate();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const controle = new AbortController();

    listarUsuarios(controle.signal)
      .then(setUsuarios)
      .catch((e) => {
        if (e.name !== 'AbortError') setErro(e.message);
      })
      .finally(() => {
        if (!controle.signal.aborted) setCarregando(false);
      });

    return () => controle.abort();
  }, []);

  function sair() {
    localStorage.removeItem('token');
    navigate('/login', { replace: true });
  }

  return (
    <main className="pagina">
      <div className="topo">
        <h1>Usuários</h1>
        <button className="btn-sec" onClick={sair}>Sair</button>
      </div>

      {carregando && <p>Carregando…</p>}
      {erro && <p className="msg-erro">{erro}</p>}

      {!carregando && !erro && (
        <div className="tabela-area">
          <table className="tabela">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>CPF</th>
                <th>Cadastrado em</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td>{u.nome}</td>
                  <td>{u.email}</td>
                  <td>{mascaraCpf(u.cpf)}</td>
                  <td>{new Date(u.criadoEm).toLocaleDateString('pt-BR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
