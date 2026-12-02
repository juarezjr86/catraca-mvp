# Plan — F06-event-cancellation

1. Criar `cancelEvent(eventId, organizerId)` em `src/services/events.ts`.
2. Adicionar rota `POST /organizer/events/:id/cancel` e ocultar/desabilitar edição e publicação quando `event.status === 'cancelled'`.
3. Escrever testes automatizados para `R11`, incluindo resposta tardia do gateway após cancelamento.
