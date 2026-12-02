# Contract — F05-checkin-panel

## Pré-requisitos de Ambiente
- Stack rodando via `npm run up`, `F01`–`F04` integrados.

## Itens Verificáveis
- **IT-F05-01:** Check-in retorna mensagens exatas de `R10` na ordem: `Ingresso inválido para este evento`, `Evento cancelado`, `Ingresso não confirmado`, `Ingresso já utilizado`, `Entrada liberada`.
- **IT-F05-02:** Painel exibe Confirmados, Pendentes, Check-ins, Vagas disponíveis, Receita (em R$ usando `price_cents_at_purchase`) e Estornados, somando vitrine e API.
- **IT-F05-03:** Alteração de preço entre compras reflete corretamente na Receita do painel.

## Mapeamento PRD -> Contrato
| Critério PRD | Item(ns) do Contrato |
|---|---|
| `AC-F05-01` (R10) | `IT-F05-01` |
| `AC-F05-02` (R12) | `IT-F05-02`, `IT-F05-03` |
| `AC-F05-XF01` (R04, R13) | `IT-F05-01`, `IT-F05-02` |
| `AC-F05-XF02` (R12) | `IT-F05-02` |
