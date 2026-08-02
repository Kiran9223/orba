import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AddExpenseModal from '../screens/tracker/AddExpenseModal';
import BudgetScreen from '../screens/tracker/BudgetScreen';
import DashboardScreen from '../screens/tracker/DashboardScreen';
import ExpenseListScreen from '../screens/tracker/ExpenseListScreen';
import SummaryScreen from '../screens/tracker/SummaryScreen';
import WealthScreen from '../screens/wealth/WealthScreen';
import HoldingDetailScreen from '../screens/wealth/HoldingDetailScreen';
import AddHoldingModal from '../screens/portfolio/AddHoldingModal';
import TradeHoldingModal from '../screens/portfolio/TradeHoldingModal';
import SettingsScreen from '../screens/you/SettingsScreen';
import AnalyzerHomeScreen from '../screens/grow/AnalyzerHomeScreen';
import DailyPicksScreen from '../screens/grow/DailyPicksScreen';
import FinancialChatScreen from '../screens/grow/FinancialChatScreen';
import CoupleModeScreen from '../screens/couple/CoupleModeScreen';
import PaymentMethodsScreen from '../screens/tracker/PaymentMethodsScreen';
import CategoriesScreen from '../screens/tracker/CategoriesScreen';
import EditExpenseModal from '../screens/tracker/EditExpenseModal';
import StockDetailScreen from '../screens/grow/StockDetailScreen';
import { ExpenseResponse } from '../api/tracker';
import { useTheme } from '../theme';

export type TrackerTabParamList = {
  Pulse: undefined;
  Spend: undefined;
  AddExpense: undefined;
  Wealth: undefined;
  Us: undefined;
};

export type TrackerStackParamList = {
  Tabs: undefined;
  Settings: undefined;
  AddExpenseModal: undefined;
  AddHoldingModal: undefined;
  TradeHolding: {
    holdingId: string;
    symbol: string;
    side: 'buy' | 'sell';
    maxQuantity?: number;
  };
  HoldingDetail: { holdingId: string; symbol: string; closed?: boolean };
  Summary: undefined;
  Plan: undefined;
  AnalyzerHome: undefined;
  DailyPicks: undefined;
  FinancialChat: undefined;
  PaymentMethods: undefined;
  Categories: undefined;
  EditExpenseModal: { expense: ExpenseResponse };
  StockDetail: { symbol: string };
};

const Tab = createBottomTabNavigator<TrackerTabParamList>();
const Stack = createStackNavigator<TrackerStackParamList>();

function UsTabScreen() {
  return <CoupleModeScreen isTabRoot />;
}

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

function tabIcon(outline: IoniconName, filled: IoniconName) {
  return ({ color, focused }: { color: string; focused: boolean }) => (
    <Ionicons name={focused ? filled : outline} size={22} color={color} />
  );
}

function CenterAddTabButton({
  onPress,
}: {
  onPress: () => void;
}) {
  const theme = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={styles.centerTabSlot}
      accessibilityRole="button"
      accessibilityLabel="Log transaction"
    >
      <View
        style={[
          styles.centerFab,
          {
            backgroundColor: theme.colors.primary,
            borderColor: theme.colors.outline,
          },
          theme.shadow(theme.colors.outline),
        ]}
      >
        <Text
          style={[
            styles.centerFabText,
            { color: theme.mode === 'dark' ? '#0E0F1A' : '#FFFFFF' },
          ]}
        >
          +
        </Text>
      </View>
    </TouchableOpacity>
  );
}

function TabNavigator() {
  const theme = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.borderSoft,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.muted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
      }}
    >
      <Tab.Screen
        name="Pulse"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Pulse',
          tabBarIcon: tabIcon('pulse-outline', 'pulse'),
        }}
      />
      <Tab.Screen
        name="Spend"
        component={ExpenseListScreen}
        options={{
          tabBarLabel: 'Spend',
          tabBarIcon: tabIcon('wallet-outline', 'wallet'),
        }}
      />
      <Tab.Screen
        name="AddExpense"
        component={View}
        options={({ navigation }) => ({
          tabBarLabel: '',
          tabBarIcon: () => null,
          tabBarButton: () => (
            <CenterAddTabButton
              onPress={() => {
                navigation.getParent()?.navigate('AddExpenseModal');
              }}
            />
          ),
        })}
      />
      <Tab.Screen
        name="Wealth"
        component={WealthScreen}
        options={{
          tabBarLabel: 'Wealth',
          tabBarIcon: tabIcon('trending-up-outline', 'trending-up'),
        }}
      />
      <Tab.Screen
        name="Us"
        component={UsTabScreen}
        options={{
          tabBarLabel: 'Us',
          tabBarActiveTintColor: theme.colors.couple,
          tabBarIcon: tabIcon('heart-outline', 'heart'),
        }}
      />
    </Tab.Navigator>
  );
}

export default function TrackerNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={TabNavigator} />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ presentation: 'card' }}
      />
      <Stack.Screen
        name="AddExpenseModal"
        component={AddExpenseModal}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="AddHoldingModal"
        component={AddHoldingModal}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="TradeHolding"
        component={TradeHoldingModal}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="HoldingDetail"
        component={HoldingDetailScreen}
        options={{ presentation: 'card' }}
      />
      <Stack.Screen
        name="Summary"
        component={SummaryScreen}
        options={{ presentation: 'card' }}
      />
      <Stack.Screen
        name="Plan"
        component={BudgetScreen}
        options={{ presentation: 'card' }}
      />
      <Stack.Screen
        name="AnalyzerHome"
        component={AnalyzerHomeScreen}
        options={{ presentation: 'card' }}
      />
      <Stack.Screen
        name="DailyPicks"
        component={DailyPicksScreen}
        options={{ presentation: 'card' }}
      />
      <Stack.Screen
        name="FinancialChat"
        component={FinancialChatScreen}
        options={{ presentation: 'card' }}
      />
      <Stack.Screen
        name="PaymentMethods"
        component={PaymentMethodsScreen}
        options={{ presentation: 'card' }}
      />
      <Stack.Screen
        name="Categories"
        component={CategoriesScreen}
        options={{ presentation: 'card' }}
      />
      <Stack.Screen
        name="EditExpenseModal"
        component={EditExpenseModal}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="StockDetail"
        component={StockDetailScreen}
        options={{ presentation: 'card' }}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  centerTabSlot: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerFab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
  },
  centerFabText: {
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 32,
  },
});
