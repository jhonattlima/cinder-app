# Roadmap: C-Inder

## Overview

O MVP Android passa de uma base privada e autenticada para listas de cartas importadas com segurança, prova o matching bilateral persistido entre jogadores distintos e, então, completa a negociação protegida e a operação do piloto. Cada fase entrega uma fatia verificável sem expor coleções, localização exata ou dados pessoais.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: Fundação Privada e Identidade Android** - Jogadores entram com segurança e definem os dados privados que habilitam descoberta.
- [ ] **Phase 2: Catálogo e Listas Privadas** - Jogadores convertem CSVs LigaMagic em listas privadas, explicáveis e prontas para matching.
- [ ] **Phase 3: Matching Bilateral e Descoberta Segura** - Jogadores veem oportunidades locais corretas e persistidas sem revelar coleções completas.
- [ ] **Phase 4: Negociação Protegida e Confiança** - Participantes de uma oportunidade podem negociar, interromper contato nocivo e registrar o resultado.
- [ ] **Phase 5: Alertas e Operação do Piloto** - O piloto entrega alertas privados e é operável com métricas e salvaguardas documentadas.

## Phase Details

### Phase 1: Fundação Privada e Identidade Android
**Goal**: As an Android player, I want to sign in with Google and configure my nickname, approximate private point, and discovery radius, so that I can join the pilot without exposing my data to other players.
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: FOUND-01, FOUND-02, FOUND-03, FOUND-04, AUTH-01, AUTH-02, GEO-01, GEO-02
**Success Criteria** (what must be TRUE):
  1. Um jogador entra no piloto Android com Google e permanece autenticado com uma sessão segura no aparelho.
  2. Um jogador cria ou altera seu apelido e configura um ponto aproximado privado e um raio de descoberta, podendo usar apenas a localização em primeiro plano para preencher esse ponto.
  3. Outro jogador não consegue consultar diretamente perfil privado, e-mail, localização, listas ou outros dados fora de uma autorização de match válida; o app não rastreia em segundo plano nem mostra coordenadas ou distância exata.
  4. O ambiente de teste persiste os perfis, localizações, listas, imports, matches, mensagens, controles de segurança, negociações, avaliações e eventos necessários ao fluxo do piloto.
  5. O repositório e a CI usam somente dados fictícios, não expõem segredos ou dados pessoais e verificam tipos e regras centrais.
**Plans**: 5/5 plans executed

Plans:
- [x] 01-05-PLAN.md
- [x] 01-01-PLAN.md — Tracer de identidade Android, sessão segura e configuração privada.
- [x] 01-02-PLAN.md — Modelo completo do piloto, PostGIS privado, grants e RLS adversarial.
- [x] 01-03-PLAN.md — Onboarding/configurações Android com OAuth, alias e localização em primeiro plano opcional.
- [x] 01-04-PLAN.md — CI, testes de privacidade, tipos gerados e proteção contra dados/segredos reais.
**UI hint**: yes

### Phase 2: Catálogo e Listas Privadas
**Goal**: Jogadores usam uma interface de importação para manter listas privadas de Tenho e Procuro com identidades de cartas seguras e verificáveis.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: CAT-01, LIST-01, IMP-01, IMP-02, IMP-03, IMP-04, IMP-05
**Success Criteria** (what must be TRUE):
  1. O sistema resolve cartas Magic em papel por um catálogo local, usando `oracle_id` quando disponível e identificador de impressão quando resolvido.
  2. Um jogador mantém separadamente listas privadas de Tenho e Procuro; itens de Tenho preservam quantidade e atributos conhecidos, enquanto itens de Procuro são flexíveis por padrão ou podem exigir edição, idioma, condição e acabamento.
  3. Ao escolher Tenho ou Procuro e enviar um CSV LigaMagic, o jogador vê uma prévia com quantidades, linhas identificadas, pendências e diferenças antes de confirmar; somente `Card (EN)` identifica a carta e ambiguidades não entram no matching.
  4. O leitor aceita BOM, campos CSV entre aspas e vírgulas, UTF-8 estrito e recuperação compatível com Windows-1252, mantendo a última lista válida quando a leitura falha.
  5. Ao confirmar uma reimportação, a mesma lista é atualizada de forma idempotente com entradas, saídas e mudanças de quantidade claras, preservando indisponibilidades locais ainda compatíveis.
**Plans**: TBD
**UI hint**: yes

### Phase 3: Matching Bilateral e Descoberta Segura
**Goal**: Jogadores veem na interface de descoberta oportunidades de troca locais, consolidadas e corretas, produzidas apenas a partir de dados privados elegíveis.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: MATCH-01, MATCH-02, MATCH-03, MATCH-04, MATCH-05, MATCH-06, MATCH-07
**Success Criteria** (what must be TRUE):
  1. Quando uma oferta ativa atende uma procura ativa com restrições compatíveis entre contas distintas e não bloqueadas, os participantes recebem uma única oportunidade persistida que mostra apenas as cartas cruzadas em cada direção, nunca as coleções completas.
  2. Uma oportunidade só aparece quando a distância privada é menor ou igual ao menor dos dois raios, inclusive no limite exato.
  3. Uma procura com restrição explícita rejeita atributo desconhecido na oferta, enquanto uma procura flexível aceita os atributos disponíveis.
  4. Alterações relevantes de listas, preferências, disponibilidade, raio ou bloqueio atualizam somente as oportunidades afetadas de modo idempotente, sem matches ou alertas duplicados.
  5. O jogador vê oportunidades recíprocas priorizadas sem perder oportunidades unilaterais elegíveis e pode tornar itens e quantidades indisponíveis, reativá-los e preservar essa escolha em reimportações compatíveis.
**Plans**: TBD
**UI hint**: yes

### Phase 4: Negociação Protegida e Confiança
**Goal**: Participantes de uma oportunidade usam a interface de negociação para decidir uma troca, conversar com segurança e registrar sua conclusão.
**Mode:** mvp
**Depends on**: Phase 3
**Requirements**: NEG-01, NEG-02, SAFE-01, SAFE-02, TRADE-01, REP-01
**Success Criteria** (what must be TRUE):
  1. Os dois participantes de um match demonstram interesse antes de abrir uma conversa textual, e somente eles podem ler ou enviar mensagens, sem anexos, áudio, presença, digitação ou recibos de leitura.
  2. Um bloqueio interrompe imediatamente mensagens, matches e notificações entre as duas contas, inclusive quando ações ocorrem ao mesmo tempo.
  3. Um participante denuncia a partir do match ou chat, escolhe um motivo e pode incluir uma mensagem relevante para revisão manual privada.
  4. Cada participante confirma uma negociação de forma independente; uma confirmação isolada aguarda a outra e a negociação pode ser encerrada sem avaliação.
  5. Depois de uma negociação confirmada, cada participante avalia a contraparte uma única vez e vê reputação agregada por média, número de trocas e parceiros distintos, sem alegação de identidade certificada.
**Plans**: TBD
**UI hint**: yes

### Phase 5: Alertas e Operação do Piloto
**Goal**: Jogadores recebem alertas discretos e confiáveis, e o piloto pode ser acompanhado e conduzido com práticas de privacidade e segurança definidas.
**Mode:** mvp
**Depends on**: Phase 4
**Requirements**: NOTIF-01, NOTIF-02, OPS-01, OPS-02
**Success Criteria** (what must be TRUE):
  1. O sistema persiste o resultado de um match antes de enviar um push genérico que não revela pessoas, cartas ou outros dados privados na tela bloqueada.
  2. Um jogador é alertado somente sobre a primeira oportunidade ou uma carta nova compatível ainda não apresentada; reimportações idênticas e alterações isoladas de quantidade não repetem o alerta.
  3. O operador do piloto consegue acompanhar ativação de listas, tempo até o primeiro match, disponibilidade, propostas iniciadas e trocas confirmadas.
  4. Antes de abrir o piloto a desconhecidos, termos, privacidade, retenção/exclusão, revisão de denúncias e resposta a incidentes estão documentados para a operação.
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Fundação Privada e Identidade Android | 5/5 | In Progress | - |
| 2. Catálogo e Listas Privadas | 0/TBD | Not started | - |
| 3. Matching Bilateral e Descoberta Segura | 0/TBD | Not started | - |
| 4. Negociação Protegida e Confiança | 0/TBD | Not started | - |
| 5. Alertas e Operação do Piloto | 0/TBD | Not started | - |
