import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  CoupleGuardrail,
  createCoupleGuardrail,
  deleteCoupleGuardrail,
} from '../api/couple';
import { getApiErrorMessage } from '../api/errors';
import ToonBadge from './ToonBadge';
import ToonButton from './ToonButton';
import ToonCard from './ToonCard';
import ToonTextField from './ToonTextField';
import { useTheme } from '../theme';

interface Props {
  guardrails: CoupleGuardrail[];
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onChanged: () => Promise<void>;
}

type RuleType = 'combined_monthly_spend' | 'shared_monthly_spend';

export default function CoupleGuardrailsCard({
  guardrails,
  busy,
  onBusyChange,
  onChanged,
}: Props) {
  const theme = useTheme();
  const [showAdd, setShowAdd] = useState(false);
  const [ruleType, setRuleType] = useState<RuleType>('combined_monthly_spend');
  const [threshold, setThreshold] = useState('');

  const handleCreate = async () => {
    const parsed = parseFloat(threshold);
    if (isNaN(parsed) || parsed <= 0) {
      Alert.alert('Invalid', 'Enter a positive monthly limit.');
      return;
    }
    onBusyChange(true);
    try {
      await createCoupleGuardrail({
        rule_type: ruleType,
        threshold_amount: parsed,
      });
      setThreshold('');
      setShowAdd(false);
      await onChanged();
    } catch (err) {
      Alert.alert('Guardrail', getApiErrorMessage(err, 'Could not add guardrail.'));
    } finally {
      onBusyChange(false);
    }
  };

  const handleDelete = (g: CoupleGuardrail) => {
    Alert.alert('Remove guardrail?', g.rule_label, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            onBusyChange(true);
            try {
              await deleteCoupleGuardrail(g.id);
              await onChanged();
            } catch (err) {
              Alert.alert('Remove', getApiErrorMessage(err, 'Could not remove.'));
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
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Spending guardrails</Text>
        <TouchableOpacity onPress={() => setShowAdd((v) => !v)} disabled={busy}>
          <Text style={[styles.addLink, { color: theme.colors.warning }]}>+ Add</Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.hint, { color: theme.colors.muted }]}>
        Monthly caps for combined or shared spending. You&apos;ll see alerts when a limit is hit.
      </Text>

      {showAdd ? (
        <View style={styles.addForm}>
          <View style={styles.typeRow}>
            {(
              [
                ['combined_monthly_spend', 'Combined spend'],
                ['shared_monthly_spend', 'Shared only'],
              ] as const
            ).map(([type, label]) => (
              <TouchableOpacity
                key={type}
                onPress={() => setRuleType(type)}
                style={[
                  styles.typeChip,
                  {
                    borderColor: ruleType === type ? theme.colors.warning : theme.colors.borderSoft,
                    backgroundColor:
                      ruleType === type ? theme.colors.highlight : theme.colors.surface,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.typeLabel,
                    {
                      color: ruleType === type ? theme.colors.text : theme.colors.muted,
                      fontWeight: ruleType === type ? '800' : '600',
                    },
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <ToonTextField
            placeholder="Monthly limit ($)"
            value={threshold}
            onChangeText={setThreshold}
            keyboardType="decimal-pad"
          />
          <ToonButton
            label="Set guardrail"
            onPress={() => void handleCreate()}
            loading={busy}
            color={theme.colors.warning}
          />
        </View>
      ) : null}

      {guardrails.length === 0 && !showAdd ? (
        <Text style={[styles.empty, { color: theme.colors.muted }]}>
          No guardrails yet — add a monthly spending cap.
        </Text>
      ) : null}

      {guardrails.map((g) => {
        const current = Number(g.current_amount) || 0;
        const limit = Number(g.threshold_amount) || 0;
        const pct = Math.min(100, Number(g.percent_used) || 0);
        const barColor = g.is_triggered ? theme.colors.expense : theme.colors.warning;
        return (
          <View
            key={g.id}
            style={[styles.ruleBlock, { borderColor: theme.colors.borderSoft }]}
          >
            <View style={styles.ruleTop}>
              <Text style={[styles.ruleTitle, { color: theme.colors.text }]}>
                {g.rule_label}
              </Text>
              {g.is_triggered ? (
                <ToonBadge label="Over limit" color={theme.colors.expense} />
              ) : null}
            </View>
            <View style={[styles.track, { backgroundColor: theme.colors.surface }]}>
              <View style={[styles.fill, { width: `${pct}%`, backgroundColor: barColor }]} />
            </View>
            <Text style={[styles.meta, { color: theme.colors.muted }]}>
              ${current.toFixed(0)} / ${limit.toFixed(0)} this month ({pct.toFixed(0)}%)
            </Text>
            <TouchableOpacity onPress={() => handleDelete(g)}>
              <Text style={[styles.remove, { color: theme.colors.expense }]}>Remove</Text>
            </TouchableOpacity>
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
  addForm: { gap: 8 },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeChip: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  typeLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  empty: { fontSize: 13, fontWeight: '600' },
  ruleBlock: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 8,
    marginTop: 4,
  },
  ruleTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ruleTitle: { fontSize: 14, fontWeight: '800', flex: 1 },
  track: { height: 10, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  meta: { fontSize: 12, fontWeight: '600' },
  remove: { fontSize: 12, fontWeight: '800' },
});
