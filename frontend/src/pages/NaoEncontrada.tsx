import { Link } from 'react-router';

export default function NaoEncontrada() {
  return (
    <main className="pagina centro">
      <h1>Página não encontrada</h1>
      <p>
        <Link to="/login">Voltar para o login</Link>
      </p>
    </main>
  );
}
