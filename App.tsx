import { useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Home from './Home';
import Onboarding from './Onboarding';
import ProfileScreen from './ProfileScreen';
import { clearProfile, readProfile, writeProfile, type Profile } from './profile-storage';
import { Button, Header, Screen, StatusText, colors } from './ui';

function AppContent() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState<'home' | 'profile'>('home');

  useEffect(() => {
    let current = true;
    void readProfile().then(
      (saved) => {
        if (!current) return;
        setProfile(saved);
        setStatus('ready');
      },
      () => { if (current) setStatus('error'); },
    );
    return () => { current = false; };
  }, [attempt]);

  async function save(profileToSave: Profile) {
    await writeProfile(profileToSave);
    setProfile(profileToSave);
  }

  async function logout() {
    await clearProfile();
    setPage('home');
    setProfile(null);
  }

  if (status !== 'ready') {
    return (
      <Screen>
        <Header />
        <View style={styles.status}>
          {status === 'loading' ? (
            <>
              <ActivityIndicator color={colors.green} />
              <StatusText>Loading your profile…</StatusText>
            </>
          ) : (
            <>
              <StatusText error>Couldn’t open your saved profile.</StatusText>
              <Button title="Try again" onPress={() => {
                setStatus('loading');
                setAttempt((previous) => previous + 1);
              }} />
            </>
          )}
        </View>
      </Screen>
    );
  }

  if (!profile) return <Onboarding onComplete={save} />;
  if (page === 'profile') {
    return <ProfileScreen profile={profile} onBack={() => setPage('home')} onSave={save} onLogout={logout} />;
  }
  return <Home profile={profile} onProfile={() => setPage('profile')} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <AppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  status: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 24 },
});
