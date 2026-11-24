# Resultado

- Menu lateral com Configurações e Sair; tela separada para nome e alcance, sem solicitar localização novamente.
- Barra ajustável e acessível: 1, 5, 10, ..., 100 km. Regra de 30 dias e limites impostos por RPCs autenticadas; atualização de alcance preserva a localização.
- Migração aplicada ao Supabase. Validação SQL transacional revertida cobriu bloqueio e liberação após 30 dias, limites e atualização de alcance. Emulador confirmou menu, barra por toque e arraste e salvamento; alcance restaurado ao valor anterior.
- Testes unitários e contrato público verificados. Testes pgTAP locais pendentes por Docker indisponível; typecheck mantém erro preexistente newArchEnabled em app.config.ts.
