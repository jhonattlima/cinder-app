# C‑Inder — Especificação inicial de produto e engenharia

**Versão 0.1 · 19 de novembro de 2026 · Contexto de início para o Codex**

C‑Inder, de *Card Binder*, é o nome de trabalho de um aplicativo brasileiro para encontrar jogadores próximos que tenham cartas de Magic: The Gathering que você procura. O piloto pode começar com quatro pessoas de uma mesma comunidade e evoluir para cerca de 500 usuários em um ano. A equipe inicial é Jhonatt Lima com apoio do Codex. O produto é pensado para celular, com extensão à web depois.

## 1. Objetivo e escopo

Hoje, listas de cartas para compra, venda e troca circulam em grupos de WhatsApp. Conferir manualmente quem tem cada carta e quem quer algo em troca consome tempo, e as oportunidades se perdem no histórico. O C‑Inder cruza duas listas privadas por jogador, **Tenho** (*Have*) e **Procuro** (*Want*), aplica um raio bilateral e avisa quando encontra compatibilidade. Trocas recíprocas recebem prioridade. A comunidade inicial pode ser recrutada entre jogadores de Commander que já frequentam os mesmos grupos.

O app conecta jogadores, oferece conversa privada e registra confirmação e reputação. Os participantes decidem como negociar, se compartilham contato e onde ou como entregam as cartas. Agendamento de encontro, endereço de entrega, pagamento, frete, garantia e intermediação financeira ficam fora do MVP. A oportunidade pode acabar em troca ou venda combinada entre as partes. O filtro por modalidade e o preço automático ficam para validação posterior.

**Escopo inicial:** login, duas listas privadas, importação do CSV da LigaMagic, raio de descoberta, matches, alertas, chat textual, bloqueio, denúncia simples para lançamento entre desconhecidos, confirmação bilateral e avaliação. O piloto pode testar essas etapas em entregas sucessivas. A primeira entrega técnica é o match bilateral em contas distintas.

## 2. Conta e privacidade

- Usar **Entrar com Google** com Supabase Auth no piloto. Referenciar `auth.users.id` pelo UUID em perfis e listas. O e-mail fica privado e serve como atributo da conta. O login padrão do Google não fornece telefone como dado garantido. A proposta é dispensá-lo no cadastro e deixar o compartilhamento de contato a critério de cada pessoa.
- Exibir apelido no perfil. O dono acessa suas duas listas; outros jogadores recebem somente as cartas que participaram de um match ativo com eles. Nenhum usuário pode abrir a coleção completa, consultar o valor agregado, ver o e-mail ou obter coordenadas de outro perfil.
- Usar autorização no banco e no servidor. A aplicação cliente não consegue consultar diretamente listas alheias ou geolocalização. Remover dados pessoais de logs e de notificações na tela bloqueada.
- Antes de publicar no iOS com login social, conferir a regra 4.8 da App Store e preparar uma opção equivalente, como Entrar com Apple, conforme aplicável.

## 3. Localização e raio

Cada jogador escolhe um ponto aproximado de referência, como a região em que costuma jogar, e uma distância máxima. O uso da localização atual pode ser opcional para definir o ponto. A proposta inicial usa distância em linha reta com PostGIS. A condição bilateral é `distância ≤ min(raio de A, raio de B)`. Com raios de 10 km e 25 km, a distância máxima do par é 10 km. Distância igual ao limite é válida. O ponto é privado, o app dispensa rastreamento em segundo plano e a interface omite a distância exata. O app usa a posição apenas para descobrir compatibilidade geográfica. São Paulo é um caso importante para validar se o raio é útil na prática.

## 4. Importação e sincronização de listas

### Entrada confirmada · CSV exportado da LigaMagic

1. O jogador escolhe **Tenho** ou **Procuro** e envia o CSV. A prévia mostra as linhas identificadas, as pendências, as quantidades e o que muda ao atualizar a lista.
2. Usar **`Card (EN)` como única coluna de nome**. O campo `Card (PT)` fica fora da lógica de identificação no MVP. Resolver nome inglês no catálogo Scryfall e cruzar pelo `oracle_id` quando disponível. Se o nome estiver ausente, ambíguo ou divergir da impressão, sinalizar para revisão. Edição e número podem ajudar a resolver ambiguidade. Uma linha sem identificação inequívoca fica fora do matching até ser resolvida.
3. Usar `Edicao (Sigla)` e `Card #` para identificar a impressão quando necessário. Mapear siglas divergentes entre provedores conforme forem verificadas. Guardar número de colecionador como texto para preservar formatos especiais. Manter a identidade da carta separada da impressão e das características de cada cópia.
4. Em **Tenho**, preservar quantidade, edição, acabamento, idioma e condição quando informados. Campos ausentes ficam desconhecidos. Em **Procuro**, importar nome e quantidade e, por padrão, aceitar qualquer edição, idioma, condição e acabamento. Mostrar os atributos da origem na prévia e permitir que o jogador os torne exigências explícitas. O idioma do nome usado na busca não implica o idioma da carta física.
5. Salvar uma cópia privada e normalizada no PostgreSQL, com origem e data da última importação válida. Reenviar o CSV atualiza a mesma lista mediante confirmação, com comparação de entradas, saídas e quantidades. Preservar as preferências locais e as marcações de indisponibilidade para itens que continuam presentes. Evitar duplicação ao repetir a mesma entrada.
6. Importação inválida ou incompleta não deve remover cartas por engano. Preservar a última versão válida se a leitura falhar. Apresentar ambiguidades antes de aplicar alterações que possam excluir linhas existentes. Mostrar a data da última atualização de **Tenho**. O matching periódico usa as cópias já salvas, independentemente da atualização das fontes.

### Evidência da amostra real

Uma exportação fornecida por Jhonatt foi lida com **70 linhas e 13 colunas**, delimitadas por vírgula. As 70 linhas tinham `Card (EN)`, sigla de edição e número de colecionador. Havia 70 combinações distintas de edição e número, 25 nomes em português, apenas quantidades unitárias, nove `Foil` explícitos e nenhuma condição ou idioma preenchido. A semântica de `Extras` vazio continua em aberto. O arquivo tem BOM de UTF‑8, mas contém bytes que não são UTF‑8 válido. Retirar o marcador, tentar UTF‑8 estrito e testar uma decodificação legada compatível com Windows‑1252 para esse formato. Usar leitor de CSV com suporte a campos entre aspas e vírgula no nome. O teste de resolução das 70 linhas contra o catálogo continua pendente.

### Entrada em aberto · links da LigaMagic ou de outros provedores

O formato interno e a prévia devem aceitar mais de uma fonte. **LigaMagic e Archidekt** são candidatos, sem dependência exclusiva de nenhum deles. Adicionar uma integração quando houver forma permitida e estável de ler o tipo de lista, identificar seus campos e tratar falhas. Validar permissões, limites, cobertura, privacidade e o comportamento de links indisponíveis. Os links reais da LigaMagic não puderam ser lidos no ambiente de avaliação, que encontrou um bloqueio de acesso. Isso deixa pendente a viabilidade daquele caminho, e o CSV permite avançar com o piloto.

O jogador determina o destino **Tenho** ou **Procuro**. Um link de deck pode iniciar uma lista **Procuro** após revisão. Um deck não demonstra que o jogador possui aquelas cópias ou quer oferecê-las. Se um provedor permitir atualização por link, começar com reimportação manual e manter o último estado válido em caso de falha. Sincronização periódica externa depende das condições de cada fonte.

## 5. Motor de matching e notificações

- Uma oferta é elegível quando as duas contas estão dentro dos respectivos raios, são distintas, não há bloqueio e existe uma carta disponível cujo ID corresponde a uma procura ativa e cujos atributos satisfazem as restrições explícitas. Se a busca exige NM e a condição da oferta é desconhecida, ela não atende à exigência. A busca flexível aceita essa oferta. A quantidade proposta não deve exceder a necessidade nem a disponibilidade.
- Uma oportunidade pode ser unilateral. Uma oportunidade é recíproca quando há itens elegíveis em ambas as direções. A recomendação é priorizar as recíprocas e permitir as unilaterais no piloto. Exibir quais cartas cruzaram e em qual direção. Proteger as duas coleções.
- Exemplo de aceitação: A oferece `Sol Ring` em inglês, NM, de uma edição específica. B aceita qualquer edição, idioma e condição. Mesmo que B tenha encontrado a carta na Liga pesquisando por *Anel Solar*, se ambos os CSVs trazem `Sol Ring` em `Card (EN)`, o C‑Inder resolve o mesmo ID e gera o match. Se B restringir a busca a uma cópia em português, a oferta em inglês deixa de ser elegível.
- Ao mudar lista, preferência, disponibilidade, raio ou bloqueio, invalidar ou recalcular oportunidades afetadas. Usar índices por carta e região e executar a busca incremental no servidor. Persistir resultados antes de notificar.
- Proposta para o piloto: um match consolidado e uma conversa por par. Alertar os dois perfis sobre a primeira oportunidade e quando entra uma carta compatível ainda não apresentada. Reimportação idêntica e mera mudança de quantidade não geram outro alerta. Um match dispensado pode voltar com uma carta nova. A lista de matches no app é o registro principal; o push é genérico.
- Disponibilidade pode ficar desatualizada até a próxima importação. Para o piloto, manter ofertas ativas com a data visível ao dono e, quando útil, no contexto restrito do match. Reavaliar a necessidade de confirmação periódica de disponibilidade com dados de uso.

## 6. Conversa, conclusão e reputação

- Usar chat de texto associado ao match após interesse mútuo. Somente os participantes podem ler e enviar mensagens. Compartilhar WhatsApp ou outro contato é voluntário. A interface dispensa anexos, áudio, digitação, confirmação de leitura e presença no MVP. Uma caixa de mensagens com atualização ao abrir e notificações é suficiente para o piloto.
- **Bloquear** encerra imediatamente envios, novos matches e notificações entre os dois perfis. Aplicar no servidor, inclusive se o bloqueio ocorrer durante uma atualização ou entre a criação e a entrega de um alerta.
- **Denunciar** está disponível a partir do match ou do chat, mesmo sem troca concluída. Permitir escolher um motivo e, quando aplicável, indicar a mensagem relevante. O relato é privado e entra em uma fila para revisão manual. Aplicar medidas proporcionais em caso de denúncia crível e registrar a decisão. Bloqueio sozinho pode servir para um protótipo fechado com conhecidos; a versão com desconhecidos inclui denúncia. Painel avançado, anexos e automação ficam para depois.
- Cada pessoa confirma a conclusão por conta própria. Se só uma confirmar, fica **Aguardando confirmação**. Sem as duas confirmações, a troca pode ser encerrada sem avaliação. Aceitar uma avaliação por pessoa para cada troca confirmada. Proposta: revelar as notas quando as duas forem enviadas ou ao fim de um prazo a definir. Mostrar média, número de trocas e parceiros distintos. Tratar denúncias de segurança no canal privado.
- A conversa pode incluir só parte das cartas do match. Proposta: deixar cada jogador marcar itens e quantidades efetivamente negociados como indisponíveis no C‑Inder, sem presumir que a transação consumiu todas as cartas. Preservar esse ajuste em uma reimportação da mesma oferta e permitir reativação pelo dono. A confirmação do negócio não altera a lista da LigaMagic. Para permitir novas trocas entre o mesmo par, manter registros de troca separados da conversa.

## 7. Stack e estrutura

| Camada | Escolha inicial |
| --- | --- |
| Cliente | TypeScript, React Native, Expo e Expo Router para Android/iOS. Reaproveitar telas e rotas na web quando entrar no roadmap. |
| Conta e dados | Supabase Auth, PostgreSQL, PostGIS e Row Level Security. Usar funções SQL/RPC com autorização explícita para operações que envolvem múltiplos usuários. |
| Catálogo | Scryfall Bulk Data, com projeção local dos campos essenciais. Priorizar impressões em inglês e Magic em papel para o CSV validado. Usar `oracle_id` para identidade quando disponível e ID da impressão quando resolvido. IDs ausentes ou estranhos exigem revisão. |
| Processamento | Alterações de listas e preferências marcam entradas para processamento. Supabase Cron roda o matching em lotes. Uma função de servidor TypeScript despacha e verifica notificações Expo. |
| Desenvolvimento | Um repositório Git privado, com app, funções, migrações SQL, dados fictícios e testes das regras centrais. Supabase local para desenvolvimento e um ambiente hospedado separado para o piloto. EAS Build para builds móveis. Credenciais e projetos sob contas do fundador. |

Entidades de referência: perfil, localização privada, catálogo de cartas e impressões, lista e importação, itens de procura e oferta, indisponibilidade local, match e itens do match, mensagem, bloqueio, denúncia, confirmação de troca, avaliação e eventos de notificação. Use transações para aplicar importações e confirmar estados. Use unicidade para o par, avaliações e eventos de notificação, e projete funções para reexecução segura. Se um job falhar, a próxima execução deve conseguir retomar a fila sem criar matches repetidos. Segredos de servidor ficam fora do app e do Git. Adicione CI simples para executar verificações de tipos e testes.

Para 500 contas há até 124.750 pares antes do filtro. O volume real depende do tamanho das listas, frequência de importações e densidade geográfica. Começar com uma consulta indexada por carta e índice espacial GiST, processar só mudanças relevantes e acompanhar duração, tamanho dos lotes e filas. Tratar o match no app como resultado persistente e o push como canal sujeito a falhas, com controle de duplicidade e recibos. O plano gratuito pode atender ao piloto. Revisar preços, disponibilidade contínua, backup e restauração antes de ampliar a operação. Serviços separados ou filas dedicadas só fazem sentido se as medições justificarem.

## 8. Segurança, privacidade e publicação

- Primeiro piloto por convite com adultos de uma comunidade conhecida. Bloqueio e denúncia abordam segurança desde o match. Reputação indica histórico de negócios, sem prometer identidade certificada ou segurança de um encontro. Considerar limites de novos contatos para contas recentes se houver abuso.
- Coletar o mínimo de dados. Telefone, CPF, selfie, biometria, endereço de encontro e histórico contínuo de localização não são necessários para o piloto. Limitar acesso da moderação a relatos e evidências pertinentes.
- Antes de publicar, definir termos, aviso de privacidade, prazos de guarda e exclusão, processo de revisão das denúncias, preservação de evidências e atendimento a usuários e autoridades. Levar o fluxo real para revisão jurídica no Brasil, incluindo LGPD, eventual aplicação de Marco Civil, CDC e ECA Digital, deveres de plataforma e estrutura empresarial. A empresa e os termos podem delimitar responsabilidades, sem garantia de imunidade.
- Usar identidade visual própria e dados textuais de identificação das cartas no piloto. Avaliar direitos sobre artes e imagens, termos de cada fonte e usos comerciais antes de incorporar material de terceiros. Pesquisar C‑Inder, Cinder, Card Binder e Tinder no INPI antes de investir na marca. C‑Inder é nome de trabalho e a grafia não encerra o exame de marca.
- Conferir App Store e Google Play para chat, denúncia, bloqueio e login antes da distribuição pública.

## 9. Validação e entregas

| Etapa | Entrega verificável |
| --- | --- |
| 1. Fundação | Projeto Expo/Supabase, migrações, autenticação, dois perfis de teste, raio e importação CSV com prévia. Usar dados sintéticos no repositório, reproduzindo BOM, bytes legados e vírgulas entre aspas. |
| 2. Matching | Dois perfis em aparelhos ou sessões separadas recebem a mesma oportunidade. Testar raio bilateral e limite exato, busca flexível e estrita, importação repetida, atualização de disponibilidade e isolamento entre contas. Verificar que uma terceira conta não lê dados do match. |
| 3. Negociação | Interesse mútuo, chat, bloqueio e denúncia, confirmação bilateral e reputação. Testar bloqueio durante o envio, encerramento sem confirmação e tentativa de avaliar duas vezes. |
| 4. Piloto e crescimento | Iniciar com cerca de quatro jogadores e seguir com 30–100 conforme o uso. Crescer até 500 ajustando índices e lotes com métricas reais. Medir ativação das duas listas, tempo até o primeiro match, cartas ainda disponíveis, propostas iniciadas e trocas confirmadas. |

## 10. Decisões em aberto e roadmap

| Ponto | Proposta ou critério |
| --- | --- |
| Primeira distribuição | Selecionar Android, iOS ou piloto web conforme os aparelhos dos quatro convidados. Isso define o caminho de testes e publicação, sem alterar modelo ou backend. |
| Identificação e importação | Verificar a resolução do CSV contra Scryfall e obter amostras de **Tenho** com variantes conhecidas, idioma e condição preenchidos, quantidades maiores, reimpressões e cartas com o mesmo nome. Confirmar a semântica de `Extras` vazio. |
| Links e catálogo | Validar disponibilidade e permissão por fonte. Avaliar Archidekt e LigaMagic. Automatizar sincronização apenas onde houver integração estável. |
| Produto | Confirmar se os participantes querem filtrar venda e troca, quando reenviar alertas e se ofertas antigas devem expirar. Fechar os controles de raio e prazo de revelação das avaliações com dados do piloto. |
| Operação pública | Fechar retenção de chat e denúncias, exclusão, resposta a incidentes e forma de revisão. Validar políticas das lojas, marca e conteúdo de terceiros. |
| Preços futuros | Validar autorização para cotação da LigaMagic e o método do **menor da Liga** em BRL. Proposta: menor oferta anunciada com estoque para a mesma impressão, acabamento, condição e idioma, com fonte, horário e indicação sobre frete. Exibir **sem referência** sem uma oferta comparável. Depois, avaliar somar várias cartas por lado e mostrar a diferença na proposta. |
| Expansão | Web, novos provedores de lista, proposta estruturada com várias cartas, recursos de chat ou moderação quando houver demanda observada. |

## 11. Contexto de mercado e referências

CardTrade e Tavern são os concorrentes brasileiros mais próximos identificados. O primeiro anuncia matching por região; a segunda anuncia leitura de links públicos da LigaMagic e comparações por comunidade. CardTroca serve de referência de fluxo para Pokémon. TradeMatches e TUKAR são benchmarks de compartilhamento e proposta de troca; Cardsphere e Deckbox ajudam a observar usos mais estabelecidos de listas de Magic. A pesquisa pública não confirmou a densidade de negociadores locais nos grupos do piloto. Métricas de troca confirmada valem mais que cadastros ou downloads para testar a hipótese do C‑Inder.

- [CardTrade](https://cardtrade.com.br/) e [Tavern Collectors’ Guild](https://tavern.cards/)
- [Expo Router](https://docs.expo.dev/router/introduction/) e [EAS Build](https://docs.expo.dev/build/introduction/)
- [Supabase Auth com Google](https://supabase.com/docs/guides/auth/social-login/auth-google), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) e [Supabase Cron](https://supabase.com/docs/guides/cron)
- [PostGIS ST_DWithin](https://postgis.net/docs/ST_DWithin.html) e [Scryfall Bulk Data](https://scryfall.com/docs/api/bulk-data)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) e [política de conteúdo gerado pelo usuário do Google Play](https://support.google.com/googleplay/android-developer/answer/9876937?hl=pt-br)
- [Política de conteúdo de fã da Wizards](https://company.wizards.com/pt-BR/legal/fancontentpolicy) e [Manual de Marcas do INPI](https://manualdemarcas.inpi.gov.br/)

## Instrução para a primeira sessão do Codex

Use este arquivo como contexto inicial do repositório. Leia as decisões em aberto antes de implementar. Comece pela primeira entrega verificável: duas contas, importação CSV, listas privadas, raio bilateral e um match gravado sem duplicação. Trate as propostas de comportamento como padrões reversíveis do piloto. Use exemplos fictícios nos testes e mantenha arquivos reais, links pessoais, coordenadas e credenciais fora do repositório.
