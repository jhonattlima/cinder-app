# C-Inder

## What This Is

C-Inder (de *Card Binder*) é um aplicativo brasileiro, inicialmente para Android, que ajuda jogadores próximos de Magic: The Gathering a encontrar cartas que procuram nas listas privadas de outros jogadores. Ele substitui a busca manual em grupos de WhatsApp por matching geográfico bilateral, priorizando oportunidades de troca recíproca sem expor coleções completas, e-mail ou localização exata.

## Core Value

Um jogador deve descobrir com segurança uma oportunidade real de negociação local para as cartas que procura, sem precisar vasculhar listas ou revelar a coleção inteira.

## Business Context

- **Customer**: Jogadores adultos de Magic, começando por uma comunidade local de Commander conhecida.
- **Revenue model**: Ainda não definido; o piloto valida trocas confirmadas, não monetização.
- **Success metric**: Trocas confirmadas entre jogadores distintos, começando com quatro pessoas e crescendo conforme o uso.
- **Strategy notes**: Especificação inicial em `/mnt/e/Jhonatt/Downloads/C-Inder-Especificacao-Inicial.md` (fora do repositório).

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Jogador entra com conta social, mantém perfil com apelido e configura um ponto aproximado privado e raio de descoberta.
- [ ] Jogador importa e mantém listas privadas de Tenho e Procuro a partir de CSV da LigaMagic, com prévia e tratamento seguro de ambiguidades.
- [ ] O sistema grava matches elegíveis entre contas distintas, aplica o raio bilateral e não duplica oportunidades ou expõe coleções.
- [ ] Participantes de um match podem demonstrar interesse, conversar, bloquear, denunciar, confirmar uma negociação e avaliar a contraparte.
- [ ] O piloto Android é verificável com dados fictícios, RLS, testes das regras centrais e CI básico.

### Out of Scope

- Pagamentos, frete, garantia e intermediação financeira — a negociação e a entrega são combinadas entre os participantes.
- Agendamento de encontro, endereço de entrega e rastreamento em segundo plano — não são necessários para descobrir compatibilidade e ampliam o risco de privacidade.
- Catálogo público de coleções, e-mail visível ou coordenadas exatas — contrariam a proposta de privacidade.
- Sincronização automática por links de terceiros — depende de permissões e integrações estáveis ainda não comprovadas.
- Preço automático, comparação de valores e proposta estruturada de múltiplas cartas — validar após o piloto.
- Anexos, áudio, presença e confirmação de leitura no chat — não são necessários no MVP.

## Context

O piloto inicia com aproximadamente quatro jogadores de uma comunidade conhecida e pode chegar a 500 contas em um ano. A primeira entrega técnica verificável é o matching bilateral persistido entre duas contas distintas após a importação de CSV. O CSV real de referência tem BOM UTF-8, possíveis bytes Windows-1252 e campos entre aspas; a identificação usa somente `Card (EN)`, com Scryfall como catálogo local e `oracle_id` quando disponível.

O app será mobile-first, com Android como primeira distribuição. A arquitetura proposta é TypeScript, React Native, Expo e Expo Router no cliente; Supabase Auth, PostgreSQL, PostGIS e RLS no backend; e funções SQL/RPC autorizadas para operações entre usuários. A localização, listas e contatos são privados por padrão. Bloqueio e denúncia fazem parte da versão destinada a desconhecidos.

## Constraints

- **Platform**: Android primeiro — decisão do piloto; a arquitetura deve manter caminho para iOS e web posteriores.
- **Tech stack**: TypeScript, React Native, Expo/Expo Router, Supabase, PostgreSQL, PostGIS e RLS — escolhas iniciais da especificação.
- **Privacy**: Nenhuma consulta direta do cliente a listas de terceiros ou geolocalização — proteção de coleções e posições privadas.
- **Matching**: Distância válida é `distância ≤ min(raio de A, raio de B)` — requisito bilateral do produto.
- **Authentication**: Google com Supabase Auth no piloto — UUID de `auth.users.id` referencia perfis e listas; avaliar Apple antes do lançamento iOS.
- **Data sources**: CSV LigaMagic é a única entrada confirmada — links e sincronização dependem de validação posterior.
- **Repository**: Dados de teste somente — arquivos reais, links pessoais, coordenadas e credenciais ficam fora do Git.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Android é a primeira plataforma do piloto | Reduzir o caminho inicial de teste e publicação sem alterar o backend ou modelo de dados | — Pending |
| Usar um fluxo vertical de MVP | Cada fase entrega uma capacidade utilizável e valida a hipótese central cedo | — Pending |
| Matching bilateral é a primeira entrega técnica | É o núcleo de valor antes de chat, reputação ou integrações externas | — Pending |
| CSV LigaMagic é a entrada inicial | É o formato disponível e evita dependência de links ainda não comprovados | — Pending |
| `gsd-executor` é o único executor de planos | Manter governança previsível no início | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `$gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `$gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-11-21 after initialization*
