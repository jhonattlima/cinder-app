# C-Inder

Aplicativo Android para descobrir oportunidades locais de troca de Magic: The Gathering sem expor listas privadas, e-mail ou localização precisa.

## Desenvolvimento local

Requer Node.js, Docker, Android Studio e um emulador/dispositivo Android para o fluxo nativo.

```bash
npm install
npm run supabase:start
npm run supabase:reset
npm run test:db
npm run test:e2e:identity
npm run test:unit
npm run typecheck
npm run supabase:types
```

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
