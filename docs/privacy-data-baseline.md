# Linha de base de dados e privacidade — Fase 1

Esta linha de base descreve os dados persistidos pelo piloto e a fronteira que uma mudança precisa preservar. Testes, CI e fixtures usam apenas identidades e pontos sintéticos locais; URL, chave publishable, configuração Google e qualquer conta de dashboard pertencem ao desenvolvedor e ficam fora do Git.

| Categoria persistida | Finalidade | Limite de acesso | Gatilho de exclusão/desativação |
| --- | --- | --- | --- |
| Identidade de autenticação Supabase | Vincular sessão ao UUID do titular | Serviço de autenticação; o app usa apenas sessão restaurada | Logout remove a sessão local; encerramento/exclusão de conta exige fluxo de produto aprovado |
| Perfil privado (UUID e apelido) | Exibir a identidade escolhida pelo titular no contexto permitido | Titular; participante de oportunidade somente via projeção pública aprovada | Solicitação de exclusão/desativação de conta |
| Configuração privada de descoberta (ponto aproximado e raio) | Avaliar elegibilidade bilateral no banco | Titular por RPC; nunca é retorno público | Desativação da descoberta, exclusão de conta ou solicitação de exclusão |
| Catálogo de cartas e metadados de importação | Resolver cartas e diagnosticar importações | Processos internos e titular conforme política futura; sem Data API direta | Substituição do snapshot ou exclusão da importação conforme fluxo aprovado |
| Listas, itens e evidência de match | Encontrar compatibilidade e sustentar oportunidade bilateral | Titular; participantes autorizados recebem somente a projeção mínima do match | Exclusão de lista, encerramento da oportunidade ou exclusão de conta |
| Conversas e mensagens | Negociação entre participantes autorizados | Participantes da oportunidade | Encerramento da conversa, exclusão de conta ou regra de retenção aprovada |
| Bloqueios, denúncias, auditoria de moderação e fila interna | Segurança, investigação e operação do serviço | Operação interna com autorização específica; nunca contrato móvel | Somente após política de retenção, revisão de acesso e gatilho operacional aprovados |
| Estado de dispositivo e notificações | Entregar notificações e manter estado operacional do titular | Titular e processos internos autorizados | Logout/desvinculação de dispositivo, exclusão de conta ou política aprovada |

## Contrato móvel aprovado

O cliente recebe somente as RPCs públicas `set_my_profile`, `set_my_discovery_settings` e `get_my_match_opportunities`. Seus retornos não podem incluir coordenadas, raio, distância exata, e-mail, itens de lista, estado de fila ou qualquer relação `private`. O gate `npm run check:public-contract` compara tipos gerados localmente e migrations com essa allow-list; `npm run check:generated-types` impede divergência do artefato versionado.

## Regras de repositório (D-06)

`npm run check:repo-safety` examina somente arquivos rastreados — portanto respeita `.gitignore` — e falha para arquivos de ambiente não exemplares, material de credencial, exportação CSV bruta e fixture com coordenadas que não seja a seed sintética aprovada. `.env.example` contém apenas placeholders públicos. Nunca versione chaves privadas, service role, senhas de banco, CSVs reais, exportações pessoais, links pessoais ou coordenadas reais.

## Aprovação antes de reter registros sensíveis

Antes de criar ou ampliar qualquer registro de auditoria, denúncia ou moderação, documente e aprove: finalidade operacional, titular/categorias afetadas, quem pode acessar, minimização de campos, evento que inicia e encerra retenção, mecanismo de exclusão/desativação, tratamento de solicitação do titular, controles de exportação e responsável pela revisão. Esta fase não define períodos legais de retenção.

## Verificação física obrigatória

O CI cobre somente a fronteira automatizável. O aceite em dispositivo Android está no [README](../README.md#aceite-android-de-privacidade-build-de-desenvolvimento): retorno OAuth no esquema exato, restauração/logout SecureStore, apelido/raio manual, negação de localização em primeiro plano e ausência de rastreamento ou dados de terceiros expostos.
