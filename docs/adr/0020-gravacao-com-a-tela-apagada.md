# ADR-0020: Gravação da corrida com a tela apagada (Android)

- **Status:** Aceito
- **Data:** 2026-12-29
- **Fase:** 6

## Contexto

Quem corre bloqueia o celular. Pelo navegador, inclusive com o site instalado, o GPS para quando a tela apaga ([ADR-0019](0019-corrida-com-gps.md)). O dono do produto usa Android, e o projeto já gera APK sem loja ([ADR-0007](0007-frontend-expo-universal.md)).

## Decisão

1. No app Android, a gravação usa um **serviço em primeiro plano** (`startLocationUpdatesAsync`), com o aviso fixo "Corrida em andamento".
2. **Sem a permissão de localização o tempo todo** (`ACCESS_BACKGROUND_LOCATION`): o serviço sempre começa com o app aberto, e "durante o uso" basta.
3. **Vale a hora de cada leitura**, não a da entrega: com a tela apagada o Android agrupa e atrasa as posições. O domínio ignora leituras anteriores ao início e fora de ordem.
4. O rascunho também é salvo **ao receber posições**, porque os temporizadores do JavaScript podem parar em segundo plano.
5. Pausar ou encerrar desliga o serviço. Fechar o app nos recentes também: a corrida volta pausada pelo rascunho.
6. Na web nada muda: a tela fica acesa. No APK ela pode apagar.

## Consequências

- ✅ Dá para correr com o celular bloqueado, e a localização continua restrita à gravação.
- ⚠️ Fabricantes com economia de bateria agressiva podem encerrar o app. A tela de início explica como liberar.
- ⚠️ Não há teste automatizado disso: precisa de um aparelho real. O E2E cobre a web, e o domínio cobre os lotes atrasados.
- ⚠️ O APK não se atualiza sozinho: cada versão precisa ser gerada e instalada.
