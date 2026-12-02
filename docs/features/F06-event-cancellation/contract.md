# Contract — F06-event-cancellation

## Pré-requisitos de Ambiente
- Stack rodando via `npm run up`, `F01`–`F05` integrados.

## Itens Verificáveis
- **IT-F06-01:** Cancelar evento publicado remove-o da vitrine e de `GET /api/partner/events`; `POST /api/partner/events/:id/purchases` retorna `404 event_not_available`; edição e republicação são bloqueadas.
- **IT-F06-02:** Ingressos `confirmed` viram `refunded` e `pending` viram `cancelled` em até 10s; resposta tardia do gateway não altera nenhum deles.
- **IT-F06-03:** No evento cancelado, check-in retorna `Evento cancelado` e painel exibe `Vagas disponíveis = 0`, `Receita = R$ 0,00` e `Estornados` igual aos confirmados estornados.

## Mapeamento PRD -> Contrato
| Critério PRD | Item(ns) do Contrato |
|---|---|
| `AC-F06-01` (R11) | `IT-F06-01` |
| `AC-F06-02` (R11) | `IT-F06-02` |
| `AC-F06-XF01` | `IT-F06-01` |
| `AC-F06-XF02` (R11) | `IT-F06-02` |
| `AC-F06-XF03` (R10, R12) | `IT-F06-03` |
