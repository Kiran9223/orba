import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import AddExpenseModal from '../screens/tracker/AddExpenseModal';
import BudgetScreen from '../screens/tracker/BudgetScreen';
import DashboardScreen from '../screens/tracker/DashboardScreen';
import ExpenseListScreen from '../screens/tracker/ExpenseListScreen';
import SummaryScreen from '../screens/tracker/SummaryScreen';
import { useTheme } from '../theme';

export type TrackerTabParamList = {
  Dashboard: undefined;
  Expenses: undefined;
  AddExpense: undefined;
  Budget: undefined;
  Summary: undefined;
};

const Tab = createBottomTabNavigator<TrackerTabParamList>();
const Stack = createStackNavigator();

function TabNavigator() {
  const theme = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.borderSoft,
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.muted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ tabBarLabel: 'Home', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🏠</Text> }}
      />
      <Tab.Screen
        name="Expenses"
        component={ExpenseListScreen}
        options={{ tabBarLabel: 'Expenses', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📋</Text> }}
      />
      <Tab.Screen
        name="AddExpense"
        component={View}
        options={({ navigation }) => ({
          tabBarLabel: '',
          tabBarIcon: () => null,
          tabBarButton: () => {
            const theme = useTheme();
            return (
              <TouchableOpacity
                onPress={() => (navigation as any).navigate('AddExpenseModal')}
                style={{
                  top: -16,
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: theme.colors.primary,
                  borderWidth: 2,
                  borderColor: theme.colors.outline,
                  alignItems: 'center',
                  justifyContent: 'center',
                  ...theme.shadow(theme.colors.outline),
                }}
                activeOpacity={0.85}
              >
                <Text style={{ fontSize: 28, fontWeight: '900', color: theme.mode === 'dark' ? '#0E0F1A' : '#fff' }}>+</Text>
              </TouchableOpacity>
            );
          },
        })}
      />
      <Tab.Screen
        name="Budget"
        component={BudgetScreen}
        options={{ tabBarLabel: 'Budget', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🎯</Text> }}
      />
      <Tab.Screen
        name="Summary"
        component={SummaryScreen}
        options={{ tabBarLabel: 'Summary', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📊</Text> }}
      />
    </Tab.Navigator>
  );
}

export default function TrackerNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={TabNavigator} />
      <Stack.Screen
        name="AddExpenseModal"
        component={AddExpenseModal}
        options={{ presentation: 'modal' }}
      />
    </Stack.Navigator>
  );
}
