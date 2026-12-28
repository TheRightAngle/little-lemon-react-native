import AsyncStorage from '@react-native-async-storage/async-storage';

const PROFILE_KEY = '@little-lemon/profile-v1';

export const notificationOptions = [
  { key: 'orderUpdates', label: 'Order updates' },
  { key: 'specialOffers', label: 'Special offers' },
  { key: 'newsletter', label: 'Little Lemon newsletter' },
] as const;

export type NotificationKey = (typeof notificationOptions)[number]['key'];

export type Profile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notifications: Record<NotificationKey, boolean>;
};

export function newProfile(firstName: string, email: string): Profile {
  return {
    firstName,
    lastName: '',
    email,
    phone: '',
    notifications: { orderUpdates: false, specialOffers: false, newsletter: false },
  };
}

export function normalizeProfile(profile: Profile): Profile {
  return {
    ...profile,
    firstName: profile.firstName.trim(),
    lastName: profile.lastName.trim(),
    email: profile.email.trim(),
    phone: profile.phone.trim(),
  };
}

export function validateProfile(profile: Profile) {
  const { firstName, email, phone } = normalizeProfile(profile);
  const digitCount = phone.replace(/\D/g, '').length;
  return {
    firstName: firstName ? '' : 'Enter your first name.',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Enter a valid email address.',
    phone: !phone || (/^\+?[\d().\s-]+$/.test(phone) && digitCount >= 7 && digitCount <= 15)
      ? ''
      : 'Enter a phone number with 7 to 15 digits.',
  };
}

export async function readProfile(): Promise<Profile | null> {
  const raw = await AsyncStorage.getItem(PROFILE_KEY);
  if (raw === null) return null;

  const stored: unknown = JSON.parse(raw);
  if (!stored || typeof stored !== 'object') throw new Error('Invalid saved profile');
  const { firstName, lastName, email, phone, notifications } = stored as Record<string, unknown>;
  if (
    typeof firstName !== 'string' ||
    typeof lastName !== 'string' ||
    typeof email !== 'string' ||
    typeof phone !== 'string' ||
    !notifications ||
    typeof notifications !== 'object'
  ) {
    throw new Error('Invalid saved profile');
  }
  const { orderUpdates, specialOffers, newsletter } = notifications as Record<string, unknown>;
  if (
    typeof orderUpdates !== 'boolean' ||
    typeof specialOffers !== 'boolean' ||
    typeof newsletter !== 'boolean'
  ) {
    throw new Error('Invalid saved notification preferences');
  }
  const profile = { firstName, lastName, email, phone, notifications: { orderUpdates, specialOffers, newsletter } };
  if (Object.values(validateProfile(profile)).some(Boolean)) throw new Error('Invalid saved profile');
  return profile;
}

export async function writeProfile(profile: Profile) {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export async function clearProfile() {
  await AsyncStorage.removeItem(PROFILE_KEY);
}
