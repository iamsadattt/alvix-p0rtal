import React from 'react';
import { Redirect, router, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPressable, AnimatedTabIcon } from '../../components/motion';
import { LoadingView } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../lib/theme';

function BackButton({ fallback }: { fallback: '/(staff)/manage' | '/(staff)/applicants' }) {
  return (
    <AnimatedPressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
      scaleTo={0.85}
      style={{ marginLeft: 14, padding: 4 }}
      accessibilityLabel="Back"
    >
      <Ionicons name="arrow-back" size={22} color="#fff" />
    </AnimatedPressable>
  );
}

export default function StaffLayout() {
  const { ready, user } = useAuth();
  const insets = useSafeAreaInsets();
  if (!ready) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  if (user.role === 'APPLICANT') return <Redirect href="/(applicant)" />;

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
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          headerTitle: 'Alvix Admin Dashboard',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon focused={focused}>
              <Ionicons
                name={focused ? 'stats-chart' : 'stats-chart-outline'}
                color={color ? String(color) : colors.muted}
                size={size}
              />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="applicants"
        options={{
          title: 'Applicants',
          headerTitle: 'Applicants',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon focused={focused}>
              <Ionicons
                name={focused ? 'people' : 'people-outline'}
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
          headerTitle: 'Applications',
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
        name="manage"
        options={{
          title: 'Manage',
          headerTitle: 'Master Data & Admin',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon focused={focused}>
              <Ionicons
                name={focused ? 'grid' : 'grid-outline'}
                color={color ? String(color) : colors.muted}
                size={size}
              />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          headerTitle: 'Staff Account',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon focused={focused}>
              <Ionicons
                name={focused ? 'settings' : 'settings-outline'}
                color={color ? String(color) : colors.muted}
                size={size}
              />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="applicant/[id]"
        options={{
          href: null,
          animation: 'fade',
          headerTitle: 'Applicant Dossier',
          headerLeft: () => <BackButton fallback="/(staff)/applicants" />,
        }}
      />
      <Tabs.Screen
        name="universities"
        options={{
          href: null,
          animation: 'fade',
          headerTitle: 'Universities',
          headerLeft: () => <BackButton fallback="/(staff)/manage" />,
        }}
      />
      <Tabs.Screen
        name="programs"
        options={{
          href: null,
          animation: 'fade',
          headerTitle: 'Programs',
          headerLeft: () => <BackButton fallback="/(staff)/manage" />,
        }}
      />
      <Tabs.Screen
        name="majors"
        options={{
          href: null,
          animation: 'fade',
          headerTitle: 'Majors',
          headerLeft: () => <BackButton fallback="/(staff)/manage" />,
        }}
      />
      <Tabs.Screen
        name="areas"
        options={{
          href: null,
          animation: 'fade',
          headerTitle: 'Areas',
          headerLeft: () => <BackButton fallback="/(staff)/manage" />,
        }}
      />
      <Tabs.Screen
        name="intakes"
        options={{
          href: null,
          animation: 'fade',
          headerTitle: 'Intakes',
          headerLeft: () => <BackButton fallback="/(staff)/manage" />,
        }}
      />
      <Tabs.Screen
        name="users"
        options={{
          href: null,
          animation: 'fade',
          headerTitle: 'Staff Users',
          headerLeft: () => <BackButton fallback="/(staff)/manage" />,
        }}
      />
    </Tabs>
  );
}
