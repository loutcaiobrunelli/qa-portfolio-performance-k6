# QA Portfolio – Testes de Performance (k6)

[![Testes de performance (k6)](https://github.com/loutcaiobrunelli/qa-portfolio-performance-k6/actions/workflows/k6.yml/badge.svg)](https://github.com/loutcaiobrunelli/qa-portfolio-performance-k6/actions/workflows/k6.yml)

Testes de performance com **k6** na [ServeRest](https://github.com/ServeRest/ServeRest), API de estudo que simula uma loja virtual. É a mesma API do meu projeto de [testes funcionais de API](https://github.com/loutcaiobrunelli/qa-portfolio-api-serverest): aqui o foco é o comportamento dela com vários usuários ao mesmo tempo.

## Objetivo

Medir tempo de resposta e taxa de erro da jornada principal de um cliente (listar produtos → fazer login → consultar o próprio cadastro) em três cenários, com critérios de aprovação definidos antes da execução.

## Cenários

| Script | Tipo | Usuários virtuais | Duração | Para que serve |
|---|---|---|---|---|
| `scripts/smoke.js` | Smoke | 1 | 30 s | Confirma que o script e a API funcionam antes dos testes maiores |
| `scripts/carga.js` | Carga | sobe até 10 e mantém | ~1 min 45 s | Comportamento com o volume esperado |
| `scripts/estresse.js` | Estresse | 10 → 20 → 30 | ~2 min 40 s | Até onde a API aguenta antes de degradar |

## Critérios de aprovação (thresholds)

| Métrica | Meta |
|---|---|
| Requisições com erro (`http_req_failed`) | menos de 1% |
| Tempo de resposta p95 (`http_req_duration`) | menos de 800 ms |
| Login p95 | menos de 1000 ms |
| Validações (`checks`) | mais de 99% |

Se alguma meta não for atingida, o k6 termina com erro e o pipeline fica vermelho.

## Estrutura

| Arquivo | Conteúdo |
|---|---|
| `lib/serverest.js` | URL base, metas, jornada do cliente, criação/limpeza da massa de teste e relatório |
| `scripts/*.js` | Os três cenários (só muda a curva de usuários) |
| `relatorio/` | Resumo em `.txt` e `.json` de cada execução |
| `.github/workflows/k6.yml` | Pipeline no GitHub Actions |

Cada execução cria um usuário de teste no `setup()` e apaga no `teardown()`, para não deixar lixo na API.

## Por que a ServeRest roda local

A ServeRest online limita cada IP a **300 requisições em 30 segundos** e responde `429 Too Many Requests` acima disso, pedindo que testes de carga rodem em ambiente próprio. Descobri isso na primeira execução: o teste de carga apontou 30% de erro e o de estresse 70%, todos `429`. Por isso os testes usam a ServeRest local (`npx serverest`), igual a um ambiente de homologação da empresa.

## Resultados (21/12/2026, ServeRest local)

| Cenário | Requisições | Vazão | p95 geral | p95 login | Erros | Checks |
|---|---|---|---|---|---|---|
| Smoke (1 VU) | 92 | 3 req/s | 10,9 ms | 14,7 ms | 0% | 100% |
| Carga (10 VUs) | 2.504 | 23,7 req/s | 2,3 ms | 2,0 ms | 0% | 100% |
| Estresse (30 VUs) | 7.592 | 53,9 req/s | 5,2 ms | 4,8 ms | 0% | 100% |

Todas as metas foram atingidas. No estresse, o p95 subiu de 2,3 ms para 5,2 ms (mais que o dobro) ao triplicar os usuários, sem erros: a API local aguenta 30 usuários simultâneos com folga. A ServeRest online, com o mesmo teste, começou a devolver `429` acima de 300 requisições em 30 s (limite do serviço, não defeito).

## Como rodar

```bash
npx serverest            # sobe a API em http://localhost:3000
k6 run scripts/smoke.js
k6 run scripts/carga.js
k6 run scripts/estresse.js
```

Para apontar para outro ambiente: `k6 run -e BASE_URL=https://outra-url scripts/carga.js`.

## Pipeline

O GitHub Actions sobe a ServeRest, roda o smoke test a cada push/PR e o teste de carga toda segunda às 8h. Pela execução manual dá para escolher smoke, carga ou estresse. Os relatórios ficam salvos como artefato.
