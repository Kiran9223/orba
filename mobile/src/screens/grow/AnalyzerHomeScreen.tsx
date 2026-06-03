import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  TickerSearchResult,
  WatchlistItem,
  getWatchlist,
  removeFromWatchlist,
  searchTickers,
} from '../../api/analyzer';
import Screen from '../../components/Screen';
import ToonCard from '../../components/ToonCard';
import { useTheme } from '../../theme';

export default function AnalyzerHomeScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TickerSearchResult[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const searchSeq = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadWatchlist = useCallback(async () => {
    try {
      setWatchlist(await getWatchlist());
    } catch {
      setWatchlist([]);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoadingList(true);
      loadWatchlist();
    }, [loadWatchlist]),
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const runSearch = useCallback(async (text: string) => {
    const q = text.trim();
    const seq = ++searchSeq.current;
    if (!q) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    try {
      const data = await searchTickers(q);
      if (seq !== searchSeq.current) {
        return;
      }
      setResults(data);
    } catch {
      if (seq !== searchSeq.current) {
        return;
      }
      setResults([]);
    } finally {
      if (seq === searchSeq.current) {
        setSearching(false);
      }
    }
  }, []);

  const onQueryChange = (text: string) => {
    setQuery(text);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    const trimmed = text.trim();
    if (!trimmed) {
      searchSeq.current += 1;
      setResults([]);
      setSearching(false);
      return;
    }
    debounceRef.current = setTimeout(() => {
      void runSearch(text);
    }, 280);
  };

  const openStock = (symbol: string) => {
    (navigation as { navigate: (n: string, p: object) => void }).navigate('StockDetail', {
      symbol,
    });
  };

  const handleRemoveWatch = async (item: WatchlistItem) => {
    try {
      await removeFromWatchlist(item.id);
      setWatchlist((prev) => prev.filter((w) => w.id !== item.id));
    } catch {
      // ignore
    }
  };

  return (
    <Screen>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.back, { color: theme.colors.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Stock analyzer</Text>
        <View style={styles.backSpacer} />
      </View>

      <TextInput
        value={query}
        onChangeText={onQueryChange}
        placeholder="Search ticker or company…"
        placeholderTextColor={theme.colors.muted}
        autoCapitalize="characters"
        style={[
          styles.search,
          {
            color: theme.colors.text,
            borderColor: theme.colors.borderSoft,
            backgroundColor: theme.colors.card,
          },
        ]}
      />

      {searching ? (
        <ActivityIndicator color={theme.colors.primary} style={styles.loader} />
      ) : null}

      {results.length > 0 ? (
        <ToonCard soft style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Results</Text>
          {results.map((r) => (
            <TouchableOpacity key={r.symbol} onPress={() => openStock(r.symbol)}>
              <View style={[styles.row, { borderBottomColor: theme.colors.borderSoft }]}>
                <Text style={[styles.symbol, { color: theme.colors.text }]}>{r.symbol}</Text>
                <Text style={[styles.name, { color: theme.colors.muted }]} numberOfLines={1}>
                  {r.name ?? '—'}
                </Text>
                <Text style={[styles.chevron, { color: theme.colors.muted }]}>›</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ToonCard>
      ) : null}

      <View style={styles.watchlistHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Watchlist</Text>
      </View>
      {loadingList ? (
        <ActivityIndicator color={theme.colors.primary} style={styles.watchlistLoader} />
      ) : watchlist.length === 0 ? (
        <Text style={[styles.empty, { color: theme.colors.muted }]}>
          Search a stock and tap ★ on its page to watch it.
        </Text>
      ) : (
        watchlist.map((item) => (
          <ToonCard soft key={item.id} style={styles.watchCard}>
            <TouchableOpacity onPress={() => openStock(item.symbol)} style={styles.row}>
              <Text style={[styles.symbol, { color: theme.colors.text }]}>{item.symbol}</Text>
              <Text style={[styles.name, { color: theme.colors.muted }]} numberOfLines={1}>
                {item.company_name ?? ''}
              </Text>
              <Text style={[styles.chevron, { color: theme.colors.muted }]}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => void handleRemoveWatch(item)}>
              <Text style={[styles.remove, { color: theme.colors.expense }]}>Remove</Text>
            </TouchableOpacity>
          </ToonCard>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    marginBottom: 12,
  },
  back: { fontSize: 16, fontWeight: '700', minWidth: 64 },
  title: { fontSize: 20, fontWeight: '900', flex: 1, textAlign: 'center' },
  backSpacer: { minWidth: 64 },
  search: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  loader: { marginBottom: 8 },
  section: { marginHorizontal: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  watchlistHeader: {
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  watchlistLoader: { marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  symbol: { fontSize: 16, fontWeight: '900', width: 56 },
  name: { flex: 1, fontSize: 13, fontWeight: '600' },
  chevron: { fontSize: 20, fontWeight: '700' },
  empty: { paddingHorizontal: 16, fontSize: 14, fontWeight: '600' },
  watchCard: { marginHorizontal: 16, marginBottom: 8 },
  remove: { fontSize: 12, fontWeight: '700', marginTop: 4, marginLeft: 4 },
});
