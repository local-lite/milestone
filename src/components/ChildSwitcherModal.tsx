import Ionicons from '@expo/vector-icons/Ionicons';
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
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import type { Child } from '../types';
import { computeAge } from '../utils/age';
import { AddChildModal } from './AddChildModal';
import { ModalSheet } from './ModalSheet';
import { SeedRecordsModal } from './SeedRecordsModal';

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
  const [seedingChild, setSeedingChild] = useState<Child | null>(null);
  const [openMenuChildId, setOpenMenuChildId] = useState<string | null>(null);

  const handleClose = () => {
    setOpenMenuChildId(null);
    onClose();
  };

  const canEdit = can('update', 'children');
  const canDelete = can('delete', 'children');
  const hasActions = canEdit || canDelete;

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
        onClose={handleClose}
        footer={
          can('create', 'children') ? (
            <View
              style={[styles.footer, { borderTopColor: colors.outlineVariant }]}
            >
              <TouchableOpacity
                style={[styles.addBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setOpenMenuChildId(null);
                  setEditingChild(null);
                  setIsAddModalOpen(true);
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={20}
                  color={colors.onPrimary}
                />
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
            <Ionicons
              name="people-outline"
              size={40}
              color={colors.onSurfaceVariant}
            />
            <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
              No Child Profiles Yet
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: colors.onSurfaceVariant,
                textAlign: 'center',
              }}
            >
              Tap below to add your first child profile.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10, paddingBottom: 92 }}>
            {childrenList.map((child) => {
              const isSelected = child.id === activeChild?.id;
              const isMenuOpen = openMenuChildId === child.id;
              const age = computeAge(child.birthDate);
              return (
                <View
                  key={child.id}
                  style={{ position: 'relative', zIndex: isMenuOpen ? 50 : 1 }}
                >
                  <TouchableOpacity
                    onPress={() => {
                      setOpenMenuChildId(null);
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
                      <Image
                        source={{ uri: child.photoUri }}
                        style={styles.avatar}
                      />
                    ) : (
                      <View
                        style={[
                          styles.avatar,
                          { backgroundColor: child.avatarColor },
                        ]}
                      >
                        <Text style={styles.avatarText}>
                          {(child.name || '?').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.name, { color: colors.onSurface }]}>
                        {child.name}
                      </Text>
                      <Text
                        style={{ fontSize: 12, color: colors.onSurfaceVariant }}
                      >
                        {age.formatted} • Born {child.birthDate}
                      </Text>
                    </View>
                    {hasActions && (
                      <TouchableOpacity
                        onPress={() =>
                          setOpenMenuChildId(isMenuOpen ? null : child.id)
                        }
                        style={styles.iconBtn}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons
                          name="ellipsis-vertical"
                          size={18}
                          color={colors.onSurfaceVariant}
                        />
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>

                  {isMenuOpen && (
                    <View
                      style={[
                        styles.dropdown,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.outlineVariant,
                        },
                      ]}
                    >
                      {canEdit && (
                        <TouchableOpacity
                          style={styles.dropdownItem}
                          onPress={() => {
                            setOpenMenuChildId(null);
                            setEditingChild(child);
                            setIsAddModalOpen(true);
                          }}
                        >
                          <Ionicons
                            name="create-outline"
                            size={17}
                            color={colors.onSurface}
                          />
                          <Text
                            style={[
                              styles.dropdownText,
                              { color: colors.onSurface },
                            ]}
                          >
                            Edit Child
                          </Text>
                        </TouchableOpacity>
                      )}
                      {canEdit && (
                        <TouchableOpacity
                          style={[
                            styles.dropdownItem,
                            {
                              borderTopWidth: StyleSheet.hairlineWidth,
                              borderTopColor: colors.outlineVariant,
                            },
                          ]}
                          onPress={() => {
                            setOpenMenuChildId(null);
                            setSeedingChild(child);
                          }}
                        >
                          <Ionicons
                            name="sparkles-outline"
                            size={17}
                            color={colors.primary}
                          />
                          <Text
                            style={[
                              styles.dropdownText,
                              { color: colors.primary },
                            ]}
                          >
                            Seed Records by DOB
                          </Text>
                        </TouchableOpacity>
                      )}
                      {canDelete && (
                        <TouchableOpacity
                          style={[
                            styles.dropdownItem,
                            canEdit && {
                              borderTopWidth: StyleSheet.hairlineWidth,
                              borderTopColor: colors.outlineVariant,
                            },
                          ]}
                          onPress={() => {
                            setOpenMenuChildId(null);
                            handleDelete(child);
                          }}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={17}
                            color={colors.error}
                          />
                          <Text
                            style={[
                              styles.dropdownText,
                              { color: colors.error },
                            ]}
                          >
                            Delete Child
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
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

      <SeedRecordsModal
        visible={Boolean(seedingChild)}
        child={seedingChild}
        onClose={() => setSeedingChild(null)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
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
  avatarText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 17,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
  },
  iconBtn: {
    padding: 6,
  },
  dropdown: {
    position: 'absolute',
    top: 48,
    right: 10,
    zIndex: 60,
    minWidth: 188,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dropdownText: {
    fontSize: 14,
    fontWeight: '600',
  },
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
  addBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
