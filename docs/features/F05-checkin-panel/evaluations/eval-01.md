# Evaluation Report — F05-checkin-panel (eval-01)

- **Data:** 2026-12-02T16:58:39Z
- **Commit avaliado:** `71df466`
- **Ferramenta:** Antigravity
- **Modelo:** Gemini 4 Neon

## Vereditos por Item do Contrato

### IT-F05-01 — PASS
**Critério:** Check-in retorna mensagens exatas de `R10` na ordem: `Ingresso inválido para este evento`, `Evento cancelado`, `Ingresso não confirmado`, `Ingresso já utilizado`, `Entrada liberada`.
**Evidência:**
Testado via `POST /organizer/events/:id/checkin` contra `http://localhost:3000`:
- Código inexistente (`ZZZZZZZZ`): `302` → `Ingresso inválido para este evento`
- Ingresso recusado (`D60AB141`, cartão final `0002`): `302` → `Ingresso não confirmado`
- Ingresso confirmado (`504347FC`, 1ª tentativa): `302` → `Entrada liberada`
- Ingresso confirmado (`504347FC`, 2ª tentativa): `302` → `Ingresso já utilizado`
- Evento cancelado (`evt_4ba4fbe4` após `POST /organizer/events/evt_4ba4fbe4/cancel`): `302` → `Evento cancelado`

### IT-F05-02 — PASS
**Critério:** Painel exibe Confirmados, Pendentes, Check-ins, Vagas disponíveis, Receita (em R$ usando `price_cents_at_purchase`) e Estornados, somando vitrine e API.
**Evidência:**
Testado via `GET /organizer/events/evt_7846fe82` após 2 compras confirmadas e 1 check-in:
```html
<li>Confirmados: <strong>2</strong></li>
<li>Pendentes: <strong>0</strong></li>
<li>Check-ins: <strong>1</strong></li>
<li>Vagas disponíveis: <strong>1</strong></li>
<li>Receita: <strong>R$ 200,00</strong></li>
<li>Estornados: <strong>0</strong></li>
```

### IT-F05-03 — PASS
**Critério:** Alteração de preço entre compras reflete corretamente na Receita do painel.
**Evidência:**
No evento `evt_4ba4fbe4`, foi realizada 1 compra a R$ 100,00, em seguida o preço foi alterado para R$ 150,00 via `POST /organizer/events/evt_4ba4fbe4/edit` (`302`), e realizada 1 nova compra a R$ 150,00. O painel exibiu:
```html
<li>Confirmados: <strong>2</strong></li>
<li>Pendentes: <strong>0</strong></li>
<li>Check-ins: <strong>0</strong></li>
<li>Vagas disponíveis: <strong>1</strong></li>
<li>Receita: <strong>R$ 250,00</strong></li>
<li>Estornados: <strong>0</strong></li>
```

## Veredito Final
**APPROVED (PASS)** — Todos os itens do contrato (`IT-F05-01` a `IT-F05-03`) foram verificados e aprovados em ambiente real.
