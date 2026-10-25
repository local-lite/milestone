import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { THEME } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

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
  const { colors: themeColors } = useTheme();

  const getColors = () => {
    switch (variant) {
      case 'success':
        return { bg: themeColors.successLight, text: themeColors.success };
      case 'warning':
        return { bg: themeColors.warningLight, text: themeColors.warning };
      case 'danger':
        return { bg: themeColors.dangerLight, text: themeColors.danger };
      case 'teal':
        return { bg: themeColors.tealLight, text: themeColors.teal };
      case 'purple':
        return { bg: themeColors.purpleLight, text: themeColors.purple };
      case 'neutral':
        return { bg: themeColors.surfaceSubtle, text: themeColors.textSecondary };
      case 'primary':
      default:
        return { bg: themeColors.primaryLight, text: themeColors.primaryDark };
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
            fontSize: isSm ? 10 : THEME.typography.sizes.xs,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
