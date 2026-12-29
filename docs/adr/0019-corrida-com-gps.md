# ADR-0019: Corrida com GPS

- **Status:** Aceito (item 6 alterado no Android pelo [ADR-0020](0020-gravacao-com-a-tela-apagada.md))
- **Data:** 2026-12-29
- **Fase:** 6

## Contexto

O dono do produto quer registrar corridas além dos treinos de academia, tendo o Strava como referência. Uma corrida não tem ficha, série nem descanso, e traz um dado novo e sensível: a localização.

## Decisão

1. **Contexto próprio** (`packages/domain/src/corrida`), sem passar por sessão e série. Eventos: `CorridaRegistrada`, `CorridaEditada`, `CorridaExcluida`, `MetaCorridaDefinida`.
2. **O evento guarda o fato medido:** distância, tempo ativo e percurso com o tempo de cada ponto. Parciais, recordes, subida e totais semanais são projeções (P6).
3. **Percurso compactado:** deltas em texto, no princípio do *encoded polyline*, reduzidos até 12 mil caracteres. Cabe no limite de 16 KB por evento ([ADR-0014](0014-seguranca-e-direitos-do-titular.md)).
4. **Filtro do GPS no domínio, testável:** descarta leitura com imprecisão acima de 35 m, tremor parado e velocidade acima de 12 m/s.
5. **Gravação acima das telas**, com rascunho local a cada 5 s. Se o app fechar, a corrida volta pausada.
6. **Só em primeiro plano**, com a tela mantida acesa. Na web não existe GPS em segundo plano.
7. **Privacidade:** a localização só é lida durante a gravação; a pessoa escolhe se salva o percurso; o traçado é desenhado sem mapa, e o OpenStreetMap só é consultado ao tocar em "Ver no mapa".
8. **Push limitado também por bytes** (800 KB): muitas corridas feitas sem login passariam de 1 MB num lote de 500 eventos e travariam a fila.

## Alternativas descartadas

- **Modelar como série de cardio:** obrigaria a criar uma ficha para correr e não teria lugar para percurso e parciais. O cardio dentro do treino de academia continua como estava.
- **Guardar parciais e recordes no evento:** congelaria a regra de cálculo.
- **Mapa sempre visível:** enviaria a região de cada corrida a terceiros sem a pessoa pedir.
- **Importar do Strava:** exige conta de desenvolvedor e tokens de terceiros.

## Consequências

- ✅ Funciona sem internet e sincroniza pelo mesmo log de eventos, sem mudança no servidor além do cabeçalho `Permissions-Policy`, que passou a permitir geolocalização para o próprio site.
- ⚠️ Com o celular bloqueado, o GPS para, e o trecho entra como linha reta na volta.
- ⚠️ O log é imutável: uma corrida excluída some do app, mas o evento só é apagado com a conta. A política de privacidade diz isso.
- ⚠️ No Android, `expo-location` e `react-native-svg` são módulos nativos: é preciso gerar um APK novo.

## Gatilhos de revisão

- Correr com a tela apagada virar necessidade: gravação em segundo plano no APK (serviço em primeiro plano do Android).
- Uso do mapa crescer além do pessoal: trocar o servidor público do OpenStreetMap por um provedor contratado.
