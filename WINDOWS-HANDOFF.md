# C-Inder — contexto para continuação no Windows

## Objetivo atual

Fazer o login Google via Supabase concluir no Android e retornar ao C-Inder.

## Estado do projeto

- App Expo/React Native, Android-first, em `cinder-app`.
- Supabase configurado; `.env` e `.env.dev` contêm as chaves públicas locais e não devem ser versionados.
- Google OAuth chega até o Google e retorna ao Supabase. O bloqueio observado no emulador ocorre no callback `Supabase -> Expo Go`.
- Foi criado o AVD estável `Cinder_API_35` no disco E. O AVD Android 37 apresentou falha própria do Chrome; não usar como referência para OAuth.
- O Expo Go no AVD 35 abre o app e carrega a tela Google, mas após a aprovação a Custom Tab fica em branco no domínio do Supabase.

## Configuração Supabase esperada

- Google provider configurado com client ID/secret no Supabase.
- Redirect URL do Google Cloud: `https://<project-ref>.supabase.co/auth/v1/callback`.
- Redirect URLs do Supabase devem incluir:
  - `cinder-dev://google-auth`
  - a URL Expo Go local atual, no formato `exp://<IP-DA-MAQUINA>:8081/--/google-auth`
- O IP do WSL usado durante o último teste era `172.22.6.130`; no Windows ele pode mudar.

## Código relevante

- `src/features/auth/google-oauth.ts`: inicia OAuth e restaura a sessão do Supabase.
- `src/features/auth/redirect-validation.ts`: aceita a URL de callback e normaliza uma barra final.
- `tests/redirect.node-test.ts`: cobre o callback Expo com barra final.
- `app.config.ts`: scheme de desenvolvimento `cinder-dev`.

## Diagnóstico e próximo passo recomendado

O ambiente anterior misturava Gradle/Node no WSL com SDK/NDK/emulador no Windows. Isso levou o Android Gradle Plugin/CMake a compilar módulos nativos como API 22 apesar de o app requerer API 24.

Abra este diretório no Windows (Android Studio ou PowerShell) e use o SDK local do Windows diretamente. Antes de usar o build nativo, instale dependências com `npm ci` e gere o Android com:

```powershell
npx expo prebuild --platform android --clean
npx expo run:android
```

Se o erro de `hermestooling`/`minSdkVersion 22` reaparecer, não copie os ajustes feitos em `node_modules` no WSL: eles foram tentativas temporárias, não uma correção válida. Corrija a cadeia Expo/React Native/AGP no ambiente Windows único ou use versões compatíveis.

## Verificação já concluída

- `npm run test:unit`: 6 testes aprovados após a correção de callback.
- O endpoint de autorização Supabase retornou 302 para o Google com as credenciais locais.

## Histórico de execução

- GSD foi atualizado e a Phase 1 foi estruturada/executada no repositório original.
- A cópia atual contém documentação `.planning/` e código da aplicação.
- Não há credenciais em arquivos versionados. Preserve `.env` e `.env.dev` apenas localmente.
