import React from 'react';
import { Redirect } from 'expo-router';
import { Stack as JSStack } from 'expo-router/js-stack';
import { makeUnifiedStackTransition } from '../../components/motion';
import { LoadingView } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../lib/theme';

const stackTransition = makeUnifiedStackTransition(colors.surface);

export default function StaffStackLayout() {
  const { ready, user } = useAuth();
  if (!ready) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  if (user.role === 'APPLICANT') return <Redirect href="/(applicant)" />;

  return (
    <JSStack
      detachInactiveScreens={false}
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.brand900,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700', fontSize: 17 },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        cardStyle: { backgroundColor: colors.surface },
        gestureEnabled: false,
        ...stackTransition,
      }}
    >
      <JSStack.Screen name="(tabs)" options={{ headerShown: false }} />
      <JSStack.Screen name="applicant/[id]" options={{ title: 'Applicant Dossier' }} />
      <JSStack.Screen name="universities" options={{ title: 'Universities' }} />
      <JSStack.Screen name="programs" options={{ title: 'Programs' }} />
      <JSStack.Screen name="majors" options={{ title: 'Majors' }} />
      <JSStack.Screen name="areas" options={{ title: 'Areas' }} />
      <JSStack.Screen name="intakes" options={{ title: 'Intakes' }} />
      <JSStack.Screen name="users" options={{ title: 'Staff Users' }} />
    </JSStack>
  );
}
