import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppProvider } from '../aplicacao/contexto';
import { RastreioProvider } from '../aplicacao/rastreio';
import { cores, fonte } from '../ui/tema';

export default function Raiz() {
  // No Android a fonte vai dentro do APK (plugin expo-font em app.json): carregada depois, o texto já desenhado
  // ficava na fonte do sistema e saía cortado. Aqui ela é carregada para a web.
  // Sem esperar: se a fonte demorar ou falhar (offline), o texto aparece na fonte do sistema.
  useFonts({ Manrope_400Regular, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold });
  return (
    <SafeAreaProvider>
      <AppProvider>
        <RastreioProvider>
        <View style={{ flex: 1, backgroundColor: cores.fundo }}>
          <StatusBar style="light" />
          <NavigationBar style="light" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: cores.fundo },
              headerTintColor: cores.acento,
              headerTitleStyle: { color: cores.texto, fontFamily: fonte.forte },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: cores.fundo },
              headerBackTitle: 'Voltar',
            }}
          >
            <Stack.Screen name="(abas)" options={{ headerShown: false }} />
            <Stack.Screen name="ficha/[fichaId]" options={{ title: 'Ficha' }} />
            <Stack.Screen name="catalogo" options={{ presentation: 'modal', title: 'Exercícios' }} />
            <Stack.Screen name="prescricao" options={{ presentation: 'modal', title: 'Prescrição' }} />
            <Stack.Screen name="execucao/[sessaoId]" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="corrida/gravar" options={{ title: '' }} />
            <Stack.Screen name="corrida/manual" options={{ title: '' }} />
            <Stack.Screen name="corrida/[corridaId]" options={{ title: '' }} />
            <Stack.Screen name="refeicao/[refeicaoId]" options={{ title: '' }} />
            <Stack.Screen name="privacidade" options={{ title: '' }} />
            <Stack.Screen name="sessao/[sessaoId]" options={{ title: '' }} />
            <Stack.Screen name="exercicio" options={{ title: '' }} />
            <Stack.Screen name="ia" options={{ presentation: 'modal', title: '' }} />
          </Stack>
          <FundoBotoesAndroid />
        </View>
        </RastreioProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}

/** Fundo dos três botões do Android. A faixa do sistema (desligada em app.json) sai branca mesmo no tema escuro. */
function FundoBotoesAndroid() {
  const { bottom } = useSafeAreaInsets();
  // Por gestos o rodapé tem ~24 dp e não precisa de fundo; com botões, 48 dp.
  if (Platform.OS !== 'android' || bottom < 40) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bottom, backgroundColor: cores.superficie }} />;
}
