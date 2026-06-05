import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { generateMoneyDate, MoneyDateStatus } from '../api/couple';
import { getApiErrorMessage, isTimeoutError } from '../api/errors';
import ToonBadge from './ToonBadge';
import ToonButton from './ToonButton';
import ToonCard from './ToonCard';
import { useTheme } from '../theme';

interface Props {
  status: MoneyDateStatus | null;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onChanged: () => Promise<void>;
}

export default function CoupleMoneyDateCard({
  status,
  busy,
  onBusyChange,
  onChanged,
}: Props) {
  const theme = useTheme();
  const [expandedSection, setExpandedSection] = useState<number | null>(0);

  const handleGenerate = async () => {
    onBusyChange(true);
    try {
      await generateMoneyDate();
      await onChanged();
    } catch (err) {
      if (isTimeoutError(err)) {
        Alert.alert(
          'Still generating',
          'The agenda may still be saving on the server. We will check again in a moment.',
        );
        setTimeout(() => {
          void onChanged();
        }, 3000);
      } else {
        Alert.alert('Money date', getApiErrorMessage(err, 'Could not generate agenda.'));
      }
    } finally {
      onBusyChange(false);
    }
  };

  const plan = status?.plan;
  const monthLabel = status
    ? new Date(status.year, status.month - 1, 1).toLocaleString(undefined, {
        month: 'long',
        year: 'numeric',
      })
    : '';

  return (
    <ToonCard accent={theme.colors.ai} style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Money date</Text>
        {plan?.used_claude ? (
          <ToonBadge label="AI agenda" color={theme.colors.ai} />
        ) : plan ? (
          <ToonBadge label="Template" color={theme.colors.muted} />
        ) : null}
      </View>
      <Text style={[styles.hint, { color: theme.colors.muted }]}>
        A monthly ~{plan?.estimated_minutes ?? 50}-minute money conversation tailored to your
        finances. One plan per month for your pair.
      </Text>

      {!status?.has_plan && status?.can_generate ? (
        <ToonButton
          label={busy ? 'Planning…' : `Plan ${monthLabel} money date`}
          onPress={() => void handleGenerate()}
          loading={busy}
          color={theme.colors.ai}
        />
      ) : null}

      {!status?.has_plan && !status?.can_generate ? (
        <Text style={[styles.empty, { color: theme.colors.muted }]}>
          Link with your partner to unlock your monthly money date.
        </Text>
      ) : null}

      {plan ? (
        <View style={styles.planBody}>
          <Text style={[styles.planTitle, { color: theme.colors.text }]}>{plan.title}</Text>
          <Text style={[styles.meta, { color: theme.colors.muted }]}>
            {monthLabel} · ~{plan.estimated_minutes} min
          </Text>

          {plan.sections.map((section, idx) => {
            const open = expandedSection === idx;
            return (
              <View
                key={`${section.title}-${idx}`}
                style={[styles.section, { borderColor: theme.colors.borderSoft }]}
              >
                <Text
                  style={[styles.sectionHead, { color: theme.colors.text }]}
                  onPress={() => setExpandedSection(open ? null : idx)}
                >
                  {open ? '▼' : '▶'} {section.title} ({section.minutes} min)
                </Text>
                {open ? (
                  <View style={styles.sectionBody}>
                    <Text style={[styles.intro, { color: theme.colors.text }]}>
                      {section.intro}
                    </Text>
                    {section.talking_points.map((point, pi) => (
                      <Text
                        key={pi}
                        style={[styles.bullet, { color: theme.colors.muted }]}
                      >
                        · {point}
                      </Text>
                    ))}
                    {section.activity ? (
                      <Text style={[styles.activity, { color: theme.colors.couple }]}>
                        Activity: {section.activity}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })}

          <Text style={[styles.closing, { color: theme.colors.text }]}>{plan.closing_note}</Text>
        </View>
      ) : null}

      {status?.has_plan && !status.can_generate ? (
        <Text style={[styles.footerNote, { color: theme.colors.muted }]}>
          This month&apos;s agenda is set. A new one unlocks next month.
        </Text>
      ) : null}
    </ToonCard>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12, gap: 10 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  hint: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  empty: { fontSize: 13, fontWeight: '600' },
  planBody: { gap: 8, marginTop: 4 },
  planTitle: { fontSize: 18, fontWeight: '900' },
  meta: { fontSize: 12, fontWeight: '600' },
  section: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 6,
  },
  sectionHead: { fontSize: 14, fontWeight: '800' },
  sectionBody: { gap: 6, paddingTop: 4 },
  intro: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  bullet: { fontSize: 13, fontWeight: '600', lineHeight: 18, paddingLeft: 4 },
  activity: { fontSize: 12, fontWeight: '700', fontStyle: 'italic' },
  closing: { fontSize: 13, fontWeight: '700', lineHeight: 20, marginTop: 4 },
  footerNote: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
});
