import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../context/AuthContext';
import { colors } from '../lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            animationDuration: 260,
            contentStyle: { backgroundColor: colors.brand900 },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="login" options={{ animation: 'fade', animationDuration: 280 }} />
          <Stack.Screen
            name="(applicant)"
            options={{ animation: 'fade_from_bottom', animationDuration: 300 }}
          />
          <Stack.Screen
            name="(staff)"
            options={{ animation: 'fade_from_bottom', animationDuration: 300 }}
          />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
