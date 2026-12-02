# Evaluation Report — F01-auth-seed (eval-01)

- **Data:** 2026-12-02
- **Commit avaliado:** `603727e`
- **Ferramenta:** Antigravity
- **Modelo:** Gemini 4 Neon

## Veredito por Item do Contrato

| Item | Descrição | Veredito | Evidência |
|---|---|---|---|
| **IT-F01-01** | Executar `runSeed()` duas vezes seguidas não gera erro e mantém exatamente os 3 usuários seed no banco. | **PASS** | `npm run gates` executou `typecheck` e `tests/*.test.ts`: `ok 1 - F01: seed is idempotent and creates 2 organizers and 1 participant` (2/2 testes passaram, exit code 0). |
| **IT-F01-02** | `POST /register` cria participante e autentica; `POST /logout` encerra sessão; `POST /login` autentica. | **PASS** | `curl.exe` contra `http://localhost:3000`: `POST /register` -> `302`; `POST /logout` -> `302`; `POST /login` -> `302`. |
| **IT-F01-03** | `GET /organizer` sem sessão ou com sessão de participante é bloqueada (redirect `/login` ou `403`). | **PASS** | `curl.exe` contra `http://localhost:3000/organizer`: sem sessão -> `302`; com sessão de participante -> `403`. |
| **IT-F01-04** | Login com `org-a@catraca.local` / `OrgA123!` permite acessar `GET /organizer` (`200`). | **PASS** | `curl.exe`: `POST /login` com `org-a@catraca.local` -> `302`; `GET /organizer` com cookie de sessão -> `200`. |

## Veredito Final

**APPROVED** — Todos os itens do contrato (`IT-F01-01` a `IT-F01-04`) foram verificados e aprovados.
