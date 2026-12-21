import http from 'k6/http';
import { check, group } from 'k6';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

const JSON_HEADERS = { headers: { 'Content-Type': 'application/json' } };

export const THRESHOLDS = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<800'],
  checks: ['rate>0.99'],
  'http_req_duration{endpoint:listar_produtos}': ['p(95)<800'],
  'http_req_duration{endpoint:login}': ['p(95)<1000'],
};

export function criarUsuarioDeTeste() {
  const email = `k6.${Date.now()}.${Math.floor(Math.random() * 1e6)}@teste.com`;
  const senha = 'k6Senha123';
  const res = http.post(
    `${BASE_URL}/usuarios`,
    JSON.stringify({ nome: 'Usuario k6', email, password: senha, administrador: 'false' }),
    JSON_HEADERS
  );
  check(res, { 'setup: usuário criado (201)': (r) => r.status === 201 });
  return { email, senha, id: res.json('_id') };
}

export function excluirUsuarioDeTeste(usuario) {
  if (usuario && usuario.id) {
    http.del(`${BASE_URL}/usuarios/${usuario.id}`);
  }
}

export function jornadaDoCliente(usuario) {
  group('Listar produtos', () => {
    const res = http.get(`${BASE_URL}/produtos`, { tags: { endpoint: 'listar_produtos' } });
    check(res, {
      'produtos: status 200': (r) => r.status === 200,
      'produtos: retorna lista': (r) => Array.isArray(r.json('produtos')),
    });
  });

  group('Login', () => {
    const res = http.post(
      `${BASE_URL}/login`,
      JSON.stringify({ email: usuario.email, password: usuario.senha }),
      Object.assign({ tags: { endpoint: 'login' } }, JSON_HEADERS)
    );
    check(res, {
      'login: status 200': (r) => r.status === 200,
      'login: retorna token Bearer': (r) => String(r.json('authorization')).startsWith('Bearer '),
    });
  });

  group('Buscar usuário por ID', () => {
    const res = http.get(`${BASE_URL}/usuarios/${usuario.id}`, { tags: { endpoint: 'buscar_usuario' } });
    check(res, {
      'usuário: status 200': (r) => r.status === 200,
      'usuário: e-mail confere': (r) => r.json('email') === usuario.email,
    });
  });
}

export function gerarRelatorio(nome) {
  return (data) => ({
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
    [`relatorio/${nome}.json`]: JSON.stringify(data, null, 2),
    [`relatorio/${nome}.txt`]: textSummary(data, { indent: ' ', enableColors: false }),
  });
}
