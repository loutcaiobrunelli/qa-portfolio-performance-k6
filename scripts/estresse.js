import { sleep } from 'k6';
import { THRESHOLDS, criarUsuarioDeTeste, excluirUsuarioDeTeste, jornadaDoCliente, gerarRelatorio } from '../lib/serverest.js';

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '30s', target: 20 },
    { duration: '30s', target: 30 },
    { duration: '30s', target: 30 },
    { duration: '20s', target: 0 },
  ],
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

export const handleSummary = gerarRelatorio('estresse');
