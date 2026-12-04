# UniAcesso

Aplicação full stack de **login e cadastro de usuários**, construída como projeto acadêmico (UniFacisa).

| Camada     | Tecnologias                                      |
|------------|--------------------------------------------------|
| Backend    | Node.js · Express · JWT · bcrypt · mysql2        |
| Banco      | MySQL 8 (Docker)                                 |
| Frontend   | React 19 · TypeScript · Vite · React Router      |
| Testes     | Postman (collection + environment + scripts)     |

---

## Funcionalidades

- Cadastro de usuário com validação completa (nome, e-mail, senha forte e CPF com dígitos verificadores)
- Login com JWT (token válido por 1 hora)
- Listagem de usuários em rota protegida
- Rate limiting no endpoint de login
- Senhas armazenadas apenas como hash bcrypt
- SQL parametrizado (proteção contra SQL Injection)
- Interface responsiva com feedback visual de erros em tempo real

---

## Estrutura do projeto

```
projeto full-stack/
├── backend/
│   ├── server.js                 # Entrada da API
│   ├── package.json
│   ├── .env                      # Variáveis do backend (não versionar)
│   └── src/
│       ├── database/
│       │   └── connection.js     # Pool MySQL
│       ├── models/
│       ├── repositories/
│       ├── controllers/
│       ├── routes/
│       └── middlewares/
├── frontend/
│   ├── src/
│   │   ├── pages/                # Login, Cadastro, Usuarios, NaoEncontrada
│   │   ├── components/           # CampoTexto, RotaProtegida
│   │   ├── services/             # api.ts, api.fetch.ts, tipos.ts
│   │   └── utils/                # validacoes.ts (CPF, e-mail, senha…)
│   ├── .env                      # VITE_API_URL
│   └── .env.example
├── database/
│   └── init.sql                  # Cria tabela + usuário da aplicação
├── postman/
│   ├── UniAcesso-API.postman_collection.json
│   └── Local.postman_environment.json
├── docker-compose.yml
└── .env                          # MYSQL_ROOT_PASSWORD (raiz)
```

---

## Pré-requisitos

- [Node.js](https://nodejs.org/) 20+ (recomendado LTS)
- [Docker](https://www.docker.com/) + Docker Compose
- [Postman](https://www.postman.com/)

---

## Como rodar

### 1. Banco de dados (Docker)

Na raiz do projeto:

```bash
docker compose up -d
```

Isso sobe o MySQL na porta **3307**, cria o banco `fullstack_db`, a tabela `usuarios` e o usuário `app`.

Verifique se está saudável:

```bash
docker compose ps
docker compose logs mysql
```

### 2. Backend

```bash
cd backend
npm install
npm run dev
```

A API sobe em **http://localhost:3000**.

Endpoints úteis de saúde:

- `GET /health` → status da API
- `GET /health/db` → testa a conexão com o MySQL

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Abra **http://localhost:5173**.

O frontend já está configurado para falar com a API em `http://localhost:3000` (veja `frontend/.env`).

---

## Variáveis de ambiente

### Raiz (`.env`) — usado pelo Docker

```env
MYSQL_ROOT_PASSWORD=sua_senha_root_aqui
```

### Backend (`backend/.env`)

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3307
DB_USER=app
DB_PASSWORD=sua_senha_do_app_aqui
DB_NAME=fullstack_db
JWT_SECRET=um_segredo_longo_e_aleatorio
```

> **Importante:** nunca versionar o `.env` real. O `JWT_SECRET` e as senhas devem ser fortes em produção.

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:3000
```

---

## API — principais rotas

| Método | Rota              | Auth     | Descrição                    |
|--------|-------------------|----------|------------------------------|
| POST   | `/auth/login`     | Pública  | Retorna `{ token }`          |
| POST   | `/usuarios`       | Pública  | Cria usuário                 |
| GET    | `/usuarios`       | Bearer   | Lista usuários               |
| GET    | `/usuarios/:id`   | Bearer   | Busca por id                 |
| PUT    | `/usuarios/:id`   | Bearer   | Atualiza dados               |
| DELETE | `/usuarios/:id`   | Bearer   | Remove usuário               |

Exemplo de login:

```http
POST /auth/login
Content-Type: application/json

{
  "email": "ana@email.com",
  "senha": "Senha123"
}
```

---

## Testes com Postman

1. Importe os arquivos da pasta `postman/`:
   - Collection: `UniAcesso-API.postman_collection.json`
   - Environment: `Local.postman_environment.json`
2. Selecione o environment **Local**
3. Rode a collection (Collection Runner)

Os scripts de post-response já salvam o `token` e o `idCriado` automaticamente.

---

## Fluxo de uso

1. Acesse `/cadastro` e crie uma conta (nome completo, e-mail, CPF válido e senha com no mínimo 8 caracteres, 1 maiúscula e 1 número).
2. Após o cadastro você é redirecionado para `/login`.
3. Faça login → o token é guardado no `localStorage` e você vai para `/usuarios`.
4. A rota `/usuarios` só funciona com token válido. Sem token (ou com token expirado/inválido) volta para o login.
5. Botão **Sair** remove o token e redireciona.

---

## Scripts úteis

### Backend
```bash
npm run dev     # desenvolvimento (watch + .env)
npm start       # produção
```

### Frontend
```bash
npm run dev     # servidor de desenvolvimento
npm run build   # build de produção → pasta dist/
npm run preview # pré-visualiza o build
```

### Docker
```bash
docker compose up -d          # sobe
docker compose down           # para (mantém dados)
docker compose down -v        # para e apaga o volume (cuidado!)
docker compose logs -f mysql  # acompanha logs
```

---

## Segurança implementada

- Senhas nunca são salvas em texto puro (bcrypt, cost 10)
- JWT com expiração de 1 hora
- Rate limit no login (20 tentativas / 15 min)
- Queries sempre com placeholders (`?`)
- CORS restrito à origem do frontend (`http://localhost:5173`)
- Validação de tipos e limites no backend e no frontend
- Token inválido/expirado remove o token e redireciona para login

---

## Próximos passos (opcional)

- Testes automatizados (Jest + Supertest)
- Cookies `httpOnly` em vez de `localStorage`
- Deploy (backend + frontend + banco)
- Refresh token
- Página de edição de perfil

---

## Autor 
Rubens Nunes de Almeida
---

## Projeto desenvolvido como parte do roteiro **UniAcesso — Login e cadastro de usuários**.
