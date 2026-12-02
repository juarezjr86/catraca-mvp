# Plan — F03-storefront-purchase

1. Adicionar tabela `tickets` em `src/db.ts`.
2. Criar `src/services/gateway.ts` com simulação assíncrona e `src/services/purchase.ts` com lock `FOR UPDATE`.
3. Criar rotas `GET /`, `POST /events/:id/buy`, `GET /my-tickets` e views EJS correspondentes.
4. Escrever testes automatizados para compra, gateway, liberação de vaga na recusa e concorrência.
