import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Modal,
  ViewStyle,
} from 'react-native';
import { DateTimePicker, type DateTimePickerChangeEvent } from '@expo/ui/community/datetime-picker';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';

export interface DatePickerFieldProps {
  label?: string;
  value: string | Date; // "YYYY-MM-DD" string or Date
  onChange: (dateString: string, date: Date) => void;
  maximumDate?: Date;
  minimumDate?: Date;
  mode?: 'date' | 'time' | 'datetime';
  style?: ViewStyle;
  disabled?: boolean;
  placeholder?: string;
}

export const DatePickerField: React.FC<DatePickerFieldProps> = ({
  label,
  value,
  onChange,
  maximumDate,
  minimumDate,
  mode = 'date',
  style,
  disabled = false,
  placeholder = 'Select date',
}) => {
  const [showPicker, setShowPicker] = useState(false);

  // Parse value to Date
  const dateValue = useMemo(() => {
    if (value instanceof Date) return value;
    if (typeof value === 'string' && value.trim()) {
      // Parse YYYY-MM-DD safely without timezone shifting
      const parts = value.split('-');
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        return new Date(year, month, day);
      }
      const parsed = new Date(value);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  }, [value]);

  // Formatted date string for presentation
  const formattedDisplay = useMemo(() => {
    if (!value) return placeholder;
    try {
      return dateValue.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return typeof value === 'string' ? value : placeholder;
    }
  }, [dateValue, value, placeholder]);

  const handleDateChange = (event: DateTimePickerChangeEvent, selectedDate?: Date) => {
    const nextDate = selectedDate || dateValue;
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    const year = nextDate.getFullYear();
    const month = String(nextDate.getMonth() + 1).padStart(2, '0');
    const day = String(nextDate.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    onChange(dateStr, nextDate);
  };

  const handleDismiss = () => {
    setShowPicker(false);
  };

  return (
    <View style={[styles.wrapper, style]}>
      {label && <Text style={styles.label}>{label}</Text>}

      <TouchableOpacity
        style={[styles.inputBox, disabled && styles.inputBoxDisabled]}
        onPress={() => !disabled && setShowPicker(true)}
        activeOpacity={0.7}
      >
        <Ionicons name="calendar-outline" size={18} color={THEME.colors.primary} />
        <Text style={[styles.valueText, !value && styles.placeholderText]}>
          {formattedDisplay}
        </Text>
        <Ionicons name="chevron-down" size={14} color={THEME.colors.textMuted} />
      </TouchableOpacity>

      {/* Android: Dialog modal is handled by DateTimePicker directly */}
      {Platform.OS === 'android' && showPicker && (
        <DateTimePicker
          value={dateValue}
          mode={mode}
          display="default"
          presentation="dialog"
          maximumDate={maximumDate}
          minimumDate={minimumDate}
          onValueChange={handleDateChange}
          onDismiss={handleDismiss}
          accentColor={THEME.colors.primary}
        />
      )}

      {/* iOS: Clean bottom sheet modal with Done button */}
      {Platform.OS === 'ios' && (
        <Modal
          visible={showPicker}
          animationType="fade"
          transparent
          onRequestClose={handleDismiss}
        >
          <View style={styles.iosModalOverlay}>
            <View style={styles.iosPickerContainer}>
              <View style={styles.iosPickerHeader}>
                <Text style={styles.iosPickerTitle}>{label || 'Select Date'}</Text>
                <TouchableOpacity onPress={handleDismiss} style={styles.iosDoneBtn}>
                  <Text style={styles.iosDoneText}>Done</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.iosPickerWrapper}>
                <DateTimePicker
                  value={dateValue}
                  mode={mode}
                  display="inline"
                  maximumDate={maximumDate}
                  minimumDate={minimumDate}
                  onValueChange={handleDateChange}
                  accentColor={THEME.colors.primary}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Web fallback if rendered in web environment */}
      {Platform.OS === 'web' && showPicker && (
        <DateTimePicker
          value={dateValue}
          mode={mode}
          maximumDate={maximumDate}
          minimumDate={minimumDate}
          onValueChange={handleDateChange}
        />
      )}
    </View>
  );
};

// Also export as DatePicker for standard naming
export const DatePicker = DatePickerField;
export default DatePickerField;

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  label: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  inputBoxDisabled: {
    opacity: 0.5,
  },
  valueText: {
    flex: 1,
    fontSize: THEME.typography.sizes.base,
    color: THEME.colors.textPrimary,
    fontWeight: '500',
  },
  placeholderText: {
    color: THEME.colors.textMuted,
  },
  iosModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  iosPickerContainer: {
    backgroundColor: THEME.colors.cardBackground,
    borderTopLeftRadius: THEME.radii.xl,
    borderTopRightRadius: THEME.radii.xl,
    paddingBottom: 30,
    ...THEME.shadows.card,
  },
  iosPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  iosPickerTitle: {
    fontSize: THEME.typography.sizes.md,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  iosDoneBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: THEME.colors.primary,
    borderRadius: THEME.radii.md,
  },
  iosDoneText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  iosPickerWrapper: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
