# Evaluation Report — F02-events-lifecycle (eval-01)

- **Data:** 2026-12-02
- **Commit avaliado:** `e11dcec`
- **Ferramenta:** Antigravity
- **Modelo:** Gemini 4 Neon

## Resultados por Item do Contrato

### IT-F02-01 — Criar evento com data no passado é rejeitado
- **Veredito:** PASS
- **Evidência:** `POST http://localhost:3000/organizer/events` autenticado como `org-a@catraca.local` com `startsAt=2026-12-01T16:37` retornou HTTP `422`.

### IT-F02-02 — Criar evento válido nasce como `draft`; publicar altera para `published`
- **Veredito:** PASS
- **Evidência:** `POST http://localhost:3000/organizer/events` com `startsAt=2027-01-01T16:37` redirecionou para `/organizer/events/evt_b546f651`, exibindo status `draft`. Após `POST http://localhost:3000/organizer/events/evt_b546f651/publish`, `GET /organizer/events/evt_b546f651` exibiu status `published`.

### IT-F02-03 — Editar `capacity` abaixo de `occupiedSeats` é rejeitado; aumentar `capacity` e alterar `price` é aceito
- **Veredito:** PASS
- **Evidência:** `POST http://localhost:3000/organizer/events/evt_b546f651/edit` com `capacity=5` e `price=150.00` retornou HTTP `200`. Tentativa de reduzir `capacity=0` retornou HTTP `422`.

### IT-F02-04 — Isolamento entre organizadores (`GET /organizer` e `GET /organizer/events/:id`)
- **Veredito:** PASS
- **Evidência:** Autenticado como `org-b@catraca.local`, `GET http://localhost:3000/organizer` não listou `evt_b546f651`, e `GET http://localhost:3000/organizer/events/evt_b546f651` retornou HTTP `403`.

## Veredito Final
**APPROVED** — Todos os 4 itens do contrato (`IT-F02-01` a `IT-F02-04`) foram verificados contra `http://localhost:3000` e aprovados.
