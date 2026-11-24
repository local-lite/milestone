import { Ionicons } from '@expo/vector-icons';
import type React from 'react';
import { useState } from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { computeAge, useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import type { Child } from '../types';
import { AddChildModal } from './AddChildModal';
import { ModalSheet } from './ModalSheet';

interface ChildSwitcherModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ChildSwitcherModal: React.FC<ChildSwitcherModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();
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

  const handleDelete = (child: Child) => {
    Alert.alert(
      'Delete Profile',
      `Delete ${child.name}'s profile and all saved records?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteChild(child.id),
        },
      ],
    );
  };

  return (
    <>
      <ModalSheet
        visible={visible}
        title="Switch Child"
        subtitle="Select a profile or add a new family member"
        onClose={onClose}
        footer={
          can('create', 'children') ? (
            <View
              style={[
                styles.footer,
                { borderTopColor: colors.outlineVariant },
              ]}
            >
              <TouchableOpacity
                style={[styles.addBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setEditingChild(null);
                  setIsAddModalOpen(true);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="add-circle-outline" size={20} color={colors.onPrimary} />
                <Text style={[styles.addBtnText, { color: colors.onPrimary }]}>
                  Add Child Profile
                </Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
      >
        {childrenList.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="people-outline" size={40} color={colors.onSurfaceVariant} />
            <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
              No Child Profiles Yet
            </Text>
            <Text style={{ fontSize: 13, color: colors.onSurfaceVariant, textAlign: 'center' }}>
              Tap below to add your first child profile.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {childrenList.map((child) => {
              const isSelected = child.id === activeChild?.id;
              const age = computeAge(child.birthDate);
              return (
                <TouchableOpacity
                  key={child.id}
                  onPress={() => {
                    setActiveChildId(child.id);
                    onClose();
                  }}
                  activeOpacity={0.75}
                  style={[
                    styles.card,
                    {
                      backgroundColor: isSelected
                        ? colors.primaryContainer
                        : colors.surfaceVariant,
                      borderColor: isSelected
                        ? colors.primary
                        : colors.outlineVariant,
                    },
                  ]}
                >
                  {child.photoUri ? (
                    <Image source={{ uri: child.photoUri }} style={styles.avatar} />
                  ) : (
                    <View
                      style={[styles.avatar, { backgroundColor: child.avatarColor }]}
                    >
                      <Text style={styles.avatarText}>
                        {child.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.name, { color: colors.onSurface }]}>
                      {child.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
                      {age.formatted} • Born {child.birthDate}
                    </Text>
                  </View>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                  )}
                  {can('update', 'children') && (
                    <TouchableOpacity
                      onPress={() => {
                        setEditingChild(child);
                        setIsAddModalOpen(true);
                      }}
                      style={styles.iconBtn}
                    >
                      <Ionicons name="create-outline" size={18} color={colors.onSurfaceVariant} />
                    </TouchableOpacity>
                  )}
                  {can('delete', 'children') && (
                    <TouchableOpacity
                      onPress={() => handleDelete(child)}
                      style={styles.iconBtn}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.error} />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ModalSheet>

      <AddChildModal
        visible={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingChild(null);
        }}
        initialData={editingChild}
        onSubmit={(data) => {
          if (editingChild) updateChild(editingChild.id, data);
          else addChild(data);
        }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  emptyWrap: { alignItems: 'center', paddingVertical: 28, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFF', fontWeight: '800', fontSize: 17 },
  name: { fontSize: 15, fontWeight: '700' },
  iconBtn: { padding: 6 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  addBtnText: { fontSize: 15, fontWeight: '700' },
});
