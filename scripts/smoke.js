import { sleep } from 'k6';
import { THRESHOLDS, criarUsuarioDeTeste, excluirUsuarioDeTeste, jornadaDoCliente, gerarRelatorio } from '../lib/serverest.js';

export const options = {
  vus: 1,
  duration: '30s',
  thresholds: THRESHOLDS,
};

export function setup() {
  return criarUsuarioDeTeste();
}

export default function (usuario) {
  jornadaDoCliente(usuario);
  sleep(1);
}

export function teardown(usuario) {
  excluirUsuarioDeTeste(usuario);
}

export const handleSummary = gerarRelatorio('smoke');
