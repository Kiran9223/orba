import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  SavingsGoal,
  contributeToSavingsGoal,
  createSavingsGoal,
  deleteSavingsGoal,
} from '../api/couple';
import { getApiErrorMessage } from '../api/errors';
import AmountText from './AmountText';
import ToonBadge from './ToonBadge';
import ToonButton from './ToonButton';
import ToonCard from './ToonCard';
import ToonTextField from './ToonTextField';
import { useTheme } from '../theme';

interface Props {
  goals: SavingsGoal[];
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onChanged: () => Promise<void>;
}

export default function CoupleSavingsGoalsCard({
  goals,
  busy,
  onBusyChange,
  onChanged,
}: Props) {
  const theme = useTheme();
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [contributeGoalId, setContributeGoalId] = useState<string | null>(null);
  const [contributeAmount, setContributeAmount] = useState('');

  const handleCreate = async () => {
    const parsed = parseFloat(target);
    if (!title.trim() || isNaN(parsed) || parsed <= 0) {
      Alert.alert('Invalid goal', 'Enter a name and a positive target amount.');
      return;
    }
    onBusyChange(true);
    try {
      await createSavingsGoal({ title: title.trim(), target_amount: parsed });
      setTitle('');
      setTarget('');
      setShowAdd(false);
      await onChanged();
    } catch (err) {
      Alert.alert('Goal', getApiErrorMessage(err, 'Could not create goal.'));
    } finally {
      onBusyChange(false);
    }
  };

  const handleContribute = async (goalId: string) => {
    const parsed = parseFloat(contributeAmount);
    if (isNaN(parsed) || parsed <= 0) {
      Alert.alert('Invalid amount', 'Enter a positive amount to add.');
      return;
    }
    onBusyChange(true);
    try {
      await contributeToSavingsGoal(goalId, parsed);
      setContributeGoalId(null);
      setContributeAmount('');
      await onChanged();
    } catch (err) {
      Alert.alert('Contribute', getApiErrorMessage(err, 'Could not add savings.'));
    } finally {
      onBusyChange(false);
    }
  };

  const handleDelete = (goal: SavingsGoal) => {
    Alert.alert('Delete goal?', `Remove "${goal.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            onBusyChange(true);
            try {
              await deleteSavingsGoal(goal.id);
              await onChanged();
            } catch (err) {
              Alert.alert('Delete', getApiErrorMessage(err, 'Could not delete goal.'));
            } finally {
              onBusyChange(false);
            }
          })();
        },
      },
    ]);
  };

  return (
    <ToonCard soft style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Shared savings goals</Text>
        <TouchableOpacity onPress={() => setShowAdd((v) => !v)} disabled={busy}>
          <Text style={[styles.addLink, { color: theme.colors.couple }]}>
            {showAdd ? 'Cancel' : '+ Add'}
          </Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.hint, { color: theme.colors.muted }]}>
        Save together toward trips, emergency funds, or big purchases.
      </Text>

      {showAdd ? (
        <View style={styles.addForm}>
          <ToonTextField
            placeholder="Goal name (e.g. Vacation)"
            value={title}
            onChangeText={setTitle}
          />
          <ToonTextField
            placeholder="Target amount"
            value={target}
            onChangeText={setTarget}
            keyboardType="decimal-pad"
          />
          <ToonButton
            label="Create goal"
            onPress={() => void handleCreate()}
            loading={busy}
            color={theme.colors.couple}
          />
        </View>
      ) : null}

      {goals.length === 0 && !showAdd ? (
        <Text style={[styles.empty, { color: theme.colors.muted }]}>
          No goals yet — tap + Add to start one.
        </Text>
      ) : null}

      {goals.map((g) => {
        const done = g.status === 'completed';
        const pct = Math.min(100, g.progress_percent);
        return (
          <View
            key={g.id}
            style={[styles.goalBlock, { borderColor: theme.colors.borderSoft }]}
          >
            <View style={styles.goalTop}>
              <Text style={[styles.goalTitle, { color: theme.colors.text }]}>{g.title}</Text>
              {done ? (
                <ToonBadge label="Done" color={theme.colors.income} />
              ) : (
                <Text style={[styles.pct, { color: theme.colors.couple }]}>{pct}%</Text>
              )}
            </View>
            <View style={[styles.track, { backgroundColor: theme.colors.surface }]}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${pct}%`,
                    backgroundColor: done ? theme.colors.income : theme.colors.couple,
                  },
                ]}
              />
            </View>
            <View style={styles.amountRow}>
              <AmountText amount={g.saved_amount} type="income" fontSize={16} />
              <Text style={[styles.of, { color: theme.colors.muted }]}>
                {' '}
                /{' '}
              </Text>
              <AmountText amount={g.target_amount} type="neutral" fontSize={16} />
            </View>
            <Text style={[styles.meta, { color: theme.colors.muted }]}>
              Started by {g.created_by_name}
              {g.target_date
                ? ` · target ${new Date(g.target_date).toLocaleDateString(undefined, {
                    month: 'short',
                    year: 'numeric',
                  })}`
                : ''}
            </Text>

            {!done ? (
              contributeGoalId === g.id ? (
                <View style={styles.contribRow}>
                  <ToonTextField
                    placeholder="Amount to add"
                    value={contributeAmount}
                    onChangeText={setContributeAmount}
                    keyboardType="decimal-pad"
                    style={styles.contribInput}
                  />
                  <ToonButton
                    label="Add"
                    onPress={() => void handleContribute(g.id)}
                    loading={busy}
                    color={theme.colors.primary}
                  />
                </View>
              ) : (
                <View style={styles.actionRow}>
                  <TouchableOpacity onPress={() => setContributeGoalId(g.id)}>
                    <Text style={[styles.actionLink, { color: theme.colors.primary }]}>
                      + Add savings
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(g)}>
                    <Text style={[styles.actionLink, { color: theme.colors.expense }]}>
                      Delete
                    </Text>
                  </TouchableOpacity>
                </View>
              )
            ) : (
              <TouchableOpacity onPress={() => handleDelete(g)}>
                <Text style={[styles.actionLink, { color: theme.colors.muted }]}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      })}
    </ToonCard>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12, gap: 8 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  addLink: { fontSize: 14, fontWeight: '800' },
  hint: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  addForm: { gap: 8, marginTop: 4 },
  empty: { fontSize: 13, fontWeight: '600', paddingVertical: 4 },
  goalBlock: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 8,
    marginTop: 4,
  },
  goalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  goalTitle: { fontSize: 15, fontWeight: '800', flex: 1 },
  pct: { fontSize: 13, fontWeight: '900' },
  track: { height: 10, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  amountRow: { flexDirection: 'row', alignItems: 'center' },
  of: { fontSize: 14, fontWeight: '700' },
  meta: { fontSize: 11, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 16 },
  actionLink: { fontSize: 13, fontWeight: '800' },
  contribRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  contribInput: { flex: 1, marginBottom: 0 },
});
