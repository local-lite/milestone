import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { THEME } from '../constants/theme';

export type BadgeVariant = 'primary' | 'success' | 'warning' | 'danger' | 'teal' | 'neutral' | 'purple';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  style,
  textStyle,
}) => {
  const getColors = () => {
    switch (variant) {
      case 'success':
        return { bg: THEME.colors.successLight, text: THEME.colors.success };
      case 'warning':
        return { bg: THEME.colors.warningLight, text: THEME.colors.warning };
      case 'danger':
        return { bg: THEME.colors.dangerLight, text: THEME.colors.danger };
      case 'teal':
        return { bg: THEME.colors.tealLight, text: THEME.colors.teal };
      case 'purple':
        return { bg: THEME.colors.purpleLight, text: THEME.colors.purple };
      case 'neutral':
        return { bg: THEME.colors.surfaceSubtle, text: THEME.colors.textSecondary };
      case 'primary':
      default:
        return { bg: THEME.colors.primaryLight, text: THEME.colors.primaryDark };
    }
  };

  const colors = getColors();
  const isSm = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.bg,
          paddingHorizontal: isSm ? 7 : 10,
          paddingVertical: isSm ? 2 : 4,
          borderRadius: THEME.radii.full,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            color: colors.text,
            fontSize: isSm ? 10 : 12,
            fontWeight: '600',
          },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    letterSpacing: 0.2,
  },
});
