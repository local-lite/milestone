import type React from 'react';
import { useState } from 'react';
import {
  LayoutAnimation,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useApp } from '../context/AppContext';

interface CollapsibleSectionProps {
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  initialExpanded?: boolean;
  children: React.ReactNode;
  badge?: string | number;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  icon = 'chevron-down-outline',
  initialExpanded = false,
  children,
  badge,
}) => {
  const { colors } = useApp();
  const [isExpanded, setIsExpanded] = useState(initialExpanded);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded((prev) => !prev);
  };

  return (
    <View style={[styles.container, { borderColor: colors.outlineVariant }]}>
      <TouchableOpacity
        style={[
          styles.header,
          {
            backgroundColor: colors.surfaceVariant,
          },
          isExpanded && {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.outlineVariant,
          },
        ]}
        onPress={toggleExpand}
        activeOpacity={0.7}
      >
        <View style={styles.titleWrap}>
          {icon ? (
            <Ionicons name={icon} size={16} color={colors.primary} />
          ) : null}
          <Text style={[styles.title, { color: colors.onSurface }]}>
            {title}
          </Text>
          {badge !== undefined && badge !== '' ? (
            <View style={[styles.badge, { backgroundColor: colors.primary }]}>
              <Text style={[styles.badgeText, { color: colors.onPrimary }]}>
                {badge}
              </Text>
            </View>
          ) : null}
        </View>

        <Ionicons
          name={isExpanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.onSurfaceVariant}
        />
      </TouchableOpacity>

      {isExpanded ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 8,
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  content: {
    padding: 14,
  },
});
