import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { newProfile, normalizeProfile, validateProfile, type Profile } from './profile-storage';
import { Button, Field, Header, Screen, StatusText, colors, formStyles } from './ui';

export default function Onboarding({ onComplete }: { onComplete: (profile: Profile) => Promise<void> }) {
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState({ firstName: false, email: false });
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const savingRef = useRef(false);
  const profile = normalizeProfile(newProfile(firstName, email));
  const errors = validateProfile(profile);
  const valid = !errors.firstName && !errors.email;

  async function submit() {
    if (!valid || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setFailed(false);
    try {
      await onComplete(profile);
    } catch {
      setFailed(true);
      setSaving(false);
      savingRef.current = false;
    }
  }

  return (
    <Screen>
      <Header />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={formStyles.keyboard}>
        <ScrollView contentContainerStyle={[formStyles.scroll, styles.scroll]} keyboardShouldPersistTaps="handled">
          <View style={[formStyles.content, styles.content]}>
            <View style={styles.welcome}>
              <Text accessibilityRole="header" style={formStyles.heading}>Welcome to Little Lemon</Text>
              <Text style={formStyles.intro}>Tell us a little about yourself to get started.</Text>
            </View>
            <Field
              label="First name"
              placeholder="Enter your first name"
              value={firstName}
              onChangeText={setFirstName}
              onBlur={() => setTouched((previous) => ({ ...previous, firstName: true }))}
              autoComplete="given-name"
              autoCapitalize="words"
              editable={!saving}
              error={touched.firstName ? errors.firstName : undefined}
            />
            <Field
              label="Email"
              placeholder="name@example.com"
              value={email}
              onChangeText={setEmail}
              onBlur={() => setTouched((previous) => ({ ...previous, email: true }))}
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              editable={!saving}
              error={touched.email ? errors.email : undefined}
            />
            <View style={styles.actions}>
              {failed && <StatusText error>Couldn’t save your details. Please try again.</StatusText>}
              <Button title="Next" onPress={() => void submit()} disabled={!valid} busy={saving} />
              {!valid && <Text style={styles.hint}>A first name and valid email are required.</Text>}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingBottom: 18 },
  content: { flexGrow: 1 },
  welcome: { backgroundColor: colors.pale, padding: 20, borderRadius: 15, gap: 8, marginBottom: 7 },
  actions: { marginTop: 'auto', paddingTop: 16, gap: 8 },
  hint: { color: colors.muted, fontSize: 13, textAlign: 'center' },
});
