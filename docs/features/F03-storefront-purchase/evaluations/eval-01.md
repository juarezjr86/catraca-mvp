# Relatório de Avaliação — F03-storefront-purchase

- **Data:** 2026-12-02 16:49:17
- **Commit avaliado:** `497f272`
- **Ferramenta:** Antigravity
- **Modelo:** Gemini 4 Neon
- **Veredito Final:** **PASS**

## Resultados por Item do Contrato

### IT-F03-01 — `GET /` exibe eventos publicados e omite rascunhos e cancelados
- **Veredito:** **PASS**
- **Evidência:**
  - Criado evento rascunho `EvalF03 Draft` e evento publicado `EvalF03 Pub` (`evt_57bcdb4e`).
  - `GET /` retornou `200 OK` contendo `EvalF03 Pub` e omitindo `EvalF03 Draft` (`hasPub: true, hasDraft: false`).

### IT-F03-02 — Participante compra ingresso com cartão `4000000000000001`; resposta é imediata, ingresso aparece em `/my-tickets` como `pendente` com código único e vira `confirmado` em até 5s
- **Veredito:** **PASS**
- **Evidência:**
  - `POST /events/evt_57bcdb4e/buy` com `cardNumber=4000000000000001` respondeu `302` em `19 ms`.
  - `GET /my-tickets` imediatamente após a compra exibiu o ingresso como `pendente` (`hasPendente: true`).
  - Após `5.5s`, `GET /my-tickets` exibiu o ingresso como `confirmado` (`hasConfirmado: true`), com código único `85427AB2`.

### IT-F03-03 — Compra com cartão `4000000000000002` (ou `0004`) ocupa vaga enquanto `pending` e libera vaga quando vira `recusado`
- **Veredito:** **PASS**
- **Evidência:**
  - `POST /events/evt_57bcdb4e/buy` com `cardNumber=4000000000000002` criou o ingresso `tkt_1544c566` (`5E4D9ED3`), que após `5.5s` passou para `recusado` (`declined` no banco, `hasRecusado: true` em `/my-tickets`), liberando a vaga para a compra subsequente (`tkt_0b252340`).

### IT-F03-04 — Quando `availableSeats === 0`, vitrine exibe `Ingressos esgotados` e recusa nova compra
- **Veredito:** **PASS**
- **Evidência:**
  - Com as 2 vagas de `evt_57bcdb4e` confirmadas (`tkt_90cc95b3` e `tkt_0b252340`), a vitrine (`GET /`) exibe `<p class="error">Ingressos esgotados</p>` para eventos com `Vagas disponíveis: 0`.
  - Nova tentativa `POST /events/evt_57bcdb4e/buy` retornou HTTP `409` com mensagem de ingressos esgotados (`buyOverStatus: 409, buyOverHasEsgotados: true`).

### IT-F03-05 — Preço vigente no momento da compra é gravado em `price_cents_at_purchase`
- **Veredito:** **PASS**
- **Evidência:**
  - Consulta direta no PostgreSQL (`tickets` para `event_id = 'evt_57bcdb4e'`):
    ```text
          id      |   event_id   |  status   | price_cents_at_purchase |   code   
    --------------+--------------+-----------+-------------------------+----------
     tkt_90cc95b3 | evt_57bcdb4e | confirmed |                   10000 | 85427AB2
     tkt_1544c566 | evt_57bcdb4e | declined  |                   10000 | 5E4D9ED3
     tkt_0b252340 | evt_57bcdb4e | confirmed |                   10000 | C4774396
    ```
