import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SeedRecordsFab } from '../../components/SeedRecordsFab';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { remoteConfig } = useApp();

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.onSurfaceVariant,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.outlineVariant,
            borderTopWidth: 1,
            height: 58 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 8),
            paddingTop: 8,
            shadowColor: isDark ? '#000000' : '#0F172A',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: isDark ? 0.35 : 0.06,
            shadowRadius: 10,
            elevation: 3,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Dashboard',
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? 'pulse' : 'pulse-outline'}
                size={22}
                color={focused ? colors.primary : colors.onSurfaceVariant}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="milestones"
          options={{
            title: 'Milestones',
            href: remoteConfig.milestonesEnabled ? undefined : null,
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? 'ribbon' : 'ribbon-outline'}
                size={22}
                color={focused ? colors.primary : colors.onSurfaceVariant}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="vaccines"
          options={{
            title: 'Vaccines',
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? 'shield-checkmark' : 'shield-checkmark-outline'}
                size={22}
                color={focused ? colors.primary : colors.onSurfaceVariant}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="health"
          options={{
            title: 'Health',
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? 'medkit' : 'medkit-outline'}
                size={22}
                color={focused ? colors.primary : colors.onSurfaceVariant}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="care"
          options={{
            title: 'Care Journal',
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? 'calendar' : 'calendar-outline'}
                size={22}
                color={focused ? colors.primary : colors.onSurfaceVariant}
              />
            ),
          }}
        />
      </Tabs>
      <SeedRecordsFab />
    </View>
  );
}
