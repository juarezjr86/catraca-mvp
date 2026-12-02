# Contract — F03-storefront-purchase

## Pré-requisitos de Ambiente
- Stack rodando via `npm run up`, `F01-auth-seed` e `F02-events-lifecycle` ativos.

## Itens Verificáveis
- **IT-F03-01:** `GET /` exibe eventos publicados e omite rascunhos e cancelados.
- **IT-F03-02:** Participante compra ingresso com cartão `4000000000000001`; resposta é imediata, ingresso aparece em `/my-tickets` como `pendente` com código único e vira `confirmado` em até 5s.
- **IT-F03-03:** Compra com cartão `4000000000000002` (ou `0004`) ocupa vaga enquanto `pending` e libera vaga quando vira `recusado`.
- **IT-F03-04:** Quando `availableSeats === 0`, vitrine exibe `Ingressos esgotados` e recusa nova compra.
- **IT-F03-05:** Preço vigente no momento da compra é gravado em `price_cents_at_purchase`.

## Mapeamento PRD -> Contrato
| Critério PRD | Item(ns) do Contrato |
|---|---|
| `AC-F03-01` (R02, R05) | `IT-F03-01` |
| `AC-F03-02` (R06, R08, R09) | `IT-F03-02`, `IT-F03-03` |
| `AC-F03-03` (R07) | `IT-F03-04` |
| `AC-F03-XF01` | `IT-F03-02` |
| `AC-F03-XF02` (R02, R03) | `IT-F03-01`, `IT-F03-05` |
