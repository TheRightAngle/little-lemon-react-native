import type { ReactNode } from 'react';
import {
  ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const colors = {
  paper: '#FBF9F3',
  white: '#FFFFFF',
  ink: '#202C26',
  green: '#344D40',
  muted: '#526058',
  line: '#DCDDD3',
  outline: '#878F82',
  yellow: '#F4CE14',
  pale: '#F3EBD1',
  cream: '#F4F1E7',
  error: '#922C20',
};

export const serif = Platform.select({ ios: 'Georgia', android: 'serif' });

export function LemonMark({ small = false }: { small?: boolean }) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.mark, small && styles.smallMark]}
    >
      <View style={styles.lemon} />
      <View style={styles.leaf} />
    </View>
  );
}

type HeaderProps = {
  onBack?: () => void;
  onProfile?: () => void;
  initials?: string;
  backDisabled?: boolean;
};

export function Header({ onBack, onProfile, initials, backDisabled }: HeaderProps) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to menu"
          accessibilityState={{ disabled: backDisabled }}
          disabled={backDisabled}
          onPress={onBack}
          style={({ pressed }) => [styles.headerControl, pressed && styles.pressed]}
        >
          <Text style={styles.backArrow}>‹</Text>
        </Pressable>
      ) : !onProfile && <View style={styles.headerSpacer} />}
      <View style={[styles.wordmark, onProfile && styles.homeWordmark]}>
        <LemonMark small />
        <Text style={styles.brand}>Little Lemon</Text>
      </View>
      {onProfile ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          onPress={onProfile}
          style={({ pressed }) => [styles.headerControl, styles.avatar, pressed && styles.pressed]}
        >
          <Text numberOfLines={1} style={styles.initials}>{initials}</Text>
        </Pressable>
      ) : <View style={styles.headerSpacer} />}
    </View>
  );
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  variant?: 'primary' | 'secondary';
};

export function Button({ title, onPress, disabled, busy, variant = 'primary' }: ButtonProps) {
  const inactive = !!(disabled || busy);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: !!busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'secondary' && styles.secondaryButton,
        inactive && styles.disabledButton,
        pressed && styles.pressed,
      ]}
    >
      {busy && <ActivityIndicator color={colors.ink} />}
      <Text style={[styles.buttonText, inactive && !busy && styles.disabledText]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, error, style, ...props }: TextInputProps & {
  label: string;
  error?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        accessibilityHint={error || props.accessibilityHint}
        placeholderTextColor={colors.muted}
        selectionColor={colors.green}
        style={[styles.input, !!error && styles.invalidInput, style]}
      />
      {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
    </View>
  );
}

export function StatusText({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <Text accessibilityLiveRegion="polite" style={error ? styles.error : styles.statusText}>
      {children}
    </Text>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  return <SafeAreaView style={styles.screen}>{children}</SafeAreaView>;
}

export const formStyles = StyleSheet.create({
  keyboard: { flex: 1 },
  scroll: { paddingHorizontal: 24, paddingVertical: 30, alignItems: 'center' },
  content: { width: '100%', maxWidth: 520, gap: 19 },
  heading: { fontFamily: serif, fontSize: 39, color: colors.ink },
  intro: { color: colors.muted, fontSize: 16, lineHeight: 23 },
  sectionHeading: { color: colors.ink, fontSize: 19, fontWeight: '700' },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  header: {
    minHeight: 68, paddingHorizontal: 18, paddingVertical: 10, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
  headerSpacer: { width: 48 },
  headerControl: {
    minWidth: 48, minHeight: 48, padding: 5, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
  },
  backArrow: { color: colors.ink, fontSize: 37, lineHeight: 42 },
  avatar: { backgroundColor: colors.green, width: 48 },
  initials: { color: colors.white, fontWeight: '700', fontSize: 15 },
  wordmark: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  homeWordmark: { flex: 1 },
  brand: { flexShrink: 1, color: colors.ink, fontSize: 24, fontFamily: serif, fontWeight: '700' },
  mark: { width: 48, height: 43, alignItems: 'center', justifyContent: 'center' },
  smallMark: { transform: [{ scale: 0.72 }], marginHorizontal: -6 },
  lemon: {
    width: 31, height: 23, borderRadius: 12, borderTopRightRadius: 6,
    borderBottomLeftRadius: 6, backgroundColor: colors.yellow, transform: [{ rotate: '-32deg' }],
  },
  leaf: {
    position: 'absolute', top: 5, right: 6, width: 13, height: 8, borderTopLeftRadius: 8,
    borderBottomRightRadius: 8, backgroundColor: '#66834A', transform: [{ rotate: '-28deg' }],
  },
  button: {
    minHeight: 49, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8,
    backgroundColor: colors.yellow, borderWidth: 1, borderColor: colors.yellow,
  },
  secondaryButton: { backgroundColor: colors.paper, borderColor: colors.outline },
  disabledButton: { backgroundColor: colors.cream, borderColor: colors.line },
  buttonText: { flexShrink: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: colors.ink },
  disabledText: { color: colors.muted },
  pressed: { opacity: 0.72 },
  field: { gap: 6 },
  fieldLabel: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  input: {
    minHeight: 49, borderWidth: 1, borderColor: colors.outline, borderRadius: 11,
    paddingVertical: 11, paddingHorizontal: 14, backgroundColor: colors.white,
    fontSize: 16, color: colors.ink,
  },
  invalidInput: { borderColor: colors.error },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
  statusText: { color: colors.muted, fontSize: 15, lineHeight: 21 },
});
