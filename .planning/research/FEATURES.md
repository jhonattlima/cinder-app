# Feature Research

**Domain:** Aplicativo privado de matching local para trocas de cartas colecionáveis (Magic: The Gathering)
**Researched:** 2026-11-21
**Confidence:** MEDIUM

## Feature Landscape

### Table Stakes (Users Expect These)

O padrão do setor é manter uma lista de cartas para trocar e uma lista de desejos, com importação/entrada prática e uma conversa vinculada à negociação. O que C-Inder deve reter desse padrão é o fluxo de troca, não o modelo de marketplace público. A evidência abaixo vem de documentação oficial de produtos comparáveis; confiança MEDIUM por ser uma combinação de fontes primárias e inferência aplicada ao piloto.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Perfil mínimo com apelido, autenticação Google, área aproximada privada e raio de descoberta | Uma troca local exige saber se o outro participante está dentro de uma distância praticável, sem tornar identidade/endereço públicos. | MEDIUM | P1. Guardar ponto e raio como dados privados; mostrar somente elegibilidade/uma indicação aproximada no match. Não é um mapa público. |
| Listas privadas de **Tenho** e **Procuro**, com quantidade e manutenção básica | Inventário/tradelist/wishlist é o modelo base de ferramentas de troca; sem listas próprias, não existe matching útil. | MEDIUM | P1. `Tenho` deve significar “disponível para troca”, não a coleção completa. Edição/remoção manual é necessária depois da importação. Deckbox usa inventário, tradelist e wishlist separados. [MEDIUM — Deckbox](https://deckbox.org/help/start) |
| Importação CSV LigaMagic com prévia, relatório de linhas e resolução segura de ambiguidades | Listas reais podem ser grandes; entrada carta a carta cria abandono antes do primeiro match. Produtos de coleções igualmente oferecem importação. | HIGH | P1. Aceitar BOM UTF-8 e possíveis bytes Windows-1252 conforme o projeto; identificar por `Card (EN)`, mapear para catálogo local/Scryfall e nunca gravar uma correspondência ambígua silenciosamente. [MEDIUM — Deckbox](https://deckbox.org/help/start), [MEDIUM — ManaTrove](https://manatrove.app/) |
| Descoberta de matches elegíveis entre duas contas distintas | O usuário espera ver quem pode realmente ajudá-lo, em vez de procurar manualmente em grupos ou em coleções inteiras. | HIGH | P1, núcleo do produto. Persistir oportunidades sem duplicatas e só quando `distância ≤ min(raio A, raio B)`; recalcular quando listas, raio ou ponto mudarem. |
| Tela de match com o subconjunto recíproco de cartas | “Há um match” sem explicar quais cartas o torna acionável não inicia uma troca. | MEDIUM | P1. Revelar apenas as cartas que cruzam `Procuro(A) × Tenho(B)` e, quando existir, a direção inversa — nunca a lista/coleção completa de B. Mostrar quantidades disponíveis, não localização nem e-mail. |
| Interesse mútuo e conversa textual vinculada ao match | Trocas locais exigem confirmar interesse e combinar detalhes; plataformas maduras mantêm conversa no contexto da transação. | MEDIUM | P1. Criar thread apenas depois de demonstrar interesse/aceitar o match. Texto simples basta; anexos, áudio, presença e confirmação de leitura não. Deckbox tem chat de troca; TCGplayer relaciona comunicação e resolução à transação. [MEDIUM — Deckbox](https://deckbox.org/help/trade_guidelines), [MEDIUM — TCGplayer](https://help.tcgplayer.com/hc/en-us/articles/201307587-Marketplace-Seller-Agreement) |
| Ciclo de vida da negociação: interesse, conversa, confirmada/cancelada | Uma oportunidade não é uma troca confirmada; o piloto mede negociações confirmadas entre pessoas distintas. | MEDIUM | P1. Modelar estados explícitos e histórico mínimo por match, com confirmação por ambas as partes. Não modelar proposta econômica estruturada nem logística. |
| Bloquear, denunciar e avaliar a contraparte após uma negociação | Para trocas entre desconhecidos, reputação vinculada à transação e via de denúncia são controles básicos de confiança. Produtos de troca e marketplaces usam feedback e escalonamento ligados à operação. | MEDIUM | P1. Bloqueio deve impedir novos matches/contato; denúncia deve preservar evidência e encaminhar à moderação; avaliação só após confirmação bilateral, uma por lado. [MEDIUM — Deckbox](https://deckbox.org/help/trade_guidelines), [MEDIUM — política TCGplayer](https://help.tcgplayer.com/hc/en-us/articles/34818419258391-Seller-Feedback-Policy) |
| Estado visível no app para novos matches e mensagens | Sem algum indicador de novidade, especialmente com poucos usuários, a oportunidade fica esquecida. | LOW | P2 para o piloto: inbox/badges e atualização ao abrir o app. Push é desejável depois que a entrega/notificações e consentimento estiverem prontos; não é pré-requisito do matching verificável. |

### Differentiators (Competitive Advantage)

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Matching geográfico **bilateral** privado | Só entrega oportunidades viáveis para ambos e reduz a exposição: distância válida usa o menor dos dois raios, sem revelar coordenadas. | HIGH | Diferenciador central e P1. Contrasta com descoberta por mapa/listagens; produtos locais frequentemente promovem descoberta e marketplace, como Spell Swap. [MEDIUM — Spell Swap](https://www.spellswapmtg.com/) |
| Revelação mínima baseada em interseção | O jogador descobre uma oportunidade concreta sem publicar binder, wishlist ou coleção inteira. | HIGH | P1. É mais privado do que links compartilhados de binders/wishlists e deve continuar assim mesmo depois de o usuário abrir uma conversa. ManaTrove, por contraste, é baseado em compartilhar links. [MEDIUM — ManaTrove](https://manatrove.app/) |
| Importador orientado ao CSV da LigaMagic, com revisão humana de ambiguidades | Remove a maior fricção de ativação para a comunidade-alvo, sem supor integrações de terceiros frágeis. | HIGH | P1. A qualidade do import é parte da confiança no match: um nome não resolvido deve ficar pendente, não contaminar resultados. |
| Oportunidades recíprocas, não apenas “alguém tem a carta” | Prioriza casos em que os dois jogadores podem se beneficiar, tornando a primeira conversa mais provável de resultar em troca. | HIGH | P1. Classificar a direção unilateral como dado futuro/explicação no match; não converter o MVP em feed de pedidos. |
| Confiança proporcional, vinculada a uma negociação concluída | Bloqueio/denúncia imediatos e avaliação pós-confirmação dão uma camada de segurança sem exigir verificação de identidade, pagamentos ou exposição de endereço. | MEDIUM | P1. A reputação deve ser contextual, limitada e moderável; não criar placar social público. |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Catálogo público de coleções, binders ou wishlists compartilháveis | Parece facilitar descoberta e é comum em ferramentas de binder. | Contradiz a proposta de não expor coleção inteira; facilita scraping, abordagens indesejadas e transforma o produto em vitrine. | Mostrar somente a interseção relevante a um match elegível. |
| Mapa público, check-in, coordenadas/endereço ou localização em segundo plano | Parece tornar o encontro fácil e é comum em produtos “locais”. | Amplia risco físico e de privacidade sem melhorar o matching inicial; alguns concorrentes promovem mapa/hubs, mas isso é escopo de marketplace social. [MEDIUM — Bazaar](https://apps.apple.com/us/app/bazaar-mtg-trades/id6795440260) | Ponto aproximado privado + raio bilateral; participantes combinam local por texto, por conta própria. |
| Pagamentos, compra/venda, frete, escrow, garantia ou rastreamento | Promete resolver todo o ciclo de negociação. | Muda C-Inder para intermediário financeiro/logístico, introduz chargebacks, fraude, suporte e obrigações legais; não valida a hipótese de match local. | Tratar a plataforma como facilitadora de descoberta/conversa e registrar somente confirmação voluntária. |
| Preço automático, “fairness score”, comparação de valores ou contraproposta de múltiplas cartas | Parece reduzir atrito e produtos de binder destacam preços e construção de ofertas. | Cria discussões sobre fonte/tempo/condição/printing, torna o preço uma promessa implícita e desloca foco de validar matches. | Mostrar as cartas compatíveis; deixar valor e composição da troca fora do sistema no piloto. [MEDIUM — ManaTrove](https://manatrove.app/) |
| Sincronização automática por links, scraping ou integrações com plataformas externas | Evita importação manual. | Permissões, formatos e disponibilidade são instáveis; pode expor listas além do consentido. | CSV LigaMagic explícito, prévia e importação idempotente; avaliar integrações somente após validar ativação. |
| Chat geral, anexos/fotos, áudio, status online ou confirmação de leitura | Parece uma experiência de mensageria completa. | Aumenta superfície de moderação, dados sensíveis e complexidade sem ser necessário para iniciar uma troca. | Chat textual mínimo, privado e estritamente vinculado a um match. |
| Agenda de encontro, compartilhamento de endereço, rota ou rastreamento | Parece operacionalizar a troca presencial. | Armazena dados de segurança física e localização precisa, fora do valor central. | Cada par decide o encontro no chat; sugerir boas práticas posteriormente, sem registrar local/endereço. |
| Feed social, seguidores, grupos públicos e ranking de colecionador | Pode estimular crescimento/comunidade. | Reintroduz exposição de identidade/listas, desvia para rede social e é inviável de moderar no piloto de quatro pessoas. | Perfil mínimo, reputação transacional limitada e bloqueio/denúncia. |

## Feature Dependencies

```
Autenticação + perfil privado
    └──requires──> ponto aproximado + raio privado
                           └──requires──> elegibilidade geográfica bilateral

Catálogo local de cartas
    └──requires──> importação CSV com prévia/resolução
                           └──requires──> listas privadas Tenho/Procuro
                                                  └──requires──> matching persistido
                                                                     └──requires──> detalhe da interseção
                                                                                        └──requires──> interesse mútuo
                                                                                                           └──requires──> chat vinculado
                                                                                                                              └──requires──> confirmação bilateral
                                                                                                                                                 └──requires──> avaliação

Bloquear/denunciar ──gates──> descoberta, contato e novos matches
Catálogo público / mapa exato / pagamentos ──conflicts──> privacidade e escopo do MVP
```

### Dependency Notes

- **Importação requer catálogo local:** a entrada só é confiável quando cada linha foi resolvida para uma identidade de carta; ambiguidades precisam bloquear a inclusão daquela linha no match.
- **Matching requer listas e geografia privadas:** a regra bilateral depende dos dois raios, mas nenhum deles deve ser retornado ao outro cliente.
- **Chat requer um match e interesse:** isto impede DMs arbitrárias e reduz spam; também dá contexto à denúncia.
- **Avaliação requer confirmação bilateral:** impedir notas por contatos que não resultaram em negociação reduz manipulação de reputação.
- **Bloqueio deve ser consultado antes de gerar/mostrar o match:** escondê-lo apenas na UI deixaria contatos proibidos acessíveis por RPC ou notificações.

## MVP Definition

### Launch With (v1)

- [ ] Autenticação Google, apelido e configuração privada de ponto aproximado/raio — estabelece participante e elegibilidade, sem expor PII.
- [ ] Catálogo local + importação CSV LigaMagic com BOM/Windows-1252, prévia, erros por linha e resolução explícita de ambiguidades — ativa listas reais com segurança.
- [ ] CRUD privado de Tenho/Procuro com quantidades — fornece a fonte de verdade para matches e manutenção após importação.
- [ ] Matching persistido entre contas distintas, sem duplicata, com regra de distância bilateral e interseção de cartas — valida diretamente a hipótese de valor.
- [ ] Detalhe de match com revelação mínima, interesse e chat textual vinculado — transforma descoberta em conversa sem expor listas completas.
- [ ] Bloqueio, denúncia, confirmação bilateral e avaliação pós-negociação — torna o piloto apto para desconhecidos e mede a métrica de sucesso.
- [ ] Dados fictícios, RLS, testes da regra central e CI — condição de verificabilidade já exigida pelo projeto, não um “polimento” posterior.

### Add After Validation (v1.x)

- [ ] Badges/inbox de novidades e push com consentimento — acrescentar quando houver evidência de oportunidades perdidas por falta de retorno ao app.
- [ ] Filtros e ordenação dos matches (recência, número de cartas cruzadas) — acrescentar quando o volume tornar a lista difícil de priorizar, não antes.
- [ ] Melhorias de importação e formatos adicionais — decidir por frequência de falhas/solicitações observadas, mantendo revisão explícita.
- [ ] Ferramentas operacionais de moderação para denúncias — acrescentar conforme o piloto revele volume e padrões de abuso; o registro/fluxo de denúncia continua v1.

### Future Consideration (v2+)

- [ ] Integrações autorizadas com outros gerenciadores de coleção — somente após confirmação de APIs/permissões e sem tornar links externos fonte implícita de dados.
- [ ] Propostas estruturadas de múltiplas cartas e auxílio de preço — só após validar que há troca suficiente para justificar regras de edição, condição, printing e valores.
- [ ] Descoberta além da comunidade inicial — requer rever segurança, abuso, moderação e privacidade antes de aumentar o raio/rede.
- [ ] iOS e web — depois que o fluxo Android e o modelo de matching tiverem sido validados.

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| CSV com prévia e ambiguidades explícitas | HIGH | HIGH | P1 |
| Listas privadas Tenho/Procuro | HIGH | MEDIUM | P1 |
| Matching bilateral persistido | HIGH | HIGH | P1 |
| Detalhe de interseção sem coleção completa | HIGH | MEDIUM | P1 |
| Interesse + chat textual por match | HIGH | MEDIUM | P1 |
| Bloquear, denunciar, confirmar e avaliar | HIGH | MEDIUM | P1 |
| Inbox/badges e push | MEDIUM | MEDIUM | P2 |
| Filtros/ranking de matches | MEDIUM | LOW | P2 |
| Preço/proposta estruturada | MEDIUM | HIGH | P3 |
| Pagamento, frete e garantia | LOW para validar o match | HIGH | P3 / fora de escopo |
| Mapa/localização exata e agenda | LOW para validar o match | HIGH | P3 / fora de escopo |

**Priority key:**

- P1: Obrigatório para validar o piloto
- P2: Adicionar quando a operação observada justificar
- P3: Futuro; não iniciar antes de evidência de product-market fit

## Competitor Feature Analysis

| Feature | Deckbox | ManaTrove | C-Inder approach |
|---------|---------|-----------|------------------|
| Modelo de listas | Inventário, tradelist e wishlist; suporta importação. [MEDIUM](https://deckbox.org/help/start) | Binder e wishlist; suporta importação. [MEDIUM](https://manatrove.app/) | Somente Tenho e Procuro privadas; Tenho é explicitamente disponível para troca. |
| Como chega ao parceiro | Local trade é iniciado entre pessoas e permite chat/valores. [MEDIUM](https://deckbox.org/help/trade_guidelines) | Usuário compartilha link de binder/wishlist para comparar. [MEDIUM](https://manatrove.app/) | Sistema encontra interseções recíprocas de contas elegíveis; não publica ou compartilha listas completas. |
| Localização e privacidade | Perfil público pode incluir cidade/país; dados postais são trocados por trade. [MEDIUM](https://deckbox.org/privacy) | Uso principal é compartilhamento com parceiro; página não descreve matching geográfico. [MEDIUM](https://manatrove.app/) | Ponto e raio privados; só o resultado da regra bilateral é revelado. |
| Confiança/conflitos | Diretrizes incluem rating, histórico, chat e reporte. [MEDIUM](https://deckbox.org/help/trade_guidelines) | Não é o foco documentado da página de produto. | Bloqueio, denúncia, confirmação bilateral e avaliação mínima desde v1. |
| Preços e transação financeira | Local trade pode exibir total de valores. [MEDIUM](https://deckbox.org/help/trade_guidelines) | Compara preços Scryfall e histórico. [MEDIUM](https://manatrove.app/) | Sem preço, pagamento, frete ou proposta estruturada no piloto. |

## Sources

- [Deckbox — Getting started](https://deckbox.org/help/start) — MEDIUM: fonte primária para listas e importação.
- [Deckbox — Trading guidelines](https://deckbox.org/help/trade_guidelines) — MEDIUM: fonte primária para trade local, chat, feedback e reporte.
- [Deckbox — Privacy policy](https://deckbox.org/privacy) — MEDIUM: fonte primária para o contraste entre perfil/compartilhamento e privacidade de C-Inder.
- [ManaTrove](https://manatrove.app/) — MEDIUM: fonte primária para binder/wishlist, importação, matching por link e preços.
- [Spell Swap](https://www.spellswapmtg.com/) — MEDIUM: fonte primária para padrões atuais de descoberta local/marketplace; usado apenas como contraste de escopo.
- [TCGplayer — Feedback policy](https://help.tcgplayer.com/hc/en-us/articles/34818419258391-Seller-Feedback-Policy) e [Marketplace seller agreement](https://help.tcgplayer.com/hc/en-us/articles/201307587-Marketplace-Seller-Agreement) — MEDIUM: fontes primárias para feedback e escalonamento por transação; pagamentos/logística não são transferidos ao MVP.
- [Scryfall — API FAQ](https://scryfall.com/docs/faqs/i-m-having-trouble-accessing-the-scryfall-api-or-i-m-blocked-17) — MEDIUM: confirma evitar lookups redundantes por carta e reforça catálogo local; a documentação detalhada não estava acessível durante a pesquisa.

### Research Gaps

- Não há pesquisa direta com a comunidade brasileira inicial; antes de v1.x, validar em entrevistas se raio, nome do ponto aproximado e “Tenho” versus coleção completa são compreendidos.
- A política operacional de moderação (SLA, revisão, retenção de evidências e consequências) precisa de definição de fase; esta pesquisa só determina que o produto precisa capturar bloqueio/denúncia e contexto de match.
- Não há evidência suficiente para fixar a melhor estratégia de notificação no piloto; começar com estado in-app e medir retorno é mais apropriado que assumir push.

---
*Feature research for: C-Inder*
*Researched: 2026-11-21*
