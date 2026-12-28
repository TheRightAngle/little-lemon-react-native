import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert, BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, View,
} from 'react-native';
import {
  normalizeProfile, notificationOptions, validateProfile, type Profile,
} from './profile-storage';
import { Button, Field, Header, Screen, StatusText, colors, formStyles } from './ui';

type Props = {
  profile: Profile;
  onBack: () => void;
  onSave: (profile: Profile) => Promise<void>;
  onLogout: () => Promise<void>;
};

type ContactField = 'firstName' | 'lastName' | 'email' | 'phone';

export default function ProfileScreen({ profile, onBack, onSave, onLogout }: Props) {
  const [draft, setDraft] = useState(profile);
  const [touched, setTouched] = useState<Partial<Record<ContactField, boolean>>>({});
  const [operation, setOperation] = useState<'saving' | 'loggingOut' | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();
  const pending = useRef(false);
  const busy = operation !== null;
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile);
  const errors = validateProfile(draft);
  const valid = !Object.values(errors).some(Boolean);

  const goBack = useCallback(() => {
    if (pending.current) return;
    if (!dirty) {
      onBack();
      return;
    }
    Alert.alert('Discard unsaved changes?', 'Your saved profile will stay as it is.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard and go back', style: 'destructive', onPress: onBack },
    ]);
  }, [dirty, onBack]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => subscription.remove();
  }, [goBack]);

  function edit(field: ContactField, value: string) {
    setDraft((previous) => ({ ...previous, [field]: value }));
    setMessage(undefined);
  }

  function discard() {
    if (pending.current) return;
    setDraft(profile);
    setTouched({});
    setMessage({ text: 'Changes discarded.' });
  }

  async function save() {
    if (!valid || !dirty || pending.current) return;
    pending.current = true;
    setOperation('saving');
    setMessage(undefined);
    const updated = normalizeProfile(draft);
    try {
      await onSave(updated);
      setDraft(updated);
      setTouched({});
      setMessage({ text: 'Profile saved.' });
    } catch {
      setMessage({ text: 'Couldn’t save your profile. Please try again.', error: true });
    } finally {
      pending.current = false;
      setOperation(null);
    }
  }

  async function logout() {
    if (pending.current) return;
    pending.current = true;
    setOperation('loggingOut');
    setMessage(undefined);
    try {
      await onLogout();
    } catch {
      pending.current = false;
      setOperation(null);
      setMessage({ text: 'Couldn’t clear your profile. Please try again.', error: true });
    }
  }

  function confirmLogout() {
    Alert.alert('Log out?', 'Your profile will be cleared from this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => void logout() },
    ]);
  }

  const fieldProps = (field: ContactField) => ({
    value: draft[field],
    onChangeText: (value: string) => edit(field, value),
    onBlur: () => setTouched((previous) => ({ ...previous, [field]: true })),
    editable: !busy,
    error: touched[field] && field !== 'lastName' ? errors[field] : undefined,
  });

  return (
    <Screen>
      <Header onBack={goBack} backDisabled={busy} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={formStyles.keyboard}>
        <ScrollView contentContainerStyle={formStyles.scroll} keyboardShouldPersistTaps="handled">
          <View style={formStyles.content}>
            <View style={styles.intro}>
              <Text accessibilityRole="header" style={formStyles.heading}>Profile</Text>
              <Text style={formStyles.intro}>Manage your contact details and notification preferences.</Text>
            </View>
            <View style={styles.sectionBanner}>
              <Text accessibilityRole="header" style={formStyles.sectionHeading}>Personal details</Text>
            </View>
            <Field {...fieldProps('firstName')} label="First name" autoComplete="given-name" autoCapitalize="words" />
            <Field {...fieldProps('lastName')} label="Last name (optional)" autoComplete="family-name" autoCapitalize="words" />
            <Field
              {...fieldProps('email')}
              label="Email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />
            <Field {...fieldProps('phone')} label="Phone (optional)" autoComplete="tel" keyboardType="phone-pad" />
            <View style={styles.preferences}>
              <Text accessibilityRole="header" style={formStyles.sectionHeading}>Notification preferences</Text>
              {notificationOptions.map(({ key, label }) => (
                <View key={key} style={styles.preferenceRow}>
                  <Text style={styles.switchLabel}>{label}</Text>
                  <Switch
                    accessibilityLabel={label}
                    value={draft.notifications[key]}
                    disabled={busy}
                    onValueChange={(value) => {
                      setDraft((previous) => ({
                        ...previous,
                        notifications: { ...previous.notifications, [key]: value },
                      }));
                      setMessage(undefined);
                    }}
                    trackColor={{ true: colors.green, false: colors.outline }}
                  />
                </View>
              ))}
            </View>
            <View style={styles.actions}>
              {message && <StatusText error={message.error}>{message.text}</StatusText>}
              <Button title="Save changes" onPress={() => void save()} disabled={busy || !dirty || !valid} busy={operation === 'saving'} />
              <Button title="Discard changes" onPress={discard} variant="secondary" disabled={busy || !dirty} />
            </View>
            <View style={styles.logout}>
              <Button title="Log out" onPress={confirmLogout} variant="secondary" disabled={busy} busy={operation === 'loggingOut'} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 5 },
  sectionBanner: { backgroundColor: colors.cream, borderRadius: 12, padding: 15 },
  preferences: { gap: 5, paddingVertical: 5 },
  preferenceRow: {
    minHeight: 48, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
  switchLabel: { flex: 1, color: colors.ink, fontSize: 16 },
  actions: { gap: 10 },
  logout: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: 16 },
});
