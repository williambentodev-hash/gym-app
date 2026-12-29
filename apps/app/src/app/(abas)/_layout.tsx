import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { BarraInferior, Topo } from '../../ui/navegacao';
import { cores } from '../../ui/tema';

// O topo fica fora do <Tabs>: como cabeçalho de cada aba, seria montado cinco vezes.
export default function Abas() {
  return (
    <View style={{ flex: 1, backgroundColor: cores.fundo }}>
      <Topo />
      <Tabs tabBar={() => <BarraInferior />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: cores.fundo } }}>
        <Tabs.Screen name="index" options={{ title: 'Hoje' }} />
        <Tabs.Screen name="fichas" options={{ title: 'Fichas' }} />
        <Tabs.Screen name="corrida" options={{ title: 'Corrida' }} />
        <Tabs.Screen name="progresso" options={{ title: 'Progresso' }} />
        <Tabs.Screen name="conta" options={{ title: 'Conta' }} />
      </Tabs>
    </View>
  );
}
