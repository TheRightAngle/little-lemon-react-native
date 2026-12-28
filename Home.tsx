import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import {
  ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { queryMenu, readCategories, refreshMenu, type MenuItem } from './menu-storage';
import type { Profile } from './profile-storage';
import { Button, Header, LemonMark, Screen, StatusText, colors, serif } from './ui';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function categoryLabel(category: string) {
  return category.replace(/^./, (first) => first.toUpperCase());
}

function MenuRow({ item }: { item: MenuItem }) {
  const [failedUrl, setFailedUrl] = useState('');
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.itemTitle}>{item.title}</Text>
        <Text style={styles.itemDescription}>{item.description}</Text>
        <Text style={styles.price}>{currency.format(item.price)}</Text>
      </View>
      <View style={styles.thumbnail} importantForAccessibility="no-hide-descendants">
        {item.image && item.image !== failedUrl ? (
          <Image
            accessible={false}
            source={{ uri: item.image }}
            style={styles.thumbnailImage}
            contentFit="cover"
            cachePolicy="disk"
            recyclingKey={item.image}
            onError={() => setFailedUrl(item.image)}
          />
        ) : <LemonMark small />}
      </View>
    </View>
  );
}

type QueryResult = {
  search: string;
  category: string | null;
  revision: number;
  items: MenuItem[] | null;
};

export default function Home({ profile, onProfile }: { profile: Profile; onProfile: () => void }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [refreshing, setRefreshing] = useState(true);
  const [fetchFailed, setFetchFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<QueryResult>();
  const category = selected && categories.includes(selected) ? selected : null;
  const term = search.trim();

  useEffect(() => {
    let current = true;

    async function loadMenu() {
      const cachedCategories = await readCategories().catch(() => null);
      if (!current) return;
      if (cachedCategories) {
        setCategories(cachedCategories);
        setRevision((previous) => previous + 1);
      }
      try {
        await refreshMenu();
        if (!current) return;
        const updatedCategories = await readCategories();
        if (!current) return;
        setCategories(updatedCategories);
        setSelected((value) => value && updatedCategories.includes(value) ? value : null);
        setRevision((previous) => previous + 1);
      } catch {
        if (current) setFetchFailed(true);
      } finally {
        if (current) setRefreshing(false);
      }
    }

    void loadMenu();
    return () => { current = false; };
  }, [attempt]);

  useEffect(() => {
    let current = true;
    const complete = (items: MenuItem[] | null) => {
      if (current) setResult({ search: term, category, revision, items });
    };
    void queryMenu(term, category).then(complete, () => complete(null));
    return () => { current = false; };
  }, [term, category, revision]);

  const currentResult = result && result.search === term &&
    result.category === category && result.revision === revision ? result : undefined;
  const items = currentResult?.items ?? [];
  const hasCache = categories.length > 0;
  const filtered = term.length > 0 || category !== null;
  const initials = [profile.firstName, profile.lastName]
    .map((name) => Array.from(name)[0] ?? '')
    .join('').toUpperCase();

  function retry() {
    setRefreshing(true);
    setFetchFailed(false);
    setAttempt((previous) => previous + 1);
  }

  function clearFilters() {
    setSearch('');
    setSelected(null);
  }

  const listHeader = (
    <View style={styles.listHeader}>
      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Text accessibilityRole="header" style={styles.heroTitle}>Little Lemon</Text>
          <Text style={styles.city}>Chicago</Text>
          <Text style={styles.heroDescription}>
            Family-owned Mediterranean restaurant serving bright, seasonal dishes.
          </Text>
        </View>
        <View style={styles.heroArt} importantForAccessibility="no-hide-descendants">
          <View style={styles.plate}><LemonMark /></View>
        </View>
      </View>
      <View style={styles.searchBox}>
        <View style={styles.searchIcon} importantForAccessibility="no-hide-descendants">
          <View style={styles.searchCircle} />
          <View style={styles.searchHandle} />
        </View>
        <TextInput
          accessibilityLabel="Search the menu"
          placeholder="Search the menu"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />
        {!!search && (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearch('')} style={styles.clearSearch}>
            <Text style={styles.clearIcon}>×</Text>
          </Pressable>
        )}
      </View>
      {hasCache && (
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {[null, ...categories].map((value) => {
            const active = category === value;
            const label = value === null ? 'All' : categoryLabel(value);
            return (
              <Pressable
                key={value === null ? 'all-categories' : 'category-' + value}
                accessibilityRole="button"
                accessibilityLabel={value === null ? 'All categories' : label}
                accessibilityState={{ selected: active }}
                onPress={() => setSelected(value)}
                style={({ pressed }) => [styles.chip, active && styles.activeChip, pressed && styles.pressed]}
              >
                <Text style={[styles.chipText, active && styles.activeChipText]}>{label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      <Text accessibilityRole="header" style={styles.menuHeading}>Menu</Text>
      {fetchFailed && hasCache && currentResult?.items !== null && (
        <View style={styles.status}>
          <StatusText>Couldn’t refresh the menu. Showing the saved menu.</StatusText>
          <Button title="Try again" onPress={retry} variant="secondary" />
        </View>
      )}
      {refreshing && hasCache && <StatusText>Refreshing menu…</StatusText>}
    </View>
  );

  let emptyContent;
  if ((!hasCache && refreshing) || !currentResult) {
    emptyContent = <><ActivityIndicator color={colors.green} /><StatusText>Loading menu…</StatusText></>;
  } else if (currentResult.items === null || (fetchFailed && !hasCache)) {
    emptyContent = (
      <>
        <StatusText error>
          {currentResult.items === null
            ? 'Couldn’t read the saved menu.'
            : 'Couldn’t download the menu. Check your connection and try again.'}
        </StatusText>
        <Button title="Try again" onPress={retry} disabled={refreshing} variant="secondary" />
      </>
    );
  } else if (!hasCache) {
    emptyContent = <StatusText>The menu is currently empty.</StatusText>;
  } else {
    emptyContent = (
      <>
        <StatusText>{filtered ? 'No dishes match your filters.' : 'The menu is currently empty.'}</StatusText>
        {filtered && <Button title="Clear filters" onPress={clearFilters} variant="secondary" />}
      </>
    );
  }

  return (
    <Screen>
      <Header onProfile={onProfile} initials={initials} />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <MenuRow key={attempt} item={item} />}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={<View style={styles.status}>{emptyContent}</View>}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 24 },
  listHeader: { gap: 13 },
  hero: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    backgroundColor: colors.green, borderRadius: 16, padding: 17,
  },
  heroText: { flex: 1, gap: 3 },
  heroTitle: { fontFamily: serif, color: colors.yellow, fontSize: 32, fontWeight: '700' },
  city: { color: colors.white, fontSize: 18, fontWeight: '600' },
  heroDescription: { color: colors.white, fontSize: 14, lineHeight: 19 },
  heroArt: {
    width: '28%', maxWidth: 115, aspectRatio: 0.9, borderRadius: 12,
    backgroundColor: '#587263', alignItems: 'center', justifyContent: 'center',
  },
  plate: {
    width: '80%', aspectRatio: 1, borderRadius: 60, borderWidth: 2, borderColor: colors.pale,
    backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center',
  },
  searchBox: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white,
    borderColor: colors.outline, borderWidth: 1, borderRadius: 10, paddingLeft: 13, gap: 8,
  },
  searchIcon: { width: 18, height: 19 },
  searchCircle: { width: 12, height: 12, borderWidth: 1.5, borderColor: colors.muted, borderRadius: 6, top: 2 },
  searchHandle: {
    position: 'absolute', width: 7, height: 1.5, backgroundColor: colors.muted,
    top: 13, left: 9, transform: [{ rotate: '45deg' }],
  },
  searchInput: { flex: 1, minHeight: 48, paddingVertical: 8, paddingRight: 8, fontSize: 16, color: colors.ink },
  clearSearch: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  clearIcon: { color: colors.ink, fontSize: 22 },
  chips: { gap: 8 },
  chip: {
    minHeight: 44, justifyContent: 'center', borderRadius: 24, borderWidth: 1,
    borderColor: colors.outline, backgroundColor: colors.cream, paddingVertical: 8, paddingHorizontal: 14,
  },
  activeChip: { backgroundColor: colors.green, borderColor: colors.green },
  pressed: { opacity: 0.72 },
  chipText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  activeChipText: { color: colors.white },
  menuHeading: { color: colors.ink, fontSize: 25, fontWeight: '700', marginBottom: 3 },
  row: {
    borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14,
  },
  rowText: { flex: 1, gap: 4 },
  itemTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  itemDescription: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  price: { color: colors.green, fontSize: 15, fontWeight: '700' },
  thumbnail: {
    width: 74, height: 74, borderRadius: 10, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.pale,
  },
  thumbnailImage: { width: '100%', height: '100%' },
  status: { gap: 10, paddingVertical: 11 },
});
