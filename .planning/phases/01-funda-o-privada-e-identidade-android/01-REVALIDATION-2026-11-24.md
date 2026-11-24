# Revalidação da Fase 1 — 24/11/2026

A validação anterior apontava divergência do formato de história no roadmap e ausência de execução Android. O roadmap agora contém uma história de usuário. Durante a continuação no Windows, login Google, retorno ao app, restauração da sessão após encerramento, cadastro e persistência do raio foram exercitados no emulador Android API 35. Isso não substitui teste em aparelho físico.

Verificações desta rodada:
- Instalação limpa em cópia isolada com `npm ci --legacy-peer-deps=false`, typecheck e 7 testes unitários: aprovados.
- `expo install --check`, verificação de contrato público e segurança dos arquivos rastreados: aprovados.
- Cinco suítes pgTAP, 53 asserções e zero falhas, executadas no banco configurado com identidades sintéticas e rollback; a extensão temporária também foi revertida. Isso não substitui o teste de migração desde banco local vazio.
- Tipos públicos regenerados a partir do esquema remoto atual. A comparação automatizada com o banco local não foi executada porque o Docker não estava disponível.
- Expo Doctor: 19/20. O alerta restante observa que o diretório Android não versionado pode ficar fora de sincronia com a configuração Expo. O diretório foi preservado; o manifesto existente declara o esquema de desenvolvimento e a localização em primeiro plano.

Pendente para a aceitação completa: validar num aparelho Android físico a entrada Google, reabertura com sessão segura e saída. A fase permanece em verificação; não se declara concluída por evidência de emulador.
- Build Android de desenvolvimento x86_64 gerado com sucesso a partir de instalação e prebuild limpos em cópia isolada, com SDK Windows e Ninja atualizado; ainda não é um APK para aparelho ARM.
