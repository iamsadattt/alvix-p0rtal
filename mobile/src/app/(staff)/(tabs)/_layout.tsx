import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Tabs, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnchoredHeader,
  AnimatedTabIcon,
  CleanTabButton,
  makeDirectionalTabTransition,
} from '../../../components/motion';
import { colors } from '../../../lib/theme';

function staffHeaderTitle(pathname: string): string {
  if (pathname.endsWith('/applicants')) return 'Applicants';
  if (pathname.endsWith('/applications')) return 'Applications';
  if (pathname.endsWith('/manage')) return 'Master Data & Admin';
  if (pathname.endsWith('/account')) return 'Staff Account';
  return 'Alvix Admin Dashboard';
}

export default function StaffTabsLayout() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pathname = usePathname();
  const bottomPad = Math.max(insets.bottom, 24);
  const directional = makeDirectionalTabTransition(width, colors.surface);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <AnchoredHeader title={staffHeaderTitle(pathname)} backgroundColor={colors.brand900} />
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
          tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600', marginTop: 2 },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Dashboard',
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Ionicons
                  name={focused ? 'stats-chart' : 'stats-chart-outline'}
                  color={color ? String(color) : colors.muted}
                  size={size - 1}
                />
              </AnimatedTabIcon>
            ),
          }}
        />
        <Tabs.Screen
          name="applicants"
          options={{
            title: 'Applicants',
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Ionicons
                  name={focused ? 'people' : 'people-outline'}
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
          name="manage"
          options={{
            title: 'Manage',
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Ionicons
                  name={focused ? 'grid' : 'grid-outline'}
                  color={color ? String(color) : colors.muted}
                  size={size - 1}
                />
              </AnimatedTabIcon>
            ),
          }}
        />
        <Tabs.Screen
          name="account"
          options={{
            title: 'Account',
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Ionicons
                  name={focused ? 'settings' : 'settings-outline'}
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
