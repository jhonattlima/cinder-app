# C-Inder

Aplicativo Android para descobrir oportunidades locais de troca de Magic: The Gathering sem expor listas privadas, e-mail ou localização precisa.

## Visão geral

O C-Inder aproxima jogadores que possuem interesses complementares sem transformar coleções privadas em um catálogo público. O servidor calcula oportunidades permitidas e devolve apenas projeções mínimas, protegidas por Row Level Security, sem revelar listas completas ou coordenadas exatas.

## Principais recursos

- Autenticação Google com retorno seguro ao aplicativo Android.
- Sessão persistida localmente por meio do SecureStore.
- Onboarding com apelido e raio de descoberta configurável.
- Localização opcional, limitada ao primeiro plano e com entrada manual alternativa.
- Projeções de oportunidades sem exposição de inventários ou dados pessoais.
- Políticas RLS, testes pgTAP e tracer autenticado contra Supabase local.
- Variantes separadas para desenvolvimento e piloto.

## Stack

- React Native, Expo Router e TypeScript.
- Supabase para autenticação, PostgreSQL, migrations e Row Level Security.
- Vitest, pgTAP e scripts de verificação de privacidade.
- Android nativo gerado pelo Expo para execução e validação em dispositivo.

## Desenvolvimento local

Requer Node.js, Docker, Android Studio e um emulador/dispositivo Android para o fluxo nativo.

```bash
npm ci
npm run ci
```

`npm run ci` usa somente Docker e o Supabase local: inicia a stack, reaplica migrations e seed sintéticos, executa pgTAP/RLS, o tracer autenticado, Vitest, TypeScript, a comparação de tipos gerados e os gates de privacidade. Não requer URL, chave ou projeto hospedado.

Os comandos individuais são: `npm run ci:database` (reset, pgTAP e tracer), `npm run typecheck`, `npm run test:unit`, `npm run check:generated-types`, `npm run check:repo-safety` e `npm run check:public-contract`. O workflow de pull request executa o mesmo `npm run ci`.

O tracer cria exclusivamente usuários sintéticos contra o Supabase local. Ele não usa projeto remoto, e-mail pessoal, coordenadas reais, exportações ou CSVs reais.

Para abrir o cliente, copie `.env.example` para `.env`, preencha somente a URL pública e a publishable key do seu projeto de desenvolvimento, e execute:

```bash
npm run android:dev
```

Os builds usam `CINDER_BUILD_VARIANT=development` (padrão, esquema `cinder-dev`, pacote `br.com.cinder.dev`) ou `CINDER_BUILD_VARIANT=pilot` (esquema `cinder-pilot`, pacote `br.com.cinder.pilot`). Não coloque service role, senha do banco, segredo Google ou qualquer outro segredo em `EXPO_PUBLIC_*`.

## Configuração de dashboards

1. Crie projetos Supabase distintos para desenvolvimento e piloto.
2. Em cada projeto, obtenha URL e publishable key em **Project Settings → Data API**.
3. Em **Authentication → Providers → Google**, habilite Google para o projeto correspondente.
4. Em **Authentication → URL Configuration**, adicione exatamente `cinder-dev://google-auth` ao projeto de desenvolvimento e `cinder-pilot://google-auth` ao piloto.
5. No Google Cloud Console, crie clientes OAuth web separados e registre o callback `/auth/v1/callback` do respectivo projeto Supabase. Copie client ID e client secret somente para o provedor Google do dashboard Supabase.

A sessão do aparelho é persistida via SecureStore. O cliente nunca recebe uma chave privilegiada, consulta perfis/localizações de terceiros nem registra tokens, callbacks, e-mails ou coordenadas.

## Aceite Android de privacidade (build de desenvolvimento)

Depois de configurar dashboards próprios e não versionados, faça esta verificação em uma instalação nova do build de desenvolvimento:

1. Confirme no dashboard que o callback é exatamente `cinder-dev://google-auth` (ou `cinder-pilot://google-auth` para o piloto), instale o build e conclua o login Google com retorno ao app.
2. Force o encerramento e reabra o app para confirmar que a sessão foi restaurada pelo SecureStore; então faça logout e confirme que as telas privadas voltam a exigir login.
3. Salve apelido e raio usando a entrada manual. Em seguida, acione a ajuda de localização, negue a permissão de primeiro plano e confirme que a entrada manual continua disponível.
4. Inspecione permissões Android e telas: não pode haver pedido de localização em segundo plano, rastreamento contínuo, coordenadas, distância exata, e-mail, perfil/lista de outro jogador ou segredo exibido.

Não registre capturas com dados pessoais no repositório. Consulte [a linha de base de dados](docs/privacy-data-baseline.md) antes de aprovar qualquer novo dado persistido ou contrato público.

## Estrutura do repositório

- `app/`: rotas, autenticação, onboarding e configurações do aplicativo.
- `src/lib/`: configuração de ambiente e cliente Supabase.
- `supabase/migrations/`: modelo de dados e políticas de autorização.
- `supabase/tests/`: testes pgTAP das regras de banco.
- `tests/`: testes unitários e contratos públicos.
- `scripts/ci/`: gates de segurança, tipos gerados e privacidade.
- `android/`: projeto Android nativo para builds locais.
- `docs/`: decisões e linha de base de privacidade.

## Segurança e dados locais

Arquivos `.env`, variantes locais, keystores, certificados e chaves privadas são ignorados pelo Git. O `.env.example` contém apenas placeholders de configuração pública. Antes de qualquer commit, execute `npm run check:repo-safety` e confirme que não há dados pessoais, credenciais ou capturas reais no diff.
