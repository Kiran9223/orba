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
  PaymentMethodResponse,
  deleteExpense,
  getCategories,
  getExpenses,
  getPaymentMethods,
} from '../../api/tracker';
import AmountText from '../../components/AmountText';
import CategoryChip from '../../components/CategoryChip';
import CategoryIcon from '../../components/CategoryIcon';
import MonthSelector from '../../components/MonthSelector';
import Screen from '../../components/Screen';
import { categoryColor } from '../../constants/categoryColors';
import { useTheme } from '../../theme';

const now = new Date();

/** Filter token for expenses without a tagged card. */
const NO_CARD_FILTER = 'none' as const;
type CardFilter = string | typeof NO_CARD_FILTER | null;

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
  onPress,
}: {
  item: ExpenseResponse;
  categories: CategoryResponse[];
  onDelete: (id: string) => void;
  onPress: (item: ExpenseResponse) => void;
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
          <TouchableOpacity
            style={styles.expenseTap}
            activeOpacity={0.7}
            onPress={() => onPress(item)}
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
                {item.payment_method_name
                  ? ` · ${item.payment_method_name}${item.payment_method_last_four ? ` ${item.payment_method_last_four}` : ''}`
                  : ''}
              </Text>
            </View>
            <AmountText amount={item.amount} type="expense" fontSize={15} />
          </TouchableOpacity>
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
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodResponse[]>([]);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [activeCard, setActiveCard] = useState<CardFilter>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const [exps, cats, cards] = await Promise.all([
        getExpenses(month, year, {
          ...(activeCat ? { categoryId: activeCat } : {}),
          ...(activeCard === NO_CARD_FILTER
            ? { withoutCard: true }
            : activeCard
              ? { paymentMethodId: activeCard }
              : {}),
        }),
        getCategories(),
        getPaymentMethods(),
      ]);
      setExpenses(exps);
      setCategories(cats);
      setPaymentMethods(cards);
    } catch {
      // keep stale data
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month, year, activeCat, activeCard]);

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
      <Text style={[styles.screenTitle, { color: theme.colors.text }]}>Spend</Text>
      <Text style={[styles.screenSub, { color: theme.colors.muted }]}>
        Expenses & income this month
      </Text>
      <MonthSelector
        month={month}
        year={year}
        onChange={(m, y) => {
          setMonth(m);
          setYear(y);
        }}
      />
      <View
        style={[
          styles.filterPanel,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderSoft },
        ]}
      >
        {(activeCat || activeCard) ? (
          <TouchableOpacity
            onPress={() => {
              setActiveCat(null);
              setActiveCard(null);
            }}
            style={styles.clearFilters}
            hitSlop={8}
          >
            <Text style={[styles.clearFiltersText, { color: theme.colors.primary }]}>
              Clear filters
            </Text>
          </TouchableOpacity>
        ) : null}

        <Text style={[styles.filterLabel, { color: theme.colors.muted }]}>Category</Text>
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
              All categories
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

        <Text style={[styles.filterLabel, styles.filterLabelSpaced, { color: theme.colors.muted }]}>
          Card
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRowCard}
        >
        <TouchableOpacity
          onPress={() => setActiveCard(null)}
          style={[
            styles.allChip,
            activeCard === null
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
              { color: activeCard === null ? theme.colors.onPrimary : theme.colors.text },
            ]}
          >
            All cards
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() =>
            setActiveCard(activeCard === NO_CARD_FILTER ? null : NO_CARD_FILTER)
          }
          style={[
            styles.allChip,
            activeCard === NO_CARD_FILTER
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
                  activeCard === NO_CARD_FILTER ? theme.colors.onPrimary : theme.colors.text,
              },
            ]}
          >
            No card
          </Text>
        </TouchableOpacity>
        {paymentMethods.map((card) => {
          const label = card.last_four ? `${card.name} · ${card.last_four}` : card.name;
          return (
            <CategoryChip
              key={card.id}
              label={label}
              icon="credit-card"
              color={card.color}
              selected={activeCard === card.id}
              compact
              onPress={() => setActiveCard(activeCard === card.id ? null : card.id)}
            />
          );
        })}
        </ScrollView>
      </View>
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
        {activeCat || activeCard ? 'No expenses match these filters' : 'No expenses this month'}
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
            onPress={(exp) => navigation.navigate('EditExpenseModal', { expense: exp })}
          />
        )}
        contentContainerStyle={
          sections.length === 0 ? styles.listContentEmpty : styles.listContent
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  listHeader: { gap: 0, paddingBottom: 4 },
  screenTitle: {
    fontSize: 26,
    fontWeight: '900',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  screenSub: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  filterPanel: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 4,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingTop: 10,
    paddingBottom: 4,
  },
  clearFilters: {
    alignSelf: 'flex-end',
    paddingHorizontal: 12,
    paddingBottom: 4,
  },
  clearFiltersText: { fontSize: 12, fontWeight: '800' },
  filterLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 12,
  },
  filterLabelSpaced: { marginTop: 6 },
  pillsRow: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 4,
    gap: 8,
    alignItems: 'center',
  },
  pillsRowCard: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 8,
    alignItems: 'center',
  },
  emptyInline: {
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 48,
  },
  listContent: { paddingHorizontal: 16, paddingBottom: 24, flexGrow: 1 },
  listContentEmpty: { paddingHorizontal: 16, paddingBottom: 24, flexGrow: 0 },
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
    borderRadius: 14,
    overflow: 'hidden',
  },
  expenseTap: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  iconPlaceholder: { width: 40, height: 40, borderRadius: 11 },
  expenseInfo: { flex: 1 },
  expenseName: { fontSize: 14, fontWeight: '700' },
  expenseCat: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  emptyEmoji: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 15, fontWeight: '600' },
});
