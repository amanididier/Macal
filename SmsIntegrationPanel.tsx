import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MacalNative, {
  addSmsReceivedListener,
  type MacalSmsMessage,
} from './modules/macal-native';
import { parseMobileMoneySms } from './modules/macal-native/smsParser';

const INK = '#111318';
const MUTED = '#777D89';
const BLUE = '#0014FF';
const LINE = '#E9EAF0';

function isPotentialMoneyMessage(message: MacalSmsMessage) {
  const text = `${message.address} ${message.body}`.toLowerCase();
  const providerMention = /(mtn|airtel|momo|mobile money|mobilemoney)/i.test(text);
  const transactionMention = /(transaction|transfer|payment|received|sent|merchant|cash out|cash-in|deposit|withdraw)/i.test(text);
  const currencyMention = /(rwf|frw|r\s?\d[\d,.]*)/i.test(message.body);
  return providerMention || (transactionMention && currencyMention);
}

function providerName(message: MacalSmsMessage) {
  const text = `${message.address} ${message.body}`;
  if (/airtel/i.test(text)) return 'Airtel Money';
  if (/(mtn|momo)/i.test(text)) return 'MTN MoMo';
  return 'Possible transaction message';
}

export default function SmsIntegrationPanel() {
  const [messages, setMessages] = useState<MacalSmsMessage[]>([]);
  const [status, setStatus] = useState('SMS access has not been checked.');
  const [monitoring, setMonitoring] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const subscription = addSmsReceivedListener((message) => {
      setMessages((current) => [message, ...current].slice(0, 20));
      setStatus('A new SMS was received and processed locally on this device.');
    });
    return () => subscription.remove();
  }, []);

  const candidateCount = useMemo(
    () => messages.filter(isPotentialMoneyMessage).length,
    [messages],
  );

  type SmsPermission =
    | typeof PermissionsAndroid.PERMISSIONS.READ_SMS
    | typeof PermissionsAndroid.PERMISSIONS.RECEIVE_SMS;

  const requestSmsPermission = async (
    permission: SmsPermission,
    title: string,
    message: string,
  ) => {
    if (Platform.OS !== 'android') {
      setStatus('SMS integration is available on Android only.');
      return false;
    }
    const result = await PermissionsAndroid.request(permission, {
      title,
      message,
      buttonPositive: 'Allow',
      buttonNegative: 'Not now',
    });
    return result === PermissionsAndroid.RESULTS.GRANTED;
  };

  const importRecentMessages = async () => {
    setLoading(true);
    try {
      const granted = await requestSmsPermission(
        PermissionsAndroid.PERMISSIONS.READ_SMS,
        'Allow Macal to inspect transaction messages',
        'Macal reads your SMS inbox on this device to identify MTN and Airtel transaction confirmations. Messages are not uploaded.',
      );
      if (!granted) {
        setStatus('SMS inbox permission was not granted.');
        return;
      }
      const result = await MacalNative.getInboxMessagesAsync(250);
      const candidates = result.messages.filter(isPotentialMoneyMessage);
      setMessages(candidates.slice(0, 20));
      setStatus(`Checked ${result.count} inbox messages. Found ${candidates.length} possible mobile-money messages. Review them before importing any transaction.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not read the SMS inbox.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMonitoring = async () => {
    try {
      if (monitoring) {
        MacalNative.stopSmsReceiver();
        setMonitoring(false);
        setStatus('Incoming SMS monitoring stopped.');
        return;
      }
      const granted = await requestSmsPermission(
        PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
        'Allow Macal to detect new transaction messages',
        'Macal listens for incoming SMS while the app process is running so it can identify new MTN and Airtel confirmations.',
      );
      if (!granted) {
        setStatus('Incoming SMS permission was not granted.');
        return;
      }
      MacalNative.startSmsReceiver();
      setMonitoring(true);
      setStatus('Listening for incoming SMS while Macal is running.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not start SMS monitoring.');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headingRow}>
        <View style={styles.headingCopy}>
          <Text style={styles.title}>Transaction messages</Text>
          <Text style={styles.subtitle}>MTN MoMo · Airtel Money</Text>
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{candidateCount}</Text>
        </View>
      </View>

      <Text style={styles.description}>
        Read recent confirmations or listen for new SMS. Message inspection stays on this phone.
      </Text>

      <Pressable onPress={importRecentMessages} disabled={loading} style={styles.primaryButton}>
        {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Scan recent SMS inbox</Text>}
      </Pressable>
      <Pressable onPress={toggleMonitoring} style={styles.secondaryButton}>
        <Text style={styles.secondaryText}>{monitoring ? 'Stop incoming SMS listener' : 'Listen for new SMS'}</Text>
      </Pressable>

      <Text style={styles.status}>{status}</Text>

      {messages.slice(0, 5).map((item, index) => (
        <View key={`${item.id}-${item.date}-${index}`} style={styles.messageRow}>
          <View style={styles.messageTop}>
            <Text style={styles.provider}>{providerName(item)}</Text>
            <Text style={styles.date}>{item.date > 0 ? new Date(item.date).toLocaleDateString() : 'Just received'}</Text>
          </View>
          {(() => {
            const parsed = parseMobileMoneySms(item);
            return parsed ? (
              <Text style={styles.parsedLine}>
                {parsed.kind.toUpperCase()} · {parsed.amount !== undefined ? `RWF ${parsed.amount.toLocaleString()}` : 'Amount not found'}
                {parsed.counterparty ? ` · ${parsed.counterparty}` : ''}
                {parsed.confidence === 'low' ? ' · Needs review' : ''}
              </Text>
            ) : null;
          })()}
          <Text numberOfLines={3} style={styles.body}>{item.body}</Text>
          <Text style={styles.sender}>Sender: {item.address || 'Unknown'}</Text>
        </View>
      ))}

      <Text style={styles.disclaimer}>
        These are candidate messages, not verified transactions. We still need real MTN and Airtel message examples to build accurate amount, reference and recipient extraction rules.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: LINE,
    padding: 16,
    marginBottom: 18,
  },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headingCopy: { flex: 1 },
  title: { color: INK, fontSize: 14, fontWeight: '800' },
  subtitle: { color: MUTED, fontSize: 10, marginTop: 4 },
  countBadge: { minWidth: 32, height: 32, borderRadius: 16, backgroundColor: '#EEF0FF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  countText: { color: BLUE, fontSize: 12, fontWeight: '800' },
  description: { color: MUTED, fontSize: 11, lineHeight: 17, marginTop: 12, marginBottom: 14 },
  primaryButton: { minHeight: 46, borderRadius: 13, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  primaryText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  secondaryButton: { minHeight: 44, borderRadius: 13, backgroundColor: '#EEF0FF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, marginTop: 9 },
  secondaryText: { color: BLUE, fontSize: 11, fontWeight: '800' },
  status: { color: MUTED, fontSize: 10, lineHeight: 15, marginTop: 12 },
  messageRow: { borderTopWidth: 1, borderTopColor: LINE, paddingTop: 11, marginTop: 11 },
  messageTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  provider: { color: INK, fontSize: 10, fontWeight: '800', flex: 1 },
  date: { color: MUTED, fontSize: 9 },
  parsedLine: { color: BLUE, fontSize: 10, lineHeight: 15, fontWeight: '800', marginTop: 6 },
  body: { color: '#4C5260', fontSize: 10, lineHeight: 15, marginTop: 6 },
  sender: { color: MUTED, fontSize: 9, marginTop: 5 },
  disclaimer: { color: MUTED, fontSize: 9, lineHeight: 14, marginTop: 13 },
});
