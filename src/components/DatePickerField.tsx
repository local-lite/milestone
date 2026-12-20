import {
  DateTimePicker,
  type DateTimePickerChangeEvent,
} from '@expo/ui/community/datetime-picker';
import Ionicons from '@expo/vector-icons/Ionicons';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import type { AppThemeColors } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

export interface DatePickerFieldProps {
  label?: string;
  value: string | Date; // ISO string, "YYYY-MM-DD", or Date
  onChange: (formattedString: string, date: Date) => void;
  maximumDate?: Date;
  minimumDate?: Date;
  mode?: 'date' | 'time' | 'datetime';
  style?: ViewStyle;
  disabled?: boolean;
  placeholder?: string;
  showNowButton?: boolean;
}

type OpenPickerMode = 'date' | 'time';

interface PickerSession {
  value: Date;
  minimumDate?: Date;
  maximumDate?: Date;
}

interface NativePickerProps {
  value: Date;
  mode: OpenPickerMode;
  display: 'default' | 'spinner' | 'inline';
  minimumDate?: Date;
  maximumDate?: Date;
  accentColor: string;
  onValueChange: (event: DateTimePickerChangeEvent, date?: Date) => void;
  onDismiss: () => void;
}

// Memoized so a parent re-render (the selected value, or `maximumDate={new Date()}`)
// cannot push new props into the native calendar while it is open. Those updates
// rebuild the picker and snap the highlight back to today.
const NativeDateTimePicker = React.memo(function NativeDateTimePicker({
  value,
  mode,
  display,
  minimumDate,
  maximumDate,
  accentColor,
  onValueChange,
  onDismiss,
}: NativePickerProps) {
  return (
    <DateTimePicker
      value={value}
      mode={mode}
      display={display}
      presentation="dialog"
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      onValueChange={onValueChange}
      onDismiss={onDismiss}
      accentColor={accentColor}
    />
  );
});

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
  showNowButton = true,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // activePickerMode: which native picker is open ('date' or 'time')
  const [activePickerMode, setActivePickerMode] =
    useState<OpenPickerMode | null>(null);
  // Props captured when the picker opens. Android's dialog reads `initialDate`
  // only at mount, and a later `maximumDate={new Date()}` rebuilds it.
  const [session, setSession] = useState<PickerSession | null>(null);

  // Parse value to Date safely
  const dateValue = useMemo(() => {
    if (value instanceof Date && !isNaN(value.getTime())) return value;
    if (typeof value === 'string' && value.trim()) {
      const timeMatch = /^(\d{2}):(\d{2})$/.exec(value.trim());
      if (timeMatch) {
        const parsed = new Date();
        parsed.setHours(Number(timeMatch[1]), Number(timeMatch[2]), 0, 0);
        return parsed;
      }
      // Parse YYYY-MM-DD safely without timezone shifting
      const parts = value.split('-');
      if (parts.length === 3 && !value.includes('T')) {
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

  // Formatted date string for display (e.g., "Oct 25, 2026")
  const formattedDate = useMemo(() => {
    if (!value) return placeholder;
    try {
      return dateValue.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return String(value);
    }
  }, [dateValue, value, placeholder]);

  // Formatted time string for display (e.g., "02:30 PM")
  const formattedTime = useMemo(() => {
    try {
      return dateValue.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '--:--';
    }
  }, [dateValue]);

  const emitChange = useCallback(
    (nextDate: Date) => {
      if (mode === 'date') {
        const year = nextDate.getFullYear();
        const month = String(nextDate.getMonth() + 1).padStart(2, '0');
        const day = String(nextDate.getDate()).padStart(2, '0');
        onChange(`${year}-${month}-${day}`, nextDate);
      } else if (mode === 'time') {
        const hours = String(nextDate.getHours()).padStart(2, '0');
        const mins = String(nextDate.getMinutes()).padStart(2, '0');
        onChange(`${hours}:${mins}`, nextDate);
      } else {
        // datetime: emit ISO string
        onChange(nextDate.toISOString(), nextDate);
      }
    },
    [mode, onChange],
  );

  const emitChangeRef = useRef(emitChange);
  const modeRef = useRef(mode);
  const activePickerModeRef = useRef(activePickerMode);
  const dateValueRef = useRef(dateValue);

  useEffect(() => {
    emitChangeRef.current = emitChange;
    modeRef.current = mode;
    activePickerModeRef.current = activePickerMode;
    dateValueRef.current = dateValue;
  }, [emitChange, mode, activePickerMode, dateValue]);

  const closePicker = useCallback(() => {
    setSession(null);
    setActivePickerMode(null);
  }, []);

  const openPicker = (next: OpenPickerMode) => {
    if (disabled) return;
    const seed = new Date(dateValue.getTime());
    setSession({
      value: seed,
      minimumDate:
        next === 'date' && minimumDate
          ? new Date(minimumDate.getTime())
          : undefined,
      maximumDate:
        next === 'date' && maximumDate
          ? new Date(maximumDate.getTime())
          : undefined,
    });
    setActivePickerMode(next);
  };

  const handlePickerChange = useCallback(
    (event: DateTimePickerChangeEvent, date?: Date) => {
      const pickerMode = activePickerModeRef.current;
      const currentMode = modeRef.current;
      const base = dateValueRef.current;

      const selectedDate =
        date ??
        (event?.nativeEvent?.timestamp
          ? new Date(event.nativeEvent.timestamp)
          : undefined);
      if (!selectedDate || Number.isNaN(selectedDate.getTime())) {
        if (Platform.OS === 'android') closePicker();
        return;
      }

      let next = selectedDate;
      if (currentMode === 'datetime') {
        next = new Date(base.getTime());
        if (pickerMode === 'time') {
          next.setHours(
            selectedDate.getHours(),
            selectedDate.getMinutes(),
            0,
            0,
          );
        } else if (pickerMode === 'date') {
          next.setFullYear(
            selectedDate.getFullYear(),
            selectedDate.getMonth(),
            selectedDate.getDate(),
          );
        } else {
          next = selectedDate;
        }
      }

      emitChangeRef.current(next);

      if (Platform.OS === 'android') closePicker();
    },
    [closePicker],
  );

  const handleSetNow = () => {
    emitChange(new Date());
  };

  const pickerDisplay =
    Platform.OS === 'ios'
      ? activePickerMode === 'time'
        ? 'spinner'
        : 'inline'
      : 'default';

  return (
    <View style={[styles.wrapper, style]}>
      {/* Label and Quick "Now" button */}
      <View style={styles.labelRow}>
        {label && <Text style={styles.label}>{label}</Text>}
        {mode === 'datetime' && showNowButton && !disabled && (
          <TouchableOpacity
            onPress={handleSetNow}
            style={styles.nowBadge}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh-outline" size={12} color={colors.primary} />
            <Text style={styles.nowText}>Set to Now</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Input Pickers Row */}
      {mode === 'datetime' ? (
        <View style={styles.dualPickerRow}>
          {/* Date Selector Pill */}
          <TouchableOpacity
            style={[
              styles.inputBox,
              styles.dualBox,
              disabled && styles.inputBoxDisabled,
            ]}
            onPress={() => openPicker('date')}
            activeOpacity={0.7}
          >
            <Ionicons
              name="calendar-outline"
              size={17}
              color={colors.primary}
            />
            <Text
              style={[styles.valueText, !value && styles.placeholderText]}
              numberOfLines={1}
            >
              {formattedDate}
            </Text>
            <Ionicons
              name="chevron-down"
              size={13}
              color={colors.onSurfaceVariant}
            />
          </TouchableOpacity>

          {/* Time Selector Pill */}
          <TouchableOpacity
            style={[
              styles.inputBox,
              styles.dualBox,
              disabled && styles.inputBoxDisabled,
            ]}
            onPress={() => openPicker('time')}
            activeOpacity={0.7}
          >
            <Ionicons name="time-outline" size={17} color={colors.tertiary} />
            <Text style={styles.valueText} numberOfLines={1}>
              {formattedTime}
            </Text>
            <Ionicons
              name="chevron-down"
              size={13}
              color={colors.onSurfaceVariant}
            />
          </TouchableOpacity>
        </View>
      ) : (
        /* Single Mode (date or time) */
        <TouchableOpacity
          style={[styles.inputBox, disabled && styles.inputBoxDisabled]}
          onPress={() => openPicker(mode === 'time' ? 'time' : 'date')}
          activeOpacity={0.7}
        >
          <Ionicons
            name={mode === 'time' ? 'time-outline' : 'calendar-outline'}
            size={18}
            color={colors.primary}
          />
          <Text style={[styles.valueText, !value && styles.placeholderText]}>
            {mode === 'time' ? formattedTime : formattedDate}
          </Text>
          <Ionicons
            name="chevron-down"
            size={14}
            color={colors.onSurfaceVariant}
          />
        </TouchableOpacity>
      )}

      {/* Android: Native dialog (either date or time) */}
      {Platform.OS === 'android' && session && activePickerMode !== null && (
        <NativeDateTimePicker
          value={session.value}
          mode={activePickerMode}
          display={pickerDisplay}
          minimumDate={session.minimumDate}
          maximumDate={session.maximumDate}
          accentColor={colors.primary}
          onValueChange={handlePickerChange}
          onDismiss={closePicker}
        />
      )}

      {/* iOS: Bottom sheet modal with Done button */}
      {Platform.OS === 'ios' && (
        <Modal
          visible={session !== null && activePickerMode !== null}
          animationType="fade"
          transparent
          onRequestClose={closePicker}
        >
          <View style={styles.iosModalOverlay}>
            <View style={styles.iosPickerContainer}>
              <View style={styles.iosPickerHeader}>
                <Text style={styles.iosPickerTitle}>
                  {activePickerMode === 'time' ? 'Select Time' : 'Select Date'}
                </Text>
                <TouchableOpacity
                  onPress={closePicker}
                  style={styles.iosDoneBtn}
                >
                  <Text style={styles.iosDoneText}>Done</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.iosPickerWrapper}>
                {session && activePickerMode !== null && (
                  <NativeDateTimePicker
                    value={session.value}
                    mode={activePickerMode}
                    display={pickerDisplay}
                    minimumDate={session.minimumDate}
                    maximumDate={session.maximumDate}
                    accentColor={colors.primary}
                    onValueChange={handlePickerChange}
                    onDismiss={closePicker}
                  />
                )}
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Web fallback */}
      {Platform.OS === 'web' && session && activePickerMode !== null && (
        <DateTimePicker
          value={session.value}
          mode={activePickerMode}
          display={pickerDisplay}
          maximumDate={session.maximumDate}
          minimumDate={session.minimumDate}
          onValueChange={handlePickerChange}
        />
      )}
    </View>
  );
};

export default DatePickerField;

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    wrapper: {
      marginBottom: 16,
    },
    labelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6,
    },
    label: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
      textTransform: 'uppercase',
      letterSpacing: 0.3,
    },
    nowBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 2,
      backgroundColor: colors.primaryContainer,
      borderRadius: 9999,
    },
    nowText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.primary,
    },
    dualPickerRow: {
      flexDirection: 'row',
      gap: 10,
    },
    dualBox: {
      flex: 1,
    },
    inputBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 11,
      gap: 8,
    },
    inputBoxDisabled: {
      opacity: 0.5,
    },
    valueText: {
      flex: 1,
      fontSize: 13,
      color: colors.onSurface,
      fontWeight: '600',
    },
    placeholderText: {
      color: colors.onSurfaceVariant,
      fontWeight: '400',
    },
    iosModalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      justifyContent: 'flex-end',
    },
    iosPickerContainer: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingBottom: 30,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.15,
      shadowRadius: 10,
      elevation: 5,
    },
    iosPickerHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
    },
    iosPickerTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.onSurface,
    },
    iosDoneBtn: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      backgroundColor: colors.primary,
      borderRadius: 10,
    },
    iosDoneText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    iosPickerWrapper: {
      padding: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
