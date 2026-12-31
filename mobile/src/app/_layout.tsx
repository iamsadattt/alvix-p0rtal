import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MOTION } from '../components/motion';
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
            animationDuration: MOTION.navDuration,
            contentStyle: { backgroundColor: colors.surface },
          }}
        >
          <Stack.Screen
            name="index"
            options={{ contentStyle: { backgroundColor: colors.brand900 } }}
          />
          <Stack.Screen
            name="login"
            options={{
              animation: 'fade',
              animationDuration: MOTION.navDuration,
              contentStyle: { backgroundColor: colors.brand900 },
            }}
          />
          <Stack.Screen
            name="(applicant)"
            options={{
              animation: 'fade',
              animationDuration: MOTION.navDuration,
              contentStyle: { backgroundColor: colors.surface },
            }}
          />
          <Stack.Screen
            name="(staff)"
            options={{
              animation: 'fade',
              animationDuration: MOTION.navDuration,
              contentStyle: { backgroundColor: colors.surface },
            }}
          />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
