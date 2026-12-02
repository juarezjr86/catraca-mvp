# Contract — F02-events-lifecycle

## Pré-requisitos de Ambiente
- Stack rodando via `npm run up`, `F01-auth-seed` ativo.

## Itens Verificáveis
- **IT-F02-01:** Criar evento como Organizador A com data no passado é rejeitado (status `400`/`422` com mensagem de erro).
- **IT-F02-02:** Criar evento válido nasce como `draft`; publicar altera para `published`.
- **IT-F02-03:** Editar evento tentando reduzir `capacity` abaixo de `occupiedSeats` é rejeitado; aumentar `capacity` e alterar `price` é aceito.
- **IT-F02-04:** Organizador B acessando `GET /organizer` não vê eventos de A; acessando `GET /organizer/events/:id` de A recebe `403`/`404` sem dados do evento.

## Mapeamento PRD -> Contrato
| Critério PRD | Item(ns) do Contrato |
|---|---|
| `AC-F02-01` (R01) | `IT-F02-01` |
| `AC-F02-02` (R02) | `IT-F02-02` |
| `AC-F02-03` (R03) | `IT-F02-03` |
| `AC-F02-04` (R04, R13) | `IT-F02-04` |
| `AC-F02-XF01` | `IT-F02-04` |
