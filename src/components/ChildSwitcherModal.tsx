import { Ionicons } from '@expo/vector-icons';
import type React from 'react';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppThemeColors } from '../constants/theme';
import { computeAge, useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import type { Child } from '../types';
import { AddChildModal } from './AddChildModal';

interface ChildSwitcherModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ChildSwitcherModal: React.FC<ChildSwitcherModalProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const {
    childrenList,
    activeChild,
    setActiveChildId,
    addChild,
    updateChild,
    deleteChild,
    can,
  } = useApp();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<Child | null>(null);
  const [menuChild, setMenuChild] = useState<Child | null>(null);

  const handleSelectChild = (id: string) => {
    setActiveChildId(id);
    onClose();
  };

  const handleEdit = (child: Child) => {
    setEditingChild(child);
    setIsAddModalOpen(true);
  };

  const handleDelete = (child: Child) => {
    Alert.alert(
      'Delete Profile',
      `Are you sure you want to delete profile for ${child.name}? This will remove associated logs.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteChild(child.id);
            setMenuChild(null);
          },
        },
      ],
    );
  };

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        transparent
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close switch child backdrop"
          />
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            {/* Drag handle */}
            <View style={styles.handleBar} />

            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerTextCol}>
                <Text style={styles.title}>Switch Child</Text>
                <Text style={styles.subtitle}>
                  Select a profile or add a new family member
                </Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons
                  name="close"
                  size={24}
                  color={colors.onSurfaceVariant}
                />
              </TouchableOpacity>
            </View>

            {/* Children List */}
            <ScrollView
              style={styles.body}
              contentContainerStyle={styles.bodyContent}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled={true}
              scrollEventThrottle={16}
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              bounces={true}
            >
              {childrenList.length === 0 ? (
                <View style={styles.emptyListWrap}>
                  <Ionicons
                    name="people-outline"
                    size={44}
                    color={colors.outline}
                  />
                  <Text style={styles.emptyListTitle}>
                    No Child Profiles Yet
                  </Text>
                  <Text style={styles.emptyListDesc}>
                    Add your first child profile below to begin tracking
                    milestones, growth, and vaccines.
                  </Text>
                </View>
              ) : (
                childrenList.map((child) => {
                  const isActive = child.id === activeChild?.id;
                  const age = computeAge(child.birthDate);

                  return (
                    <TouchableOpacity
                      key={child.id}
                      style={[
                        styles.childItem,
                        isActive && styles.childItemActive,
                      ]}
                      onPress={() => handleSelectChild(child.id)}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.avatar,
                          {
                            backgroundColor:
                              child.avatarColor || colors.primary,
                          },
                        ]}
                      >
                        <Text style={styles.avatarText}>
                          {child.name.charAt(0)}
                        </Text>
                      </View>
                      <View style={styles.childInfo}>
                        <View style={styles.nameRow}>
                          <Text style={styles.childName}>{child.name}</Text>
                          {isActive && (
                            <View style={styles.activePill}>
                              <Text style={styles.activePillText}>Active</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.childAge}>
                          {child.gender === 'boy'
                            ? '👦'
                            : child.gender === 'girl'
                              ? '👧'
                              : '✨'}{' '}
                          {age.formatted} • Born {child.birthDate}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={(e) => {
                          e.stopPropagation();
                          setMenuChild(child);
                        }}
                        style={styles.ellipsisBtn}
                        activeOpacity={0.7}
                        accessibilityLabel={`Options for ${child.name}`}
                      >
                        <Ionicons
                          name="ellipsis-vertical"
                          size={19}
                          color={colors.onSurfaceVariant}
                        />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  );
                })
              )}

              <TouchableOpacity
                style={styles.addChildBtn}
                onPress={() => {
                  setEditingChild(null);
                  setIsAddModalOpen(true);
                }}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={20}
                  color={colors.primary}
                />
                <Text style={styles.addChildBtnText}>
                  {childrenList.length === 0
                    ? 'Add First Child'
                    : 'Add Another Child'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add / Edit Child Modal */}
      <AddChildModal
        visible={isAddModalOpen}
        initialData={editingChild}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingChild(null);
        }}
        onSubmit={(data) => {
          if (editingChild) {
            updateChild(editingChild.id, data);
          } else {
            addChild(data);
          }
          setIsAddModalOpen(false);
          setEditingChild(null);
        }}
      />

      {/* Child Actions Action Sheet Modal */}
      <Modal
        visible={!!menuChild}
        animationType="fade"
        transparent
        onRequestClose={() => setMenuChild(null)}
      >
        <View style={styles.actionMenuOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuChild(null)}
            accessibilityRole="button"
            accessibilityLabel="Close menu backdrop"
          />
          <View
            style={[
              styles.actionMenuSheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            {menuChild && (
              <>
                <View style={styles.actionMenuHeader}>
                  <View
                    style={[
                      styles.actionMenuAvatar,
                      {
                        backgroundColor:
                          menuChild.avatarColor || colors.primary,
                      },
                    ]}
                  >
                    <Text style={styles.actionMenuAvatarText}>
                      {menuChild.name.charAt(0)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.actionMenuTitle} numberOfLines={1}>
                      {menuChild.name}
                    </Text>
                    <Text style={styles.actionMenuSubtitle}>
                      {computeAge(menuChild.birthDate).formatted} • Born{' '}
                      {menuChild.birthDate}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setMenuChild(null)}
                    style={styles.closeBtn}
                  >
                    <Ionicons
                      name="close"
                      size={22}
                      color={colors.onSurfaceVariant}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.actionMenuList}>
                  {can('update', 'children') && (
                    <TouchableOpacity
                      style={styles.actionMenuItem}
                      onPress={() => {
                        const childToEdit = menuChild;
                        setMenuChild(null);
                        handleEdit(childToEdit);
                      }}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.actionMenuIconWrap,
                          { backgroundColor: colors.primaryContainer },
                        ]}
                      >
                        <Ionicons
                          name="pencil-outline"
                          size={18}
                          color={colors.primary}
                        />
                      </View>
                      <View style={styles.actionMenuTextCol}>
                        <Text style={styles.actionMenuItemTitle}>
                          Edit Details
                        </Text>
                        <Text style={styles.actionMenuItemDesc}>
                          Update name, birth date, blood type, or doctor
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={colors.outline}
                      />
                    </TouchableOpacity>
                  )}

                  {can('delete', 'children') && (
                    <TouchableOpacity
                      style={[
                        styles.actionMenuItem,
                        styles.actionMenuItemDestructive,
                      ]}
                      onPress={() => {
                        const childToDelete = menuChild;
                        setMenuChild(null);
                        handleDelete(childToDelete);
                      }}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.actionMenuIconWrap,
                          { backgroundColor: colors.errorContainer },
                        ]}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color={colors.error}
                        />
                      </View>
                      <View style={styles.actionMenuTextCol}>
                        <Text
                          style={[
                            styles.actionMenuItemTitle,
                            { color: colors.error },
                          ]}
                        >
                          Delete Profile
                        </Text>
                        <Text style={styles.actionMenuItemDesc}>
                          Permanently remove this child profile
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={colors.error}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
};

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      maxHeight: '85%',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.15,
      shadowRadius: 10,
      elevation: 5,
    },
    handleBar: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.outlineVariant,
      alignSelf: 'center',
      marginTop: 10,
      marginBottom: 4,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
    },
    headerTextCol: {
      flex: 1,
      paddingRight: 12,
    },
    title: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.onSurface,
    },
    subtitle: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    closeBtn: {
      padding: 6,
    },
    body: {
      flexShrink: 1,
    },
    bodyContent: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 24,
    },
    childItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      marginBottom: 10,
      backgroundColor: colors.surface,
    },
    childItemActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryContainer,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    avatarText: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    childInfo: {
      flex: 1,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    childName: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.onSurface,
    },
    activePill: {
      backgroundColor: colors.primary,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 9999,
    },
    activePillText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    childAge: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    ellipsisBtn: {
      padding: 8,
      borderRadius: 9999,
      backgroundColor: colors.surfaceVariant,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 6,
    },
    addChildBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 14,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: colors.primary,
      borderStyle: 'dashed',
      marginTop: 6,
      gap: 8,
    },
    addChildBtnText: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.primary,
    },
    emptyListWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 32,
      paddingHorizontal: 20,
    },
    emptyListTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.onSurface,
      marginTop: 10,
      marginBottom: 4,
    },
    emptyListDesc: {
      fontSize: 13,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 18,
      maxWidth: 260,
    },
    actionMenuOverlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      justifyContent: 'flex-end',
    },
    actionMenuSheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingTop: 16,
      paddingHorizontal: 20,
    },
    actionMenuHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
    },
    actionMenuAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionMenuAvatarText: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    actionMenuTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.onSurface,
    },
    actionMenuSubtitle: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 1,
    },
    actionMenuList: {
      paddingTop: 8,
      paddingBottom: 8,
    },
    actionMenuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
    },
    actionMenuItemDestructive: {
      borderBottomWidth: 0,
    },
    actionMenuIconWrap: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionMenuTextCol: {
      flex: 1,
    },
    actionMenuItemTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.onSurface,
    },
    actionMenuItemDesc: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 1,
    },
  });
