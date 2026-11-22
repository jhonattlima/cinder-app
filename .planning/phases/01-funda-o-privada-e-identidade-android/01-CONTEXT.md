# Phase 1: Fundação Privada e Identidade Android - Context

**Gathered:** 2026-11-22
**Status:** Ready for planning

<domain>
## Phase Boundary

Entregar a fundação Android e de dados privados que permite ao jogador entrar com Google, configurar apelido e descoberta aproximada, sem expor e-mail, listas, localização precisa ou dados de outros perfis.

</domain>

<decisions>
## Implementation Decisions

### Plataforma e autenticação

- **D-01:** Android é a primeira plataforma; usar Expo, React Native, Expo Router e TypeScript. As telas e rotas devem permanecer reaproveitáveis para web/iOS futuros.
- **D-02:** Usar Supabase Auth com Google; a sessão fica no armazenamento seguro do aparelho e perfis/listas referenciam o UUID de `auth.users.id`. — **Reversibility:** costly — alterar o provedor e o modelo de identidade exige migração e reconciliação de contas.

### Privacidade e descoberta

- **D-03:** A localização é um ponto aproximado privado, definido manualmente ou com ajuda de localização em primeiro plano; não há rastreamento em segundo plano, coordenadas expostas nem distância exata exibida.
- **D-04:** A autorização é aplicada no banco e no servidor: o cliente não consulta listas, localização ou perfis privados de terceiros diretamente. — **Reversibility:** one-way — permissões frágeis depois de dados reais publicados criam exposição difícil de desfazer.
- **D-05:** PostGIS armazena localização como `geography(POINT)` com índice GiST; regras que cruzam usuários ficam em RPC/funções autorizadas, embora o matching completo seja da Fase 3.

### Qualidade e dados

- **D-06:** Criar Supabase local, migrações versionadas, dados fictícios e CI para tipos e testes das regras de privacidade; credenciais, coordenadas e exportações reais ficam fora do Git.
- **D-07:** Modelar desde já as entidades do piloto, mas entregar telas e fluxos somente necessários à autenticação, perfil e preferência de descoberta; importação, matching e chat pertencem às fases seguintes.

### the agent's Discretion

- Nomes de arquivos, composição de componentes, navegação de onboarding e bibliotecas de formulários seguem padrões atuais do Expo, preservando os limites acima.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Produto e requisitos
- `.planning/PROJECT.md` — valor central, restrições de privacidade e escolhas de plataforma.
- `.planning/REQUIREMENTS.md` — FOUND-01 a FOUND-04, AUTH-01 a AUTH-02 e GEO-01 a GEO-02.
- `.planning/ROADMAP.md` § Phase 1 — objetivo e critérios de sucesso da fase.

### Pesquisa
- `.planning/research/STACK.md` — orientação de Expo, Supabase Auth, SecureStore e PostGIS.
- `.planning/research/ARCHITECTURE.md` — limites entre cliente, RLS, RPC e dados privados.
- `.planning/research/PITFALLS.md` — riscos de RLS, geolocalização e vazamento de notificações.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Não há código de aplicação ainda; a fase estabelece os padrões iniciais.

### Established Patterns
- Migrações, políticas RLS, tipos e testes devem ser versionados junto da aplicação.

### Integration Points
- Expo client → Supabase Auth e APIs autorizadas; Postgres/PostGIS → RLS e funções de servidor.

</code_context>

<specifics>
## Specific Ideas

- O piloto começa com dados fictícios e quatro participantes conhecidos; privacidade por padrão é mais importante que descoberta ampla.

</specifics>

<deferred>
## Deferred Ideas

None — importação, matching, chat, denúncia, reputação e push já possuem fases dedicadas.

</deferred>

---

*Phase: 1-Fundação Privada e Identidade Android*
*Context gathered: 2026-11-22*
