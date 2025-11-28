import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CarrinhoProvider } from '../contexts/CarrinhoContext';

export default function RootLayout() {
  return (
    <CarrinhoProvider>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="register-details" />
        <Stack.Screen name="morador/home" />
        <Stack.Screen name="prestador/home" />
        <Stack.Screen name="admin/home" />
        <Stack.Screen name="sindico/home" />
      </Stack>
    </CarrinhoProvider>
  );
}
