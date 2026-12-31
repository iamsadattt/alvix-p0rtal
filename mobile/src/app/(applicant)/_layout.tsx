import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Redirect, Tabs, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnchoredHeader,
  AnimatedTabIcon,
  CleanTabButton,
  makeDirectionalTabTransition,
} from '../../components/motion';
import { LoadingView } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../lib/theme';

function applicantHeaderTitle(pathname: string): string {
  if (pathname.endsWith('/applications')) return 'My Applications';
  if (pathname.endsWith('/documents')) return 'Document Checklist';
  if (pathname.endsWith('/profile')) return 'My Profile';
  return 'Alvix Student Portal';
}

export default function ApplicantLayout() {
  const { ready, user } = useAuth();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pathname = usePathname();
  if (!ready) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  if (user.role !== 'APPLICANT') return <Redirect href="/(staff)" />;

  const bottomPad = Math.max(insets.bottom, 24);
  const directional = makeDirectionalTabTransition(width, colors.surface);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <AnchoredHeader title={applicantHeaderTitle(pathname)} backgroundColor={colors.brand900} />
      <Tabs
        detachInactiveScreens={false}
        screenOptions={{
          headerShown: false,
          lazy: false,
          ...directional,
          sceneStyle: { backgroundColor: colors.surface },
          tabBarActiveTintColor: colors.accent500,
          tabBarInactiveTintColor: colors.muted,
          tabBarButton: (props) => <CleanTabButton {...props} />,
          tabBarStyle: {
            backgroundColor: '#fff',
            borderTopColor: colors.border,
            paddingBottom: bottomPad,
            paddingTop: 10,
            height: 68 + bottomPad,
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Ionicons
                  name={focused ? 'home' : 'home-outline'}
                  color={color ? String(color) : colors.muted}
                  size={size - 1}
                />
              </AnimatedTabIcon>
            ),
          }}
        />
        <Tabs.Screen
          name="applications"
          options={{
            title: 'Applications',
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Ionicons
                  name={focused ? 'layers' : 'layers-outline'}
                  color={color ? String(color) : colors.muted}
                  size={size - 1}
                />
              </AnimatedTabIcon>
            ),
          }}
        />
        <Tabs.Screen
          name="documents"
          options={{
            title: 'Documents',
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Ionicons
                  name={focused ? 'checkmark-done-circle' : 'checkmark-done-circle-outline'}
                  color={color ? String(color) : colors.muted}
                  size={size - 1}
                />
              </AnimatedTabIcon>
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Ionicons
                  name={focused ? 'person' : 'person-outline'}
                  color={color ? String(color) : colors.muted}
                  size={size - 1}
                />
              </AnimatedTabIcon>
            ),
          }}
        />
      </Tabs>
    </View>
  );
}
