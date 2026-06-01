import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  SectionList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  CategoryResponse,
  ExpenseResponse,
  deleteExpense,
  getCategories,
  getExpenses,
} from '../../api/tracker';
import AmountText from '../../components/AmountText';
import CategoryChip from '../../components/CategoryChip';
import CategoryIcon from '../../components/CategoryIcon';
import MonthSelector from '../../components/MonthSelector';
import Screen from '../../components/Screen';
import { categoryColor } from '../../constants/categoryColors';
import { useTheme } from '../../theme';

const now = new Date();

function groupByDate(expenses: ExpenseResponse[]) {
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const groups: Record<string, ExpenseResponse[]> = {};

  for (const e of expenses) {
    const d = new Date(e.date).toDateString();
    const label = d === today ? 'Today' : d === yesterday ? 'Yesterday' : d;
    if (!groups[label]) groups[label] = [];
    groups[label].push(e);
  }

  return Object.entries(groups).map(([title, data]) => ({ title, data }));
}

function SwipeableRow({
  item,
  categories,
  onDelete,
}: {
  item: ExpenseResponse;
  categories: CategoryResponse[];
  onDelete: (id: string) => void;
}) {
  const theme = useTheme();
  const translateX = useSharedValue(0);
  const cat = categories.find((c) => c.id === item.category_id);

  const pan = Gesture.Pan()
    .activeOffsetX(-10)
    .onUpdate((e) => {
      translateX.value = Math.min(0, e.translationX);
    })
    .onEnd((e) => {
      if (e.translationX < -80) {
        runOnJS(onDelete)(item.id);
      }
      translateX.value = withSpring(0);
    });

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={styles.swipeContainer}>
      <View style={[styles.deleteArea, { backgroundColor: theme.colors.expense }]}>
        <Text style={styles.trashIcon}>🗑️</Text>
      </View>
      <GestureDetector gesture={pan}>
        <Reanimated.View
          style={[
            styles.expenseRow,
            { backgroundColor: theme.colors.card },
            animStyle,
          ]}
        >
          {cat ? (
            <CategoryIcon
              icon={cat.icon}
              color={categoryColor(cat.name, cat.color)}
              size={40}
            />
          ) : (
            <View style={[styles.iconPlaceholder, { backgroundColor: theme.colors.borderSoft }]} />
          )}
          <View style={styles.expenseInfo}>
            <Text style={[styles.expenseName, { color: theme.colors.text }]} numberOfLines={1}>
              {item.description}
            </Text>
            <Text style={[styles.expenseCat, { color: theme.colors.muted }]}>
              {cat?.name ?? 'Uncategorized'}
              {item.ai_categorized ? ' ✦' : ''}
            </Text>
          </View>
          <AmountText amount={item.amount} type="expense" fontSize={15} />
        </Reanimated.View>
      </GestureDetector>
    </View>
  );
}

export default function ExpenseListScreen({ navigation }: any) {
  const theme = useTheme();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const [exps, cats] = await Promise.all([
        getExpenses(month, year, activeCat ?? undefined),
        getCategories(),
      ]);
      setExpenses(exps);
      setCategories(cats);
    } catch {
      // keep stale data
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month, year, activeCat]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const handleDelete = (id: string) => {
    Alert.alert('Delete expense?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteExpense(id);
            setExpenses((prev) => prev.filter((e) => e.id !== id));
          } catch {
            Alert.alert('Error', 'Could not delete expense.');
          }
        },
      },
    ]);
  };

  const sections = groupByDate(expenses);

  const listHeader = (
    <View style={styles.listHeader}>
      <MonthSelector
        month={month}
        year={year}
        onChange={(m, y) => {
          setMonth(m);
          setYear(y);
        }}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pillsRow}
      >
        <TouchableOpacity
          onPress={() => setActiveCat(null)}
          style={[
            styles.allChip,
            activeCat === null
              ? {
                  backgroundColor: theme.colors.primary,
                  borderColor: theme.colors.outline,
                }
              : {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.borderSoft,
                },
          ]}
        >
          <Text
            style={[
              styles.allChipText,
              {
                color:
                  activeCat === null ? theme.colors.onPrimary : theme.colors.text,
              },
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        {categories.map((cat) => (
          <CategoryChip
            key={cat.id}
            label={cat.name}
            icon={cat.icon}
            color={categoryColor(cat.name, cat.color)}
            selected={activeCat === cat.id}
            compact
            onPress={() => setActiveCat(activeCat === cat.id ? null : cat.id)}
          />
        ))}
      </ScrollView>
    </View>
  );

  const listEmpty = loading ? (
    <View style={styles.emptyInline}>
      <ActivityIndicator color={theme.colors.primary} />
    </View>
  ) : (
    <View style={styles.emptyInline}>
      <Text style={styles.emptyEmoji}>📭</Text>
      <Text style={[styles.emptyText, { color: theme.colors.muted }]}>
        No expenses this month
      </Text>
    </View>
  );

  return (
    <Screen>
      <SectionList
        style={styles.flex}
        sections={sections}
        keyExtractor={(item) => item.id}
        onRefresh={() => {
          setRefreshing(true);
          loadData(true);
        }}
        refreshing={refreshing}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <Text
            style={[
              styles.sectionHeader,
              { color: theme.colors.muted, backgroundColor: theme.colors.bg },
            ]}
          >
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => (
          <SwipeableRow
            item={item}
            categories={categories}
            onDelete={handleDelete}
          />
        )}
        contentContainerStyle={
          sections.length === 0 ? styles.listContentEmpty : styles.listContent
        }
      />

      {/* FAB */}
      <TouchableOpacity
        style={[
          styles.fab,
          { backgroundColor: theme.colors.primary, borderColor: theme.colors.outline },
          theme.shadow(theme.colors.outline),
        ]}
        onPress={() => navigation.navigate('AddExpenseModal')}
        activeOpacity={0.85}
      >
        <Text style={[styles.fabText, { color: theme.mode === 'dark' ? '#0E0F1A' : '#fff' }]}>+</Text>
      </TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  listHeader: { gap: 0 },
  pillsRow: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 10,
    gap: 8,
    alignItems: 'center',
  },
  emptyInline: {
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 48,
  },
  listContent: { paddingHorizontal: 16, paddingBottom: 100, flexGrow: 1 },
  listContentEmpty: { paddingHorizontal: 16, paddingBottom: 100, flexGrow: 0 },
  allChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 2,
  },
  allChipText: { fontSize: 13, fontWeight: '800' },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  swipeContainer: { position: 'relative', marginBottom: 8, borderRadius: 14, overflow: 'hidden' },
  deleteArea: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  trashIcon: { fontSize: 22 },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    gap: 12,
  },
  iconPlaceholder: { width: 40, height: 40, borderRadius: 11 },
  expenseInfo: { flex: 1 },
  expenseName: { fontSize: 14, fontWeight: '700' },
  expenseCat: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  emptyEmoji: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 15, fontWeight: '600' },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabText: { fontSize: 28, fontWeight: '900', lineHeight: 32 },
});
