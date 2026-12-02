# Evaluation Report — F06-event-cancellation (eval-01)

- **Data:** 2026-12-02 16:58:47 -03:00
- **Commit avaliado:** `71df466`
- **Ferramenta:** Antigravity
- **Modelo:** Gemini 4 Neon
- **Ambiente:** `http://localhost:3000`

## Veredito por Item do Contrato

| Item | Descrição | Veredito | Evidência |
|---|---|---|---|
| `IT-F06-01` | Cancelar evento publicado remove-o da vitrine e de `GET /api/partner/events`; `POST /api/partner/events/:id/purchases` retorna `404 event_not_available`; edição e republicação são bloqueadas. | **PASS** | Evento `evt_4af7a31a` criado, publicado (`200`) e cancelado (`POST /organizer/events/evt_4af7a31a/cancel` -> `200`). Após cancelamento: `inVitrine=False`, `inPartner=False`, `POST /api/partner/events/evt_4af7a31a/purchases` retornou `404 {"error":"event_not_available"}`, `POST /organizer/events/evt_4af7a31a/edit` retornou `422` (nome permaneceu `Avaliacao F06`), `POST /organizer/events/evt_4af7a31a/publish` retornou `422`. |
| `IT-F06-02` | Ingressos `confirmed` viram `refunded` e `pending` viram `cancelled` em até 10s; resposta tardia do gateway não altera nenhum deles. | **PASS** | Antes do cancelamento: `T5=tkt_9a1347e7` (cartão `...0003`, `pending`) e `T6=tkt_53ab4552` (cartão `...0001`, `confirmed`). 2s após o cancelamento: `T5=cancelled`, `T6=refunded`. Após 45s+ da compra de `T5` (depois da resposta tardia do gateway): `T5` permaneceu `cancelled`. |
| `IT-F06-03` | No evento cancelado, check-in retorna `Evento cancelado` e painel exibe `Vagas disponíveis = 0`, `Receita = R$ 0,00` e `Estornados` igual aos confirmados estornados. | **PASS** | `POST /organizer/events/evt_4af7a31a/checkin` com código `F48FC494` (`T6`) exibiu `Evento cancelado`; painel de gestão exibiu `Receita = R$ 0,00`, `Vagas disponíveis = 0` e `Estornados = 1`. |

## Veredito Final
**PASS** — Todos os itens do contrato (`IT-F06-01` a `IT-F06-03`) foram verificados em ambiente real e aprovados.
