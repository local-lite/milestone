import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableWithoutFeedback,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import { useApp, computeAge } from '../context/AppContext';
import { AddChildModal } from './AddChildModal';
import { Child } from '../types';

interface ChildSwitcherModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ChildSwitcherModal: React.FC<ChildSwitcherModalProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const {
    childrenList,
    activeChild,
    setActiveChildId,
    addChild,
    updateChild,
    deleteChild,
    resetToSampleData,
  } = useApp();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<Child | null>(null);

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
          onPress: () => deleteChild(child.id),
        },
      ]
    );
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Data',
      'Reset all data back to the default demo records (Liam, 14 months)?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetToSampleData();
            onClose();
          },
        },
      ]
    );
  };

  return (
    <>
      <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.overlay}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                {/* Drag Handle Bar */}
                <View style={styles.handleBar} />

                {/* Header */}
                <View style={styles.header}>
                  <View style={styles.headerTextCol}>
                    <Text style={styles.title}>Children Profiles</Text>
                    <Text style={styles.subtitle}>Select child or manage family members</Text>
                  </View>
                  <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
                    <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                {/* Children List */}
                <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
                  {childrenList.length === 0 ? (
                    <View style={styles.emptyListWrap}>
                      <Ionicons name="heart-outline" size={40} color={THEME.colors.textMuted} />
                      <Text style={styles.emptyListTitle}>No Child Profiles Yet</Text>
                      <Text style={styles.emptyListDesc}>
                        Add your first child profile below to start recording clinical health data.
                      </Text>
                    </View>
                  ) : (
                    childrenList.map((child) => {
                      const isActive = child.id === activeChild?.id;
                      const age = computeAge(child.birthDate);

                      return (
                        <TouchableOpacity
                          key={child.id}
                          style={[styles.childItem, isActive && styles.childItemActive]}
                          onPress={() => handleSelectChild(child.id)}
                          activeOpacity={0.7}
                        >
                          <View style={[styles.avatar, { backgroundColor: child.avatarColor || THEME.colors.primary }]}>
                            <Text style={styles.avatarText}>{child.name.charAt(0)}</Text>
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
                              {child.gender === 'boy' ? '👦' : child.gender === 'girl' ? '👧' : '✨'} {age.formatted} • Born {child.birthDate}
                            </Text>
                          </View>
                          <View style={styles.actions}>
                            <TouchableOpacity
                              onPress={() => handleEdit(child)}
                              style={styles.iconBtn}
                              activeOpacity={0.7}
                            >
                              <Ionicons name="pencil-outline" size={18} color={THEME.colors.textSecondary} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => handleDelete(child)}
                              style={styles.iconBtn}
                              activeOpacity={0.7}
                            >
                              <Ionicons name="trash-outline" size={18} color={THEME.colors.danger} />
                            </TouchableOpacity>
                          </View>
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
                    <Ionicons name="add-circle-outline" size={20} color={THEME.colors.primary} />
                    <Text style={styles.addChildBtnText}>
                      {childrenList.length === 0 ? 'Add First Child' : 'Add Another Child'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.resetBtn} onPress={handleReset} activeOpacity={0.7}>
                    <Ionicons name="refresh-outline" size={16} color={THEME.colors.textMuted} />
                    <Text style={styles.resetBtnText}>Restore Demo Dataset</Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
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
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: THEME.colors.cardBackground,
    borderTopLeftRadius: THEME.radii.xl,
    borderTopRightRadius: THEME.radii.xl,
    maxHeight: '85%',
    ...THEME.shadows.card,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: THEME.colors.border,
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
    borderBottomColor: THEME.colors.border,
  },
  headerTextCol: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    fontSize: THEME.typography.sizes.lg,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  subtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  childItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 10,
    backgroundColor: THEME.colors.cardBackground,
  },
  childItemActive: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primaryLight,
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
    fontSize: THEME.typography.sizes.lg,
    fontWeight: '700',
    color: '#FFFFFF',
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
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  activePill: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: THEME.radii.full,
  },
  activePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFF',
  },
  childAge: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    padding: 6,
    borderRadius: THEME.radii.sm,
    backgroundColor: THEME.colors.surfaceSubtle,
  },
  addChildBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: THEME.radii.md,
    borderWidth: 1.5,
    borderColor: THEME.colors.primary,
    borderStyle: 'dashed',
    marginTop: 6,
    gap: 8,
  },
  addChildBtnText: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '600',
    color: THEME.colors.primary,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 14,
    marginBottom: 10,
    gap: 6,
  },
  resetBtnText: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
    fontWeight: '500',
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
    color: THEME.colors.textPrimary,
    marginTop: 10,
    marginBottom: 4,
  },
  emptyListDesc: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 260,
  },
});
