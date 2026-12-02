# Plan — F04-partner-api

1. Criar `src/routes/partner.ts` com middleware `requireApiKey` e as 3 rotas do contrato fixo.
2. Reutilizar `purchaseTicket()` de `F03-storefront-purchase` garantindo o mesmo lock `FOR UPDATE` e gateway.
3. Registrar `/api/partner` em `src/server.ts`.
4. Escrever testes automatizados incluindo 30 compras simultâneas para lotação 5 (2 rodadas).
