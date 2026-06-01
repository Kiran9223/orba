import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AddExpenseModal from '../screens/tracker/AddExpenseModal';
import BudgetScreen from '../screens/tracker/BudgetScreen';
import DashboardScreen from '../screens/tracker/DashboardScreen';
import ExpenseListScreen from '../screens/tracker/ExpenseListScreen';
import SummaryScreen from '../screens/tracker/SummaryScreen';
import MoreScreen from '../screens/more/MoreScreen';
import { useTheme } from '../theme';

export type TrackerTabParamList = {
  Dashboard: undefined;
  Expenses: undefined;
  AddExpense: undefined;
  Budget: undefined;
  More: undefined;
};

export type TrackerStackParamList = {
  Tabs: undefined;
  AddExpenseModal: undefined;
  Summary: undefined;
};

const Tab = createBottomTabNavigator<TrackerTabParamList>();
const Stack = createStackNavigator<TrackerStackParamList>();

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
      accessibilityLabel="Add transaction"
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
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color }) => <Text style={[styles.tabIcon, { color }]}>🏠</Text>,
        }}
      />
      <Tab.Screen
        name="Expenses"
        component={ExpenseListScreen}
        options={{
          tabBarLabel: 'Expenses',
          tabBarIcon: ({ color }) => <Text style={[styles.tabIcon, { color }]}>📋</Text>,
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
                const parent = navigation.getParent();
                if (parent) {
                  parent.navigate('AddExpenseModal');
                }
              }}
            />
          ),
        })}
      />
      <Tab.Screen
        name="Budget"
        component={BudgetScreen}
        options={{
          tabBarLabel: 'Budget',
          tabBarIcon: ({ color }) => <Text style={[styles.tabIcon, { color }]}>🎯</Text>,
        }}
      />
      <Tab.Screen
        name="More"
        component={MoreScreen}
        options={{
          tabBarLabel: 'More',
          tabBarIcon: ({ color }) => (
            <Text style={[styles.moreIcon, { color }]}>⋯</Text>
          ),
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
        name="AddExpenseModal"
        component={AddExpenseModal}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="Summary"
        component={SummaryScreen}
        options={{ presentation: 'card' }}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  tabIcon: {
    fontSize: 20,
  },
  moreIcon: {
    fontSize: 26,
    fontWeight: '900',
    lineHeight: 28,
    marginTop: -4,
  },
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
