import json, uuid, base64, os

DESTINO = os.path.dirname(os.path.abspath(__file__))

def b64(d):
    return base64.urlsafe_b64encode(json.dumps(d, separators=(',', ':')).encode()).decode().rstrip('=')

token_expirado = '.'.join([
    b64({"alg": "HS256", "typ": "JWT"}),
    b64({"sub": 1, "email": "expirado@teste.com", "iat": 1577836800, "exp": 1577840400}),
    "assinatura-de-token-expirado-de-teste",
])

def script(tipo, linhas):
    return {"listen": tipo, "script": {"type": "text/javascript", "exec": linhas.strip("\n").split("\n")}}

def url(caminho):
    partes = [p for p in caminho.strip("/").split("/") if p]
    return {"raw": "{{baseUrl}}/" + "/".join(partes), "host": ["{{baseUrl}}"], "path": partes}

def req(nome, metodo, caminho, corpo=None, bruto=False, auth="colecao", token_var=None, pre=None, teste=None, descricao=None):
    r = {"method": metodo, "header": [], "url": url(caminho)}
    if corpo is not None:
        raw = corpo if bruto else json.dumps(corpo, ensure_ascii=False, indent=2)
        r["body"] = {"mode": "raw", "raw": raw, "options": {"raw": {"language": "json"}}}
    if auth == "nenhuma":
        r["auth"] = {"type": "noauth"}
    elif auth == "variavel":
        r["auth"] = {"type": "bearer", "bearer": [{"key": "token", "value": "{{%s}}" % token_var, "type": "string"}]}
    if descricao:
        r["description"] = descricao
    item = {"name": nome, "request": r, "response": []}
    eventos = []
    if pre:
        eventos.append(script("prerequest", pre))
    if teste:
        eventos.append(script("test", teste))
    if eventos:
        item["event"] = eventos
    return item

SEM_SENHA = """
pm.test("não devolve a senha", () => {
  const corpo = pm.response.json();
  pm.expect(corpo).to.not.have.property("senha");
  pm.expect(corpo).to.not.have.property("senhaHash");
  pm.expect(corpo).to.not.have.property("senha_hash");
});
"""

def status(codigo, nome=None):
    nome = nome or "status é %d" % codigo
    return 'pm.test("%s", () => {\n  pm.response.to.have.status(%d);\n});\n' % (nome, codigo)

def erro_eh(msg):
    return 'pm.test("mensagem de erro: %s", () => {\n  pm.expect(pm.response.json().erro).to.eql("%s");\n});\n' % (msg, msg)

RAND = 'const rand = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");\n'

usuarios = [
    req("1. POST /usuarios — todos os campos válidos", "POST", "/usuarios", auth="nenhuma",
        corpo={"nome": "Ana Souza", "email": "{{emailCriado}}", "senha": "{{senhaCriada}}", "cpf": "{{cpfCriado}}"},
        pre=RAND + """
pm.collectionVariables.set("emailCriado", "ana" + Date.now() + "@teste.com");
pm.collectionVariables.set("cpfCriado", rand(11));
pm.collectionVariables.set("senhaCriada", "Senha@1234");
pm.environment.set("token", "");
""",
        teste=status(201) + SEM_SENHA + """
pm.test("devolve id numérico e o e-mail enviado", () => {
  const corpo = pm.response.json();
  pm.expect(corpo.id).to.be.a("number");
  pm.expect(corpo.email).to.eql(pm.collectionVariables.get("emailCriado"));
});

pm.environment.set("idCriado", pm.response.json().id);
""",
        descricao="Esperado: 201 + usuário sem senha. Guarda o id em {{idCriado}}."),
    req("2. POST /usuarios — mesmo e-mail do #1", "POST", "/usuarios", auth="nenhuma",
        corpo={"nome": "Ana Souza", "email": "{{emailCriado}}", "senha": "{{senhaCriada}}", "cpf": "{{cpfTmp}}"},
        teste=status(409) + erro_eh("E-mail já cadastrado"),
        descricao="Esperado: 409 E-mail já cadastrado."),
    req("3. POST /usuarios — sem o campo cpf", "POST", "/usuarios", auth="nenhuma",
        corpo={"nome": "Ana Souza", "email": "{{emailTmp}}", "senha": "{{senhaCriada}}"},
        teste=status(400) + erro_eh("Campos obrigatórios"),
        descricao="Esperado: 400 Campos obrigatórios."),
    req("4. POST /usuarios — body não é JSON válido", "POST", "/usuarios", auth="nenhuma",
        corpo='{"nome": "Ana",', bruto=True,
        teste=status(400) + erro_eh("JSON inválido"),
        descricao="Resposta prevista: 400 JSON inválido (tratador global de erros)."),
    req("5. GET /usuarios — lista", "GET", "/usuarios",
        teste=status(200) + """
pm.test("é uma lista", () => {
  pm.expect(pm.response.json()).to.be.an("array");
});

pm.test("nenhum item traz a senha", () => {
  const lista = pm.response.json();
  pm.expect(lista.every((u) => !("senhaHash" in u) && !("senha" in u))).to.eql(true);
});
""",
        descricao="Esperado: 200 + lista (rota protegida; usa {{token}})."),
    req("6. GET /usuarios/999 — id inexistente", "GET", "/usuarios/999",
        teste=status(404) + erro_eh("Não encontrado"),
        descricao="Resposta prevista: 404 Não encontrado."),
    req("7. PUT /usuarios/{{idCriado}} — altera o nome", "PUT", "/usuarios/{{idCriado}}",
        corpo={"nome": "Ana S."},
        teste=status(200) + """
pm.test("nome foi alterado", () => {
  pm.expect(pm.response.json().nome).to.eql("Ana S.");
});

""" + SEM_SENHA,
        descricao="Esperado: 200 + nome alterado."),
    req("8. DELETE /usuarios/{{idCriado}}", "DELETE", "/usuarios/{{idCriado}}",
        teste=status(204) + """
pm.test("sem corpo na resposta", () => {
  pm.expect(pm.response.text()).to.eql("");
});
""",
        descricao="Resposta prevista: 204 No Content."),
    req("9. DELETE /usuarios/{{idCriado}} — de novo", "DELETE", "/usuarios/{{idCriado}}",
        teste=status(404) + erro_eh("Não encontrado"),
        descricao="Resposta prevista: 404 (o usuário já foi apagado)."),
]

pasta_usuarios = {
    "name": "Usuários",
    "item": usuarios,
    "event": [script("prerequest", """
const email = pm.collectionVariables.get("emailCriado");
const senha = pm.collectionVariables.get("senhaCriada");
const executando1 = pm.info.requestName.indexOf("1.") === 0;

if (!executando1 && email && !pm.environment.get("token")) {
  pm.sendRequest({
    url: pm.environment.get("baseUrl") + "/auth/login",
    method: "POST",
    header: { "Content-Type": "application/json" },
    body: { mode: "raw", raw: JSON.stringify({ email: email, senha: senha }) }
  }, (erro, resposta) => {
    if (!erro && resposta.code === 200) {
      pm.environment.set("token", resposta.json().token);
    }
  });
}
""")],
}

auth = [
    req("Preparação — cadastra o usuário usado nos testes de login", "POST", "/usuarios", auth="nenhuma",
        corpo={"nome": "Bruno Lima", "email": "{{emailLogin}}", "senha": "{{senhaLogin}}", "cpf": "{{cpfLogin}}"},
        pre=RAND + """
pm.collectionVariables.set("emailLogin", "bruno" + Date.now() + "@teste.com");
pm.collectionVariables.set("cpfLogin", rand(11));
pm.collectionVariables.set("senhaLogin", "Senha@1234");
""",
        teste=status(201),
        descricao="Passo de preparação: cria um usuário que NÃO é apagado, para os cenários 10 a 15."),
    req("10. POST /auth/login — e-mail e senha corretos", "POST", "/auth/login", auth="nenhuma",
        corpo={"email": "{{emailLogin}}", "senha": "{{senhaLogin}}"},
        teste=status(200) + """
pm.test("devolve um token", () => {
  pm.expect(pm.response.json().token).to.be.a("string").and.not.empty;
});

pm.environment.set("token", pm.response.json().token);
""",
        descricao="Esperado: 200 + { token }. Guarda o token no environment."),
    req("11. POST /auth/login — senha errada", "POST", "/auth/login", auth="nenhuma",
        corpo={"email": "{{emailLogin}}", "senha": "SenhaErrada99"},
        teste=status(401) + erro_eh("Credenciais inválidas") + """
pm.collectionVariables.set("mensagemLogin", pm.response.json().erro);
""",
        descricao="Esperado: 401 Credenciais inválidas."),
    req("12. POST /auth/login — e-mail que não existe", "POST", "/auth/login", auth="nenhuma",
        corpo={"email": "ninguem@naoexiste.com", "senha": "Senha@1234"},
        teste=status(401) + """
pm.test("mesma mensagem do cenário 11 (não revela quais e-mails existem)", () => {
  pm.expect(pm.response.json().erro).to.eql(pm.collectionVariables.get("mensagemLogin"));
});
""",
        descricao="Esperado: 401 com a MESMA mensagem do cenário 11."),
    req("13. GET /usuarios — sem token", "GET", "/usuarios", auth="nenhuma",
        teste=status(401),
        descricao="Esperado: 401."),
    req("14. GET /usuarios — token com 1 letra alterada", "GET", "/usuarios", auth="variavel", token_var="tokenAlterado",
        pre="""
const token = pm.environment.get("token") || "";
const partes = token.split(".");
const assinatura = partes[2] || "";
const trocada = assinatura.slice(0, 10) + (assinatura[10] === "A" ? "B" : "A") + assinatura.slice(11);
pm.collectionVariables.set("tokenAlterado", partes[0] + "." + partes[1] + "." + trocada);
""",
        teste=status(401),
        descricao="Resposta prevista: 401 (a assinatura deixa de bater)."),
    req("15. GET /usuarios — token expirado", "GET", "/usuarios", auth="variavel", token_var="tokenExpirado",
        teste=status(401),
        descricao="Resposta prevista: 401. O token enviado tem 'exp' no passado. Para provar a expiração de verdade, troque expiresIn por '5s' no auth.controller.js, faça o login, espere 6 s e chame a rota (depois volte para '1h')."),
]

pasta_auth = {"name": "Auth", "item": auth}

def criar_usuario(nome, corpo, codigo, extra_teste="", pre=""):
    return req(nome, "POST", "/usuarios", auth="nenhuma", corpo=corpo, pre=pre, teste=status(codigo) + extra_teste)

ataques = [
    req("M1. Login com SQL injection no e-mail", "POST", "/auth/login", auth="nenhuma",
        corpo={"email": "' OR '1'='1", "senha": "qualquer123"},
        teste=status(401) + 'pm.test("não devolve token", () => {\n  pm.expect(pm.response.json()).to.not.have.property("token");\n});\n',
        descricao="Por que (ainda) não há risco? Porque a consulta usa placeholder (?)."),
    criar_usuario("M2. Nome com 5.000 caracteres", {"nome": "{{nomeGrande}}", "email": "{{emailTmp}}", "senha": "Senha@1234", "cpf": "{{cpfTmp}}"}, 400,
                  pre='pm.collectionVariables.set("nomeGrande", "a".repeat(5000));\n'),
    criar_usuario("M3. Nome com exatamente 120 caracteres (limite)", {"nome": "{{nomeLimite}}", "email": "{{emailTmp}}", "senha": "Senha@1234", "cpf": "{{cpfTmp}}"}, 201,
                  pre='pm.collectionVariables.set("nomeLimite", "a".repeat(120));\n'),
    criar_usuario("M4. Nome com 121 caracteres", {"nome": "{{nomeLimite121}}", "email": "{{emailTmp}}", "senha": "Senha@1234", "cpf": "{{cpfTmp}}"}, 400,
                  pre='pm.collectionVariables.set("nomeLimite121", "a".repeat(121));\n'),
    criar_usuario("M5. Senha com 7 caracteres", {"nome": "Teste Limite", "email": "{{emailTmp}}", "senha": "1234567", "cpf": "{{cpfTmp}}"}, 400),
    criar_usuario("M6. Senha com 8 caracteres", {"nome": "Teste Limite", "email": "{{emailTmp}}", "senha": "12345678", "cpf": "{{cpfTmp}}"}, 201),
    criar_usuario("M7. Body com \"id\": 1 (o id deve ser ignorado)", {"id": 1, "nome": "Teste Id", "email": "{{emailTmp}}", "senha": "Senha@1234", "cpf": "{{cpfTmp}}"}, 201,
                  extra_teste='pm.test("o id enviado foi ignorado", () => {\n  pm.expect(pm.response.json().id).to.not.eql(1);\n});\n'),
    criar_usuario("M8. Body com \"admin\": true (mass assignment)", {"admin": True, "nome": "Teste Admin", "email": "{{emailTmp}}", "senha": "Senha@1234", "cpf": "{{cpfTmp}}"}, 201,
                  extra_teste='pm.test("o campo admin não existe na resposta", () => {\n  pm.expect(pm.response.json()).to.not.have.property("admin");\n});\n'),
    criar_usuario("M9. Tipo errado: nome numérico", {"nome": 123, "email": "{{emailTmp}}", "senha": "Senha@1234", "cpf": "{{cpfTmp}}"}, 400),
    criar_usuario("M10. Tipo errado: e-mail null", {"nome": "Teste Tipo", "email": None, "senha": "Senha@1234", "cpf": "{{cpfTmp}}"}, 400),
    criar_usuario("M11. Body é uma lista em vez de objeto", [], 400),
    criar_usuario("M12. CPF com máscara (deve gravar só dígitos)", {"nome": "Teste Mascara", "email": "{{emailTmp}}", "senha": "Senha@1234", "cpf": "{{cpfMascara}}"}, 201,
                  pre='const d = pm.collectionVariables.get("cpfTmp");\npm.collectionVariables.set("cpfMascara", d.slice(0, 3) + "." + d.slice(3, 6) + "." + d.slice(6, 9) + "-" + d.slice(9));\n',
                  extra_teste='pm.test("CPF gravado só com 11 dígitos", () => {\n  pm.expect(pm.response.json().cpf).to.match(/^\\d{11}$/);\n});\n'),
    criar_usuario("M13. CPF repetido com outro e-mail", {"nome": "Teste Cpf", "email": "{{emailTmp}}", "senha": "Senha@1234", "cpf": "{{cpfLogin}}"}, 409),
    req("M14. Login com e-mail enviado como objeto", "POST", "/auth/login", auth="nenhuma",
        corpo={"email": {}, "senha": "Senha@1234"}, teste=status(400)),
]
pasta_ataques = {"name": "Missão 07 — ataque à própria API", "item": ataques}

colecao = {
    "info": {
        "_postman_id": str(uuid.uuid4()),
        "name": "UniAcesso API",
        "description": "Collection do projeto UniAcesso (login e cadastro de usuários). Selecione o environment 'Local' e rode a collection inteira no Collection Runner. A API e o MySQL precisam estar no ar.",
        "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    "auth": {"type": "bearer", "bearer": [{"key": "token", "value": "{{token}}", "type": "string"}]},
    "event": [script("prerequest", RAND + """
pm.collectionVariables.set("emailTmp", "tmp" + Date.now() + rand(4) + "@teste.com");
pm.collectionVariables.set("cpfTmp", rand(11));
""")],
    "variable": [
        {"key": "senhaCriada", "value": "Senha@1234"},
        {"key": "tokenExpirado", "value": token_expirado},
    ],
    "item": [pasta_usuarios, pasta_auth, pasta_ataques],
}

ambiente = {
    "id": str(uuid.uuid4()),
    "name": "Local",
    "values": [
        {"key": "baseUrl", "value": "http://localhost:3000", "type": "default", "enabled": True},
        {"key": "token", "value": "", "type": "default", "enabled": True},
        {"key": "idCriado", "value": "", "type": "default", "enabled": True},
    ],
    "_postman_variable_scope": "environment",
}

with open(os.path.join(DESTINO, "UniAcesso-API.postman_collection.json"), "w", encoding="utf-8") as f:
    json.dump(colecao, f, ensure_ascii=False, indent=2)
with open(os.path.join(DESTINO, "Local.postman_environment.json"), "w", encoding="utf-8") as f:
    json.dump(ambiente, f, ensure_ascii=False, indent=2)
print("ok", len(usuarios), len(auth), len(ataques))