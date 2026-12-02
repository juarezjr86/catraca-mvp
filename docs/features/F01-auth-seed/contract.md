# Contract — F01-auth-seed

## Pré-requisitos de Ambiente
- Stack rodando via `npm run up` (`$WEB=http://localhost:3000`).

## Itens Verificáveis
- **IT-F01-01:** Executar `runSeed()` duas vezes seguidas não gera erro e mantém exatamente os 3 usuários seed no banco.
- **IT-F01-02:** `POST /register` com nome, e-mail novo e senha cria participante e autentica sessão; `POST /logout` encerra sessão; `POST /login` com credenciais válidas autentica.
- **IT-F01-03:** Requisição `GET /organizer` sem sessão ou com sessão de participante é bloqueada (redirect `/login` ou `403`).
- **IT-F01-04:** Login com `org-a@catraca.local` / `OrgA123!` permite acessar `GET /organizer` (`200`).

## Mapeamento PRD -> Contrato
| Critério PRD | Item(ns) do Contrato |
|---|---|
| `AC-F01-01` | `IT-F01-01` |
| `AC-F01-02` | `IT-F01-02` |
| `AC-F01-03` (R13) | `IT-F01-03`, `IT-F01-04` |
