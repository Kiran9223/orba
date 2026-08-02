import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CoupleScores,
  CoupleStatus,
  SharedExpense,
  SharedNetWorth,
  createCoupleInvite,
  getCoupleScores,
  getCoupleStatus,
  getSharedExpenses,
  getSharedNetWorth,
  CoupleGuardrail,
  CoupleMilestone,
  getCoupleGuardrails,
  getCoupleMilestones,
  getMoneyDateStatus,
  getSavingsGoals,
  joinCouple,
  MoneyDateStatus,
  SavingsGoal,
  unlinkCouple,
} from '../../api/couple';
import { getApiErrorMessage } from '../../api/errors';
import AmountText from '../../components/AmountText';
import CoupleGuardrailsCard from '../../components/CoupleGuardrailsCard';
import CoupleMilestonesCard from '../../components/CoupleMilestonesCard';
import CoupleMoneyDateCard from '../../components/CoupleMoneyDateCard';
import CoupleSavingsGoalsCard from '../../components/CoupleSavingsGoalsCard';
import { useCoupleWebSocket } from '../../hooks/useCoupleWebSocket';
import KeyboardAwareScroll from '../../components/KeyboardAwareScroll';
import Screen from '../../components/Screen';
import ToonBadge from '../../components/ToonBadge';
import ToonButton from '../../components/ToonButton';
import ToonCard from '../../components/ToonCard';
import ToonTextField from '../../components/ToonTextField';
import { useTheme } from '../../theme';
import {
  formatInviteExpiredAt,
  formatInviteTimeLeft,
  isInviteExpired,
} from '../../utils/inviteExpiry';

type Props = {
  /** True when shown as the bottom-tab root (no back button). */
  isTabRoot?: boolean;
};

export default function CoupleModeScreen({ isTabRoot = false }: Props) {
  const theme = useTheme();
  const navigation = useNavigation();
  const hasLoadedRef = useRef(false);
  const [, setExpiryTick] = useState(0);

  const [status, setStatus] = useState<CoupleStatus | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [netWorth, setNetWorth] = useState<SharedNetWorth | null>(null);
  const [scores, setScores] = useState<CoupleScores | null>(null);
  const [sharedExpenses, setSharedExpenses] = useState<SharedExpense[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [moneyDate, setMoneyDate] = useState<MoneyDateStatus | null>(null);
  const [milestones, setMilestones] = useState<CoupleMilestone[]>([]);
  const [guardrails, setGuardrails] = useState<CoupleGuardrail[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const isLinked = status?.status === 'active' && status.partner;
  const hasPendingCouple = status?.status === 'pending';
  const inviteExpired = isInviteExpired(
    status?.invite_expires_at,
    status?.invite_expired,
  );
  const showInviteCode =
    status?.waiting_for_partner && status.invite_code && !inviteExpired;
  const expiryLabel = formatInviteTimeLeft(status?.invite_expires_at);

  const load = useCallback(async () => {
    const showBlockingLoader = !hasLoadedRef.current;
    if (showBlockingLoader) {
      setLoading(true);
    }
    try {
      const s = await getCoupleStatus();
      setStatus(s);
      if (s.status === 'active' && s.partner) {
        const d = new Date();
        const [nw, sc, ex, goals, md, ms, gr] = await Promise.all([
          getSharedNetWorth(),
          getCoupleScores(),
          getSharedExpenses(d.getMonth() + 1, d.getFullYear()),
          getSavingsGoals(),
          getMoneyDateStatus(d.getMonth() + 1, d.getFullYear()),
          getCoupleMilestones(),
          getCoupleGuardrails(),
        ]);
        setNetWorth(nw);
        setScores(sc);
        setSharedExpenses(ex);
        setSavingsGoals(goals);
        setMoneyDate(md);
        setMilestones(ms);
        setGuardrails(gr);
      } else {
        setNetWorth(null);
        setScores(null);
        setSharedExpenses([]);
        setSavingsGoals([]);
        setMoneyDate(null);
        setMilestones([]);
        setGuardrails([]);
      }
    } catch (err) {
      if (!hasLoadedRef.current) {
        Alert.alert('Couple mode', getApiErrorMessage(err, 'Could not load couple status.'));
      }
    } finally {
      setLoading(false);
      hasLoadedRef.current = true;
    }
  }, []);

  useCoupleWebSocket(!!isLinked, status?.couple_id ?? null, () => {
    void load();
  });

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => {
    if (!status?.invite_expires_at || inviteExpired) {
      return;
    }
    const id = setInterval(() => {
      setExpiryTick((t) => t + 1);
      if (isInviteExpired(status.invite_expires_at, status.invite_expired)) {
        void load();
      }
    }, 30_000);
    return () => clearInterval(id);
  }, [status?.invite_expires_at, status?.invite_expired, inviteExpired, load]);

  const handleInvite = async () => {
    setBusy(true);
    try {
      await createCoupleInvite();
      await load();
    } catch (err) {
      Alert.alert('Invite', getApiErrorMessage(err, 'Could not create invite.'));
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async () => {
    const code = joinCode.trim();
    if (!code) {
      return;
    }
    setBusy(true);
    try {
      await joinCouple(code);
      setJoinCode('');
      await load();
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Invalid invite code.');
      Alert.alert('Join', msg);
      if (msg.toLowerCase().includes('already')) {
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUnlink = () => {
    const isPendingOnly = hasPendingCouple && !isLinked;
    Alert.alert(
      isPendingOnly ? 'Cancel invite?' : 'Unlink partner?',
      isPendingOnly
        ? 'Your invite code will stop working. You can create a new one anytime.'
        : 'Shared views stop immediately. Past shared expenses stay in history.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isPendingOnly ? 'Cancel invite' : 'Unlink',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setBusy(true);
              try {
                await unlinkCouple();
                await load();
              } catch (err) {
                Alert.alert('Unlink', getApiErrorMessage(err, 'Could not unlink.'));
              } finally {
                setBusy(false);
              }
            })();
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <View style={styles.topBar}>
        {isTabRoot ? (
          <View style={styles.backSpacer} />
        ) : (
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.back, { color: theme.colors.primary }]}>← Back</Text>
          </TouchableOpacity>
        )}
        <Text style={[styles.title, { color: theme.colors.text }]}>
          {isTabRoot ? 'Us' : 'Couple mode'}
        </Text>
        <View style={styles.backSpacer} />
      </View>

      {loading && status === null ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.couple} size="large" />
        </View>
      ) : (
        <KeyboardAwareScroll contentContainerStyle={styles.scroll}>
          <Text style={[styles.sub, { color: theme.colors.muted }]}>
            Link with your partner to see combined net worth, scores, and shared spending.
          </Text>

          <ToonCard accent={theme.colors.couple} style={styles.card}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Connection</Text>
            {isLinked && status.partner ? (
              <>
                <ToonBadge label="Linked" color={theme.colors.income} />
                <Text style={[styles.partnerName, { color: theme.colors.text }]}>
                  {status.partner.full_name}
                </Text>
                <Text style={[styles.partnerEmail, { color: theme.colors.muted }]}>
                  {status.partner.email}
                </Text>
              </>
            ) : showInviteCode ? (
              <>
                <ToonBadge label="Waiting for partner" color={theme.colors.warning} />
                <Text style={[styles.codeLabel, { color: theme.colors.muted }]}>
                  Share this invite code
                </Text>
                <Text style={[styles.inviteCode, { color: theme.colors.text }]}>
                  {status.invite_code}
                </Text>
                {expiryLabel ? (
                  <Text style={[styles.expiry, { color: theme.colors.muted }]}>
                    Code expires in {expiryLabel}
                  </Text>
                ) : null}
              </>
            ) : hasPendingCouple && inviteExpired ? (
              <>
                <ToonBadge label="Invite expired" color={theme.colors.expense} />
                <Text style={[styles.hint, { color: theme.colors.muted }]}>
                  {formatInviteExpiredAt(status.invite_expires_at)}
                </Text>
                <Text style={[styles.hint, { color: theme.colors.text }]}>
                  Create a new code and share it with your partner.
                </Text>
                <ToonButton
                  label={busy ? '…' : 'Create new invite code'}
                  onPress={() => void handleInvite()}
                  loading={busy}
                  color={theme.colors.couple}
                  style={styles.btn}
                />
              </>
            ) : (
              <Text style={[styles.hint, { color: theme.colors.muted }]}>
                Not linked yet. Create an invite or enter your partner&apos;s code.
              </Text>
            )}
          </ToonCard>

          {!isLinked && !status?.waiting_for_partner ? (
            <ToonCard soft style={styles.card}>
              <ToonButton
                label={busy ? '…' : 'Create invite code'}
                onPress={() => void handleInvite()}
                loading={busy}
                color={theme.colors.couple}
                style={styles.btn}
              />
              <Text style={[styles.or, { color: theme.colors.muted }]}>or join with a code</Text>
              <ToonTextField
                value={joinCode}
                onChangeText={setJoinCode}
                placeholder="Invite code"
                autoCapitalize="characters"
                style={styles.inviteInput}
              />
              <ToonButton
                label="Join partner"
                onPress={() => void handleJoin()}
                loading={busy}
                color={theme.colors.primary}
                disabled={!joinCode.trim()}
              />
            </ToonCard>
          ) : null}

          {isLinked && netWorth ? (
            <ToonCard soft style={styles.card}>
              <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
                Shared net worth
              </Text>
              <AmountText amount={netWorth.combined_net_worth} type="neutral" fontSize={32} />
              <Text style={[styles.meta, { color: theme.colors.muted }]}>
                Portfolio ${netWorth.combined_portfolio.toFixed(0)} · Cash est. $
                {netWorth.combined_cash.toFixed(0)}
              </Text>
              {netWorth.partners.map((p) => (
                <Text key={p.user_id} style={[styles.partnerLine, { color: theme.colors.muted }]}>
                  {p.full_name} · ${p.net_worth.toFixed(0)}
                </Text>
              ))}
            </ToonCard>
          ) : null}

          {isLinked ? <CoupleMilestonesCard milestones={milestones} /> : null}

          {isLinked ? (
            <CoupleGuardrailsCard
              guardrails={guardrails}
              busy={busy}
              onBusyChange={setBusy}
              onChanged={load}
            />
          ) : null}

          {isLinked ? (
            <CoupleMoneyDateCard
              status={moneyDate}
              busy={busy}
              onBusyChange={setBusy}
              onChanged={load}
            />
          ) : null}

          {isLinked ? (
            <CoupleSavingsGoalsCard
              goals={savingsGoals}
              busy={busy}
              onBusyChange={setBusy}
              onChanged={load}
            />
          ) : null}

          {isLinked && scores ? (
            <ToonCard soft style={styles.card}>
              <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
                Pair scores
              </Text>
              <View style={styles.scoreRow}>
                <View style={styles.scoreBlock}>
                  <Text style={[styles.scoreNum, { color: theme.colors.couple }]}>
                    {scores.compatibility_score}
                  </Text>
                  <Text style={[styles.scoreLabel, { color: theme.colors.muted }]}>
                    Compatibility
                  </Text>
                </View>
                <View style={styles.scoreBlock}>
                  <Text style={[styles.scoreNum, { color: theme.colors.income }]}>
                    {scores.health_score}
                  </Text>
                  <Text style={[styles.scoreLabel, { color: theme.colors.muted }]}>
                    Health
                  </Text>
                </View>
              </View>
              <Text style={[styles.hint, { color: theme.colors.text }]}>
                {scores.compatibility_hint}
              </Text>
              <Text style={[styles.hint, { color: theme.colors.muted }]}>
                {scores.health_hint}
              </Text>
            </ToonCard>
          ) : null}

          {isLinked ? (
            <ToonCard soft style={styles.card}>
              <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
                Shared expenses this month
              </Text>
              <Text style={[styles.hint, { color: theme.colors.muted }]}>
                Turn on Share with partner when you add an expense (+ tab).
              </Text>
              {sharedExpenses.length === 0 ? (
                <Text style={[styles.empty, { color: theme.colors.muted }]}>
                  No shared expenses yet this month.
                </Text>
              ) : (
                sharedExpenses.map((e) => (
                  <View
                    key={e.id}
                    style={[styles.expRow, { borderBottomColor: theme.colors.borderSoft }]}
                  >
                    <View style={styles.expLeft}>
                      <Text style={[styles.expDesc, { color: theme.colors.text }]}>
                        {e.description}
                      </Text>
                      <Text style={[styles.expMeta, { color: theme.colors.muted }]}>
                        {e.owner_name}
                        {e.category_name ? ` · ${e.category_name}` : ''}
                      </Text>
                    </View>
                    <AmountText amount={Number(e.amount)} type="expense" fontSize={15} />
                  </View>
                ))
              )}
            </ToonCard>
          ) : null}

          {isLinked || hasPendingCouple ? (
            <ToonButton
              label={hasPendingCouple && !isLinked ? 'Cancel invite' : 'Unlink partner'}
              onPress={handleUnlink}
              color={theme.colors.expense}
              textColor="#FFFFFF"
              style={styles.unlink}
            />
          ) : null}
        </KeyboardAwareScroll>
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
    marginBottom: 8,
  },
  back: { fontSize: 16, fontWeight: '700', minWidth: 64 },
  title: { flex: 1, fontSize: 20, fontWeight: '900', textAlign: 'center' },
  backSpacer: { minWidth: 64 },
  sub: {
    paddingHorizontal: 16,
    marginBottom: 12,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { marginBottom: 12, gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  partnerName: { fontSize: 18, fontWeight: '900' },
  partnerEmail: { fontSize: 13, fontWeight: '600' },
  codeLabel: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  inviteCode: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 4,
    textAlign: 'center',
    marginVertical: 8,
  },
  expiry: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  hint: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  btn: { marginBottom: 4 },
  or: { textAlign: 'center', fontSize: 12, fontWeight: '700', marginVertical: 8 },
  inviteInput: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 3,
    textAlign: 'center',
    marginBottom: 10,
  },
  meta: { fontSize: 12, fontWeight: '600' },
  partnerLine: { fontSize: 12, fontWeight: '600' },
  scoreRow: { flexDirection: 'row', gap: 24, marginVertical: 8 },
  scoreBlock: { alignItems: 'center', flex: 1 },
  scoreNum: { fontSize: 36, fontWeight: '900' },
  scoreLabel: { fontSize: 11, fontWeight: '700' },
  empty: { fontSize: 13, fontWeight: '600', paddingVertical: 8 },
  expRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  expLeft: { flex: 1, gap: 2 },
  expDesc: { fontSize: 14, fontWeight: '700' },
  expMeta: { fontSize: 11, fontWeight: '600' },
  unlink: { marginTop: 8 },
});
