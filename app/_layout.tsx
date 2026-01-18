import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ title: 'Demumu' }} />
        <Stack.Screen name="contacts" options={{ title: '緊急連絡先', presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ title: '設定' }} />
      </Stack>
    </>
  );
}
