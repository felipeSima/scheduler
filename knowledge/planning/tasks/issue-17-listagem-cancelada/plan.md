# Plano: Agenda mostra reservas canceladas como ocupadas
Issue: #17

## Bug
- Reprodução: criar uma reserva para um recurso, cancelá-la (`POST /api/reservations/:id/cancel`) e abrir a Agenda do dia (`GET /api/resources/:id/reservations?date=...`). A reserva cancelada continua na resposta e o horário aparece ocupado.
- Esperado: o cancelamento libera o horário (regra atual: a conferência de conflito na criação só considera `CONFIRMED`, `reservations.service.ts:53`). A listagem do dia só devolve reservas `CONFIRMED`. Isto é o AC-01.
- Causa: `ResourcesController.listForDay` (`apps/api/src/resources/resources.controller.ts`) filtra por recurso e intervalo, mas não por `status`, então devolve também as `CANCELLED`.

## Fatias
| Fatia | O que entrega | Critérios |
|---|---|---|
| S1 | `where` de `listForDay` ganha `status: 'CONFIRMED'`, com teste em `apps/api/test` que garante que a consulta filtra por `CONFIRMED` e que uma reserva cancelada não aparece na listagem do dia | AC-01 |

## Arquivos
- `apps/api/src/resources/resources.controller.ts` (risco alto, fora de `baixo`)
- `apps/api/test/resources.controller.test.ts` (novo, risco baixo)

## Regra de negócio
A correção não muda regra de negócio: aplica na listagem a regra que já existe (cancelar libera o horário). `MyReservationsPage` usa outra listagem e continua mostrando as canceladas.
