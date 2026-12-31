import React, { useMemo, useState } from 'react';
import {
  Alert,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import MacalNative, { type MacalDeviceProfile, type MacalSimSubscription } from './modules/macal-native';
import SmsIntegrationPanel from './SmsIntegrationPanel';

type Tab = 'Home' | 'Activity' | 'Insights' | 'Settings';
type Provider = 'MTN MoMo' | 'Airtel Money';

const COLORS = {
  ink: '#111318',
  muted: '#777D89',
  blue: '#0014FF',
  blueSoft: '#EEF0FF',
  paper: '#F6F7FA',
  white: '#FFFFFF',
  line: '#E9EAF0',
  green: '#287A55',
  greenSoft: '#EAF5EF',
  orange: '#C97C44',
};

const sampleTransactions: { id: string; title: string; subtitle: string; amount: string; positive: boolean; mark: string }[] = [
/* SAMPLE RECORDS REMOVED: only imported, confirmed records belong here. */

  { id: '1', title: 'Groceries', subtitle: 'MTN MoMo · Today, 10:42', amount: '- RWF 18,500', positive: false, mark: 'G' },
  { id: '2', title: 'Salary received', subtitle: 'Airtel Money · Yesterday', amount: '+ RWF 250,000', positive: true, mark: 'S' },
  { id: '3', title: 'Musanze transport', subtitle: 'MTN MoMo · Yesterday', amount: '- RWF 4,000', positive: false, mark: 'M' },
];

function Action({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
      <View style={styles.actionIcon}><Text style={styles.actionIconText}>{icon}</Text></View>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

function TransactionRow({ item }: { item: (typeof sampleTransactions)[number] }) {
  return (
    <View style={styles.transactionRow}>
      <View style={styles.transactionMark}><Text style={styles.transactionMarkText}>{item.mark}</Text></View>
      <View style={styles.transactionCopy}>
        <Text style={styles.transactionTitle}>{item.title}</Text>
        <Text style={styles.transactionSubtitle}>{item.subtitle}</Text>
      </View>
      <Text style={[styles.transactionAmount, item.positive && styles.positiveAmount]}>{item.amount}</Text>
    </View>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>('Home');
  const [screen, setScreen] = useState<'main' | 'send'>('main');
  const [provider, setProvider] = useState<Provider>('MTN MoMo');
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const { width } = useWindowDimensions();
  const compact = width < 370;
  const [deviceProfile, setDeviceProfile] = useState<MacalDeviceProfile | null>(null);
  const [simSubscriptions, setSimSubscriptions] = useState<MacalSimSubscription[]>([]);
  const [simCheckMessage, setSimCheckMessage] = useState('SIM information has not been checked yet.');

  React.useEffect(() => {
    try {
      setDeviceProfile(MacalNative.getDeviceProfile());
    } catch {
      setDeviceProfile(null);
    }
  }, []);

  const checkSimSubscriptions = async () => {
    if (Platform.OS !== 'android') {
      setSimCheckMessage('SIM inspection is currently available on Android only.');
      return;
    }

    const permission = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
      {
        title: 'Allow Macal to identify your SIM cards',
        message: 'Macal uses this permission to identify your mobile networks and select the correct SIM for a transaction. It does not read your contacts or mobile-money PIN.',
        buttonPositive: 'Allow',
        buttonNegative: 'Not now',
      },
    );

    if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
      setSimCheckMessage('SIM permission was not granted. You can enable it later in Android settings.');
      return;
    }

    try {
      const result = MacalNative.getSimSubscriptions();
      setSimSubscriptions(result.subscriptions);
      setSimCheckMessage(
        result.subscriptions.length
          ? `Found ${result.subscriptions.length} active SIM subscription(s).`
          : 'Permission granted, but Android did not report an active SIM subscription.',
      );
    } catch {
      setSimCheckMessage('We could not read SIM information on this device.');
    }
  };

  const totalBalance = 'Connect your wallets';

  const startSend = () => {
    setScreen('send');
    setTab('Home');
  };

  const submitSend = () => {
    if (!recipient.trim() || !amount.trim()) {
      Alert.alert('A little more information', 'Enter the recipient and amount to continue.');
      return;
    }
    Alert.alert(
      'Review your transfer',
      `Provider: ${provider}\nRecipient: ${recipient}\nAmount: RWF ${amount}\n\nThis prototype does not initiate a payment yet.`,
      [{ text: 'Edit', style: 'cancel' }, { text: 'Got it', onPress: () => setScreen('main') }],
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      {screen === 'send' ? (
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <View style={styles.topLine}>
            <Pressable onPress={() => setScreen('main')} style={styles.backButton}><Text style={styles.backText}>‹</Text></Pressable>
            <Text style={styles.topTitle}>Send money</Text>
            <View style={{ width: 42 }} />
          </View>
          <Text style={styles.eyebrow}>TRANSFER</Text>
          <Text style={styles.heroHeading}>Who are you{ '\n' }sending to?</Text>
          <Text style={styles.helper}>Choose your mobile-money network and enter the recipient details.</Text>
          <View style={styles.providerRow}>
            {(['MTN MoMo', 'Airtel Money'] as Provider[]).map((p) => (
              <Pressable key={p} onPress={() => setProvider(p)} style={[styles.provider, provider === p && styles.providerSelected]}>
                <View style={[styles.providerDot, { backgroundColor: p === 'MTN MoMo' ? '#FFCC00' : '#E52B35' }]} />
                <Text style={[styles.providerText, provider === p && styles.providerTextSelected]}>{p}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.fieldLabel}>Phone number or merchant code</Text>
          <TextInput value={recipient} onChangeText={setRecipient} placeholder="07X XXX XXXX" placeholderTextColor="#A5A9B2" keyboardType="phone-pad" style={styles.input} />
          <Text style={styles.fieldLabel}>Amount</Text>
          <View style={styles.amountInputWrap}>
            <Text style={styles.currencyPrefix}>RWF</Text>
            <TextInput value={amount} onChangeText={setAmount} placeholder="0" placeholderTextColor="#A5A9B2" keyboardType="number-pad" style={styles.amountInput} />
          </View>
          <View style={styles.notice}><Text style={styles.noticeText}>You'll review the recipient and amount before any payment is authorized. Macal will never ask you to share your mobile-money PIN with an AI assistant.</Text></View>
          <Pressable onPress={submitSend} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}><Text style={styles.primaryButtonText}>Review transfer</Text></Pressable>
        </ScrollView>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
            <View style={styles.topLine}>
              <View>
                <Text style={styles.greeting}>Good afternoon</Text>
                <Text style={styles.topTitle}>Your money, in view.</Text>
              </View>
              <Pressable style={styles.avatar} onPress={() => setTab('Settings')}><Text style={styles.avatarText}>M</Text></Pressable>
            </View>

            {tab === 'Home' && (
              <>
                <View style={styles.balanceCard}>
                  <View style={styles.balanceTop}><Text style={styles.balanceCaption}>TOTAL TRACKED BALANCE</Text><View style={styles.livePill}><View style={styles.liveDot} /><Text style={styles.liveText}>Overview</Text></View></View>
                  <Text style={[styles.balanceValue, compact && styles.balanceValueCompact]}>{totalBalance}</Text>
                  <Text style={styles.balanceFootnote}>Your confirmed activity will appear here after you connect a supported source.</Text>
                  <View style={styles.balanceDivider} />
                  <View style={styles.networkBalances}>
                    <View style={styles.networkBalance}><View style={styles.networkName}><View style={[styles.networkDot, { backgroundColor: '#FFCC00' }]} /><Text style={styles.networkLabel}>MTN MoMo</Text></View><Text style={styles.networkAmount}>Not connected</Text></View>
                    <View style={styles.networkBalance}><View style={styles.networkName}><View style={[styles.networkDot, { backgroundColor: '#E52B35' }]} /><Text style={styles.networkLabel}>Airtel Money</Text></View><Text style={styles.networkAmount}>Not connected</Text></View>
                  </View>
                </View>

                <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Quick actions</Text><Text style={styles.sectionHint}>YOUR MONEY, ONE PLACE</Text></View>
                <View style={styles.actionsGrid}>
                  <Action label="Send" icon="↗" onPress={startSend} />
                  <Action label="Buy airtime" icon="＋" onPress={() => Alert.alert('Coming next', 'Airtime purchase flow is in the next build stage.')} />
                  <Action label="Pay bill" icon="▤" onPress={() => Alert.alert('Coming next', 'Bill payments are in the next build stage.')} />
                  <Action label="Request" icon="↓" onPress={() => Alert.alert('Coming next', 'Payment requests are in the next build stage.')} />
                </View>

                <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Recent activity</Text><Pressable onPress={() => setTab('Activity')}><Text style={styles.linkText}>See all</Text></Pressable></View>
                <View style={styles.transactionCard}>{sampleTransactions.length ? sampleTransactions.map((item) => <TransactionRow key={item.id} item={item} />) : <View style={{ paddingVertical: 22, alignItems: 'center' }}><Text style={styles.settingText}>No transactions yet</Text><Text style={styles.deviceMeta}>Import supported transaction confirmations in Settings to build your activity history.</Text></View>}</View>
                <View style={styles.tipCard}><View style={styles.tipIcon}><Text style={styles.tipIconText}>✦</Text></View><View style={{ flex: 1 }}><Text style={styles.tipTitle}>Know where your money goes</Text><Text style={styles.tipText}>Your spending insights will become more useful as Macal records confirmed transactions.</Text></View></View>
              </>
            )}

            {tab === 'Activity' && (
              <>
                <Text style={styles.eyebrow}>YOUR RECORDS</Text><Text style={styles.heroHeading}>Activity</Text><Text style={styles.helper}>A clearer view of money coming in and going out.</Text>
                <View style={styles.transactionCard}>{sampleTransactions.map((item) => <TransactionRow key={item.id} item={item} />)}</View>
                <Text style={styles.disclaimer}>No transactions have been imported yet. Scan supported provider confirmations in Settings to start building your private activity history.</Text>
              </>
            )}

            {tab === 'Insights' && (
              <>
                <Text style={styles.eyebrow}>MONEY PATTERNS</Text><Text style={styles.heroHeading}>Your insights</Text><Text style={styles.helper}>Understand your activity without digging through messages.</Text>
                <View style={styles.insightCard}><Text style={styles.insightLabel}>THIS MONTH · SAMPLE</Text><Text style={styles.insightAmount}>No data yet</Text><Text style={styles.insightCaption}>Your spending summary will appear after transactions are imported.</Text><View style={styles.progressTrack}><View style={[styles.progressFill, { width: '0%' }]} /></View><Text style={styles.insightFoot}>Categories and trends will be calculated from confirmed transaction records.</Text></View>
                <View style={styles.tipCard}><Text style={styles.tipIconText}>✦</Text><View style={{ flex: 1 }}><Text style={styles.tipTitle}>Incoming money</Text><Text style={styles.tipText}>Macal will help identify who sent you money from supported provider confirmations.</Text></View></View>
              </>
            )}

            {tab === 'Settings' && (
              <>
                <Text style={styles.eyebrow}>PREFERENCES</Text><Text style={styles.heroHeading}>Settings</Text><Text style={styles.helper}>Manage your app and mobile-money connections.</Text>
                <View style={styles.deviceCard}>
                  <Text style={styles.settingText}>Device compatibility</Text>
                  <Text style={styles.deviceMeta}>
                    {deviceProfile
                      ? `${deviceProfile.manufacturer} ${deviceProfile.model} · Android ${deviceProfile.androidVersion} (API ${deviceProfile.apiLevel})`
                      : 'Native device information will appear in a Macal development build.'}
                  </Text>
                  <Text style={styles.deviceMeta}>
                    {deviceProfile?.hasTelephony ? 'Telephony hardware detected' : 'Telephony capability not yet confirmed'}
                  </Text>
                  <Pressable onPress={checkSimSubscriptions} style={styles.secondaryButton}>
                    <Text style={styles.secondaryButtonText}>Detect my SIM cards</Text>
                  </Pressable>
                  <Text style={styles.deviceMeta}>{simCheckMessage}</Text>
                  {simSubscriptions.map((sim) => (
                    <View key={sim.subscriptionId} style={styles.simRow}>
                      <View style={styles.networkDot} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.settingText}>{sim.carrierName}</Text>
                        <Text style={styles.deviceMeta}>{sim.displayName} · SIM slot {sim.simSlotIndex + 1}</Text>
                      </View>
                    </View>
                  ))}
                </View>
                <SmsIntegrationPanel />
                {['Mobile-money networks', 'Privacy and permissions', 'Notifications', 'Appearance', 'About Macal'].map((item) => <View key={item} style={styles.settingRow}><Text style={styles.settingText}>{item}</Text><Text style={styles.settingChevron}>›</Text></View>)}
                <View style={styles.notice}><Text style={styles.noticeText}>Macal is currently a development prototype. No real payments are made from these screens.</Text></View>
              </>
            )}
          </ScrollView>
          <View style={styles.tabBar}>
            {(['Home', 'Activity', 'Insights', 'Settings'] as Tab[]).map((item) => (
              <Pressable key={item} onPress={() => setTab(item)} style={styles.tabItem}>
                <Text style={[styles.tabIcon, tab === item && styles.tabActive]}>{({ Home: '⌂', Activity: '◷', Insights: '▥', Settings: '⚙' })[item]}</Text>
                <Text style={[styles.tabLabel, tab === item && styles.tabActive]}>{item}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.paper },
  page: { paddingHorizontal: 22, paddingTop: 18, paddingBottom: 30, width: '100%', maxWidth: 560, alignSelf: 'center' },
  topLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  greeting: { fontSize: 13, color: COLORS.muted, fontWeight: '500', marginBottom: 5 },
  topTitle: { fontSize: 21, color: COLORS.ink, fontWeight: '800', letterSpacing: -0.6 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.blueSoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: COLORS.blue, fontSize: 16, fontWeight: '800' },
  balanceCard: { backgroundColor: COLORS.ink, borderRadius: 25, padding: 22, marginBottom: 27 },
  balanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceCaption: { color: '#B8BBC4', fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#292C34', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#75C79C' },
  liveText: { color: '#D8D9DE', fontSize: 10, fontWeight: '600' },
  balanceValue: { color: COLORS.white, fontSize: 32, fontWeight: '800', letterSpacing: -1.2, marginTop: 19 },
  balanceValueCompact: { fontSize: 27 },
  balanceFootnote: { color: '#A5A8B1', fontSize: 11, marginTop: 7 },
  balanceDivider: { height: 1, backgroundColor: '#343740', marginVertical: 20 },
  networkBalances: { flexDirection: 'row', gap: 14 },
  networkBalance: { flex: 1 },
  networkName: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  networkDot: { width: 7, height: 7, borderRadius: 4 },
  networkLabel: { color: '#B8BBC4', fontSize: 10 },
  networkAmount: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, marginTop: 4 },
  sectionTitle: { color: COLORS.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.3 },
  sectionHint: { color: COLORS.muted, fontSize: 9, fontWeight: '700', letterSpacing: 0.7 },
  actionsGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 28 },
  action: { flex: 1, alignItems: 'center', gap: 8 },
  actionIcon: { width: 58, height: 58, borderRadius: 19, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.line },
  actionIconText: { fontSize: 23, color: COLORS.blue, fontWeight: '700' },
  actionLabel: { fontSize: 10, color: COLORS.ink, fontWeight: '700', textAlign: 'center' },
  pressed: { opacity: 0.72, transform: [{ scale: 0.98 }] },
  linkText: { color: COLORS.blue, fontSize: 12, fontWeight: '700' },
  transactionCard: { backgroundColor: COLORS.white, borderRadius: 20, paddingHorizontal: 15, borderWidth: 1, borderColor: COLORS.line, marginBottom: 20 },
  transactionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F0F1F4', gap: 10 },
  transactionMark: { width: 38, height: 38, borderRadius: 14, backgroundColor: COLORS.paper, alignItems: 'center', justifyContent: 'center' },
  transactionMarkText: { color: COLORS.ink, fontSize: 13, fontWeight: '800' },
  transactionCopy: { flex: 1, minWidth: 0 },
  transactionTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '700' },
  transactionSubtitle: { color: COLORS.muted, fontSize: 9, marginTop: 5 },
  transactionAmount: { color: COLORS.ink, fontSize: 10, fontWeight: '800', flexShrink: 0 },
  positiveAmount: { color: COLORS.green },
  tipCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: COLORS.blueSoft, borderRadius: 18, marginTop: 1, marginBottom: 20 },
  tipIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center' },
  tipIconText: { color: COLORS.blue, fontSize: 18, fontWeight: '700' },
  tipTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '800', marginBottom: 4 },
  tipText: { color: '#5E6474', fontSize: 10, lineHeight: 15 },
  tabBar: { flexDirection: 'row', backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.line, paddingTop: 9, paddingBottom: 12, paddingHorizontal: 12 },
  tabItem: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 3 },
  tabIcon: { fontSize: 19, color: '#9A9EAA' },
  tabLabel: { fontSize: 9, color: '#9A9EAA', fontWeight: '600' },
  tabActive: { color: COLORS.blue, fontWeight: '800' },
  eyebrow: { color: COLORS.blue, fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginBottom: 10 },
  heroHeading: { color: COLORS.ink, fontSize: 32, lineHeight: 37, fontWeight: '800', letterSpacing: -1, marginBottom: 9 },
  helper: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginBottom: 24 },
  backButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.line },
  backText: { color: COLORS.ink, fontSize: 28, lineHeight: 30 },
  providerRow: { flexDirection: 'row', gap: 10, marginBottom: 27 },
  provider: { flex: 1, minHeight: 54, borderRadius: 15, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  providerSelected: { borderColor: COLORS.blue, backgroundColor: COLORS.blueSoft },
  providerDot: { width: 9, height: 9, borderRadius: 5 },
  providerText: { color: COLORS.muted, fontSize: 11, fontWeight: '700' },
  providerTextSelected: { color: COLORS.blue },
  fieldLabel: { color: COLORS.ink, fontSize: 12, fontWeight: '800', marginBottom: 9, marginTop: 4 },
  input: { backgroundColor: COLORS.white, borderRadius: 15, borderWidth: 1, borderColor: COLORS.line, minHeight: 55, paddingHorizontal: 16, color: COLORS.ink, fontSize: 15, marginBottom: 20 },
  amountInputWrap: { backgroundColor: COLORS.white, borderRadius: 15, borderWidth: 1, borderColor: COLORS.line, minHeight: 65, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  currencyPrefix: { color: COLORS.muted, fontSize: 13, fontWeight: '800', marginRight: 12 },
  amountInput: { flex: 1, color: COLORS.ink, fontSize: 24, fontWeight: '800', paddingVertical: 10 },
  notice: { backgroundColor: '#FFF7EF', borderRadius: 15, padding: 14, marginBottom: 20 },
  noticeText: { color: '#79583F', fontSize: 10, lineHeight: 16 },
  primaryButton: { backgroundColor: COLORS.blue, borderRadius: 16, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  primaryButtonText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  disclaimer: { color: COLORS.muted, fontSize: 11, lineHeight: 17, marginTop: 2 },
  insightCard: { backgroundColor: COLORS.white, borderRadius: 22, borderWidth: 1, borderColor: COLORS.line, padding: 20, marginBottom: 18 },
  insightLabel: { color: COLORS.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  insightAmount: { color: COLORS.ink, fontSize: 29, fontWeight: '800', marginTop: 16 },
  insightCaption: { color: COLORS.muted, fontSize: 11, marginTop: 4 },
  progressTrack: { height: 8, borderRadius: 8, backgroundColor: COLORS.paper, marginTop: 22, overflow: 'hidden' },
  progressFill: { width: '64%', height: 8, borderRadius: 8, backgroundColor: COLORS.blue },
  insightFoot: { color: COLORS.muted, fontSize: 10, lineHeight: 15, marginTop: 12 },
  deviceCard: { backgroundColor: COLORS.white, borderRadius: 20, borderWidth: 1, borderColor: COLORS.line, padding: 16, marginBottom: 18 },
  deviceMeta: { color: COLORS.muted, fontSize: 11, lineHeight: 17, marginTop: 6 },
  secondaryButton: { minHeight: 46, borderRadius: 14, backgroundColor: COLORS.blueSoft, alignItems: 'center', justifyContent: 'center', marginTop: 14, paddingHorizontal: 14 },
  secondaryButtonText: { color: COLORS.blue, fontSize: 12, fontWeight: '800' },
  simRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 13, marginTop: 10, borderTopWidth: 1, borderTopColor: COLORS.line },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  settingText: { color: COLORS.ink, fontSize: 13, fontWeight: '600' },
  settingChevron: { color: COLORS.muted, fontSize: 23 },
});