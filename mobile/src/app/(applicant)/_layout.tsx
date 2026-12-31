import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedTabIcon } from '../../components/motion';
import { LoadingView } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../lib/theme';

export default function ApplicantLayout() {
  const { ready, user } = useAuth();
  const insets = useSafeAreaInsets();
  if (!ready) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  if (user.role !== 'APPLICANT') return <Redirect href="/(staff)" />;

  const bottomPad = Math.max(insets.bottom, 24);

  return (
    <Tabs
      screenOptions={{
        animation: 'shift',
        headerStyle: { backgroundColor: colors.brand900 },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700', fontSize: 17 },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.accent500,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: colors.border,
          paddingBottom: bottomPad,
          paddingTop: 8,
          height: 60 + bottomPad,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerTitle: 'Alvix Student Portal',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon focused={focused}>
              <Ionicons
                name={focused ? 'home' : 'home-outline'}
                color={color ? String(color) : colors.muted}
                size={size}
              />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="applications"
        options={{
          title: 'Applications',
          headerTitle: 'My Applications',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon focused={focused}>
              <Ionicons
                name={focused ? 'layers' : 'layers-outline'}
                color={color ? String(color) : colors.muted}
                size={size}
              />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="documents"
        options={{
          title: 'Documents',
          headerTitle: 'Document Checklist',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon focused={focused}>
              <Ionicons
                name={focused ? 'checkmark-done-circle' : 'checkmark-done-circle-outline'}
                color={color ? String(color) : colors.muted}
                size={size}
              />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerTitle: 'My Profile',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon focused={focused}>
              <Ionicons
                name={focused ? 'person' : 'person-outline'}
                color={color ? String(color) : colors.muted}
                size={size}
              />
            </AnimatedTabIcon>
          ),
        }}
      />
    </Tabs>
  );
}
