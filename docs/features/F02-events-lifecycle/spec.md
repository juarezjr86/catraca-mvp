# Spec — F02-events-lifecycle

## Decisões Técnicas
- **Tabela `events`:** `id` (string `evt_...`), `organizer_id` (FK `users.id`), `name`, `starts_at` (`TIMESTAMPTZ`), `location`, `capacity` (`INT >= 1`), `price_cents` (`INT > 0`), `status` (`'draft' | 'published' | 'cancelled'`), `created_at`.
- **Regras de Validação (R01, R02, R03):**
  - Criação/edição exige `starts_at > NOW()`, `capacity >= 1` inteiro, `price_cents > 0`.
  - Novo evento nasce sempre `draft`.
  - Edição de `capacity` verifica `capacity >= occupiedSeats` (contagem de ingressos `pending` + `confirmed`).
- **Rotas de Organizador (R04, R13):**
  - `GET /organizer`: lista apenas eventos onde `organizer_id = req.user.id`.
  - `POST /organizer/events`: cria evento `draft`.
  - `GET /organizer/events/:id`: página de gestão; se evento não existir ou `organizer_id !== req.user.id`, retorna `403`/`404` sem vazar nenhum dado do evento.
  - `POST /organizer/events/:id/edit`: edita evento (bloqueado se `cancelled`).
  - `POST /organizer/events/:id/publish`: muda `draft -> published`.
