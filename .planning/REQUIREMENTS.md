# Requirements: C-Inder

**Defined:** 2026-11-21
**Core Value:** Um jogador descobre com segurança uma oportunidade real de negociação local para as cartas que procura, sem revelar a coleção inteira.

## v1 Requirements

### Foundation and Privacy

- [x] **FOUND-01**: O projeto Android usa TypeScript, React Native, Expo e Expo Router, com ambientes de desenvolvimento e piloto separados.
- [x] **FOUND-02**: O banco persiste perfis, localizações privadas, listas, itens, imports, matches, mensagens, bloqueios, denúncias, confirmações, avaliações e eventos de notificação.
- [x] **FOUND-03**: RLS e operações de servidor impedem que um jogador consulte diretamente listas, e-mail, localização ou dados de outro jogador fora de um match autorizado.
- [x] **FOUND-04**: O repositório contém somente dados fictícios, não contém segredos nem dados pessoais, e possui CI para tipos e testes centrais.

### Identity and Discovery Settings

- [x] **AUTH-01**: Um jogador entra no piloto Android com Google via Supabase Auth e mantém uma sessão segura no aparelho.
- [x] **AUTH-02**: Um jogador cria ou atualiza um perfil com apelido, sem expor seu e-mail a outros jogadores.
- [x] **GEO-01**: Um jogador define um ponto aproximado privado e um raio máximo de descoberta; a localização atual pode apenas ajudar a preencher esse ponto.
- [x] **GEO-02**: O app não rastreia localização em segundo plano, não exibe distância exata nem coordenadas a outros jogadores.

### Catalog and Private Lists

- [ ] **CAT-01**: O sistema mantém uma projeção local de cartas Magic em papel a partir de Scryfall, usando `oracle_id` para identidade quando disponível e ID de impressão quando resolvido.
- [ ] **LIST-01**: Um jogador mantém separadamente listas privadas de Tenho e Procuro.
- [ ] **IMP-01**: Um jogador seleciona Tenho ou Procuro, envia um CSV LigaMagic e vê uma prévia com linhas identificadas, pendências, quantidades e diferenças antes de aplicar a alteração.
- [ ] **IMP-02**: A importação usa exclusivamente `Card (EN)` para identificar a carta; edição e número de colecionador ajudam a resolver ambiguidade, e itens não inequívocos não entram em matching.
- [ ] **IMP-03**: O leitor trata BOM, CSV com campos entre aspas e vírgulas, UTF-8 estrito e fallback compatível com Windows-1252, preservando a última versão válida quando a leitura falha.
- [ ] **IMP-04**: Itens de Tenho preservam quantidade e atributos conhecidos; itens de Procuro são flexíveis por padrão e permitem tornar edição, idioma, condição e acabamento exigências explícitas.
- [ ] **IMP-05**: Uma reimportação confirmada atualiza a mesma lista de forma idempotente, compara entradas/saídas/quantidades e preserva indisponibilidades locais de itens ainda presentes.

### Bilateral Matching

- [ ] **MATCH-01**: O sistema cria oportunidade apenas entre contas distintas, não bloqueadas, quando uma oferta ativa atende uma procura ativa e suas restrições explícitas.
- [ ] **MATCH-02**: O sistema considera um par geograficamente elegível somente quando `distância ≤ min(raio de A, raio de B)`, inclusive no limite exato.
- [ ] **MATCH-03**: Uma restrição explícita não aceita atributo desconhecido na oferta; uma procura flexível aceita os atributos disponíveis.
- [ ] **MATCH-04**: O sistema persiste um match consolidado por par e lista quais cartas cruzaram em cada direção sem revelar as coleções completas.
- [ ] **MATCH-05**: Alterações relevantes de lista, preferência, disponibilidade, raio ou bloqueio recalculam somente oportunidades afetadas de forma idempotente, sem duplicar matches ou alertas.
- [ ] **MATCH-06**: Uma oportunidade recíproca recebe prioridade, mas oportunidades unilaterais elegíveis podem aparecer no piloto.
- [ ] **MATCH-07**: O participante pode marcar itens e quantidades negociados como indisponíveis, preservando essa marca em reimportações compatíveis e podendo reativá-la.

### Negotiation and Trust

- [ ] **NEG-01**: Participantes de um match podem demonstrar interesse mútuo antes de abrir uma conversa textual daquele par.
- [ ] **NEG-02**: Somente participantes de um match podem ler ou enviar mensagens; o MVP não oferece anexos, áudio, presença, digitação ou confirmação de leitura.
- [ ] **SAFE-01**: Um bloqueio interrompe imediatamente novas mensagens, matches e notificações entre as duas contas, inclusive em condições de corrida.
- [ ] **SAFE-02**: Um participante pode denunciar a partir de um match ou chat, escolhendo motivo e opcionalmente uma mensagem relevante para revisão manual privada.
- [ ] **TRADE-01**: Cada participante confirma uma negociação de modo independente; uma confirmação isolada fica aguardando a outra e o negócio pode ser encerrado sem avaliação.
- [ ] **REP-01**: Cada participante pode avaliar uma única vez uma negociação confirmada; a reputação exibe média, número de trocas e parceiros distintos sem prometer identidade certificada.

### Alerts and Pilot Operations

- [ ] **NOTIF-01**: O sistema persiste o resultado do match antes de notificar e envia push genérico, sem dados pessoais ou de cartas na tela bloqueada.
- [ ] **NOTIF-02**: O jogador recebe alerta apenas para a primeira oportunidade ou para uma carta nova compatível ainda não apresentada; reimportação idêntica e alteração isolada de quantidade não repetem o alerta.
- [ ] **OPS-01**: O piloto monitora ativação de listas, tempo até primeiro match, disponibilidade, propostas iniciadas e trocas confirmadas.
- [ ] **OPS-02**: O piloto documenta termos, privacidade, retenção/exclusão, revisão de denúncias e resposta a incidentes antes da abertura para desconhecidos.

## v2 Requirements

### Integrations and Platforms

- **INT-01**: Jogador cria ou reimporta listas a partir de links permitidos e estáveis de provedores como LigaMagic ou Archidekt.
- **PLAT-01**: O piloto ou lançamento oferece iOS, incluindo opção de login equivalente quando exigida pelas políticas da App Store.
- **PLAT-02**: O produto oferece experiência web reaproveitando rotas e telas quando houver demanda validada.

### Marketplace Enhancements

- **MARK-01**: Jogador filtra intenção por venda e troca com comportamento validado no piloto.
- **MARK-02**: O produto mostra referência de preço em BRL quando houver fonte autorizada e comparável.
- **MARK-03**: Participantes criam propostas estruturadas envolvendo várias cartas e diferença de valor.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Pagamentos, frete, garantia ou escrow | A negociação financeira e entrega permanecem entre participantes no MVP. |
| Agendamento de encontro ou endereço de entrega | Não é necessário para descoberta e amplia exposição de dados pessoais. |
| Localização em segundo plano ou mapa com posição precisa | Contraria a privacidade exigida pelo produto. |
| Coleção pública, valor agregado, e-mail ou telefone obrigatório | O produto deve expor somente dados mínimos dentro de matches autorizados. |
| Chat com anexos, áudio, presença, digitação ou recibos de leitura | Não é necessário para validar a hipótese de troca. |
| Sincronização externa automática | Depende de permissão, confiabilidade e privacidade ainda não validadas. |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FOUND-01 | Phase 1 | Complete |
| FOUND-02 | Phase 1 | Complete |
| FOUND-03 | Phase 1 | Complete |
| FOUND-04 | Phase 1 | Complete |
| AUTH-01 | Phase 1 | Complete |
| AUTH-02 | Phase 1 | Complete |
| GEO-01 | Phase 1 | Complete |
| GEO-02 | Phase 1 | Complete |
| CAT-01 | Phase 2 | Pending |
| LIST-01 | Phase 2 | Pending |
| IMP-01 | Phase 2 | Pending |
| IMP-02 | Phase 2 | Pending |
| IMP-03 | Phase 2 | Pending |
| IMP-04 | Phase 2 | Pending |
| IMP-05 | Phase 2 | Pending |
| MATCH-01 | Phase 3 | Pending |
| MATCH-02 | Phase 3 | Pending |
| MATCH-03 | Phase 3 | Pending |
| MATCH-04 | Phase 3 | Pending |
| MATCH-05 | Phase 3 | Pending |
| MATCH-06 | Phase 3 | Pending |
| MATCH-07 | Phase 3 | Pending |
| NEG-01 | Phase 4 | Pending |
| NEG-02 | Phase 4 | Pending |
| SAFE-01 | Phase 4 | Pending |
| SAFE-02 | Phase 4 | Pending |
| TRADE-01 | Phase 4 | Pending |
| REP-01 | Phase 4 | Pending |
| NOTIF-01 | Phase 5 | Pending |
| NOTIF-02 | Phase 5 | Pending |
| OPS-01 | Phase 5 | Pending |
| OPS-02 | Phase 5 | Pending |

**Coverage:**
- v1 requirements: 32 total
- Mapped to phases: 32
- Unmapped: 0 ✓

---
*Requirements defined: 2026-11-21*
*Last updated: 2026-11-22 after roadmap creation*
