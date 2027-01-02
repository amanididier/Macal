import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MacalNative from './modules/macal-native';

type Provider = 'MTN MoMo' | 'Airtel Money';
export type PaymentFlow = 'send' | 'airtime' | 'merchant';

type Props = {
  initialFlow: PaymentFlow;
  onBack: () => void;
};

const BLUE = '#0014FF';
const INK = '#111318';
const MUTED = '#777D89';
const LINE = '#E9EAF0';

const FLOW_COPY: Record<PaymentFlow, { title: string; eyebrow: string; description: string; recipientLabel: string; recipientPlaceholder: string; button: string }> = {
  send: {
    title: 'Send to a person',
    eyebrow: 'PERSONAL TRANSFER',
    description: 'Prepare your transfer, review the details, then continue in your mobile-money USSD menu.',
    recipientLabel: 'Recipient phone number',
    recipientPlaceholder: '07X XXX XXXX or +2507XXXXXXXX',
    button: 'Review transfer',
  },
  airtime: {
    title: 'Buy airtime',
    eyebrow: 'AIRTIME TOP-UP',
    description: 'Choose the wallet SIM and the phone number receiving airtime. The operator menu will complete the purchase.',
    recipientLabel: 'Airtime recipient number',
    recipientPlaceholder: 'Leave blank to use your own number',
    button: 'Review airtime',
  },
  merchant: {
    title: 'Pay a merchant',
    eyebrow: 'MERCHANT PAYMENT',
    description: 'Enter the merchant code and amount. Check the merchant name shown by your operator before authorizing.',
    recipientLabel: 'Merchant code',
    recipientPlaceholder: 'Enter merchant code',
    button: 'Review merchant payment',
  },
};

function isValidRwandaPhone(value: string) {
  const normalized = value.replace(/[\s()-]/g, '');
  return /^(?:\+?2507\d{8}|07\d{8})$/.test(normalized);
}

export default function PaymentHub({ initialFlow, onBack }: Props) {
  const [flow, setFlow] = useState<PaymentFlow>(initialFlow);
  const [wallet, setWallet] = useState<Provider>('MTN MoMo');
  const [airtimeNetwork, setAirtimeNetwork] = useState<Provider>('MTN MoMo');
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [merchantCode, setMerchantCode] = useState('');
  const [status, setStatus] = useState('No payment has been started.');
  const copy = FLOW_COPY[flow];

  const numericAmount = useMemo(() => Number(amount.replace(/,/g, '').trim()), [amount]);

  const selectFlow = (next: PaymentFlow) => {
    setFlow(next);
    setRecipient('');
    setAmount('');
    setMerchantCode('');
    setStatus('No payment has been started.');
  };

  const continueToOperator = () => {
    const cleanAmount = amount.replace(/,/g, '').trim();
    if (!/^\d+$/.test(cleanAmount) || Number(cleanAmount) <= 0) {
      Alert.alert('Check the amount', 'Enter a whole-number amount greater than zero in RWF.');
      return;
    }
    if (flow === 'send' && !isValidRwandaPhone(recipient)) {
      Alert.alert('Check the phone number', 'Enter a valid Rwanda mobile number, such as 0781234567 or +250781234567.');
      return;
    }
    if (flow === 'airtime' && recipient.trim() && !isValidRwandaPhone(recipient)) {
      Alert.alert('Check the phone number', 'Enter a valid Rwanda mobile number or leave it blank to buy airtime for yourself.');
      return;
    }
    if (flow === 'merchant' && !/^\d{3,15}$/.test(merchantCode.trim())) {
      Alert.alert('Check the merchant code', 'Enter a merchant code containing 3 to 15 digits.');
      return;
    }

    const recipientLine = flow === 'merchant'
      ? `Merchant code: ${merchantCode.trim()}`
      : flow === 'airtime'
        ? `Airtime network: ${airtimeNetwork}\nRecipient: ${recipient.trim() || 'Your own number'}`
        : `Recipient: ${recipient.trim()}`;
    const summary = `Wallet: ${wallet}\n${recipientLine}\nAmount: RWF ${Number(cleanAmount).toLocaleString()}\n\nMacal will open your phone dialler. You must check the operator menu and authorize the payment yourself. Do not share your PIN with Macal.`;

    Alert.alert(
      'Review before continuing',
      summary,
      [
        { text: 'Edit details', style: 'cancel' },
        {
          text: 'Open operator menu',
          onPress: () => {
            // Rwanda operator guidance: *182# opens the MoMo/Airtel Money menu.
            // Airtel's published merchant shortcut is *182*8*1#.
            // We deliberately do not guess multi-step templates or embed a PIN.
            const dialString = flow === 'merchant' && wallet === 'Airtel Money'
              ? '*182*8*1#'
              : '*182#';
            try {
              MacalNative.openUssdDialer(dialString);
              setStatus(`Opened ${dialString}. Finish the steps in your operator menu and wait for the provider confirmation SMS. Macal has not sent or confirmed a payment.`);
            } catch (error) {
              setStatus(error instanceof Error ? error.message : 'Could not open the phone dialler. Check that this device has an active SIM.');
              Alert.alert('Could not open USSD', 'Check that a SIM is active and try again.');
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <View style={styles.topLine}>
        <Pressable onPress={onBack} style={styles.backButton}><Text style={styles.backText}>‹</Text></Pressable>
        <Text style={styles.topTitle}>Payments</Text>
        <View style={{ width: 42 }} />
      </View>

      <Text style={styles.eyebrow}>MACAL PAYMENTS</Text>
      <Text style={styles.heading}>{copy.title}</Text>
      <Text style={styles.description}>{copy.description}</Text>

      <View style={styles.flowRow}>
        {([
          ['send', 'Person'],
          ['airtime', 'Airtime'],
          ['merchant', 'Merchant'],
        ] as [PaymentFlow, string][]).map(([key, label]) => (
          <Pressable key={key} onPress={() => selectFlow(key)} style={[styles.flowButton, flow === key && styles.flowButtonActive]}>
            <Text style={[styles.flowButtonText, flow === key && styles.flowButtonTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Pay from</Text>
      <View style={styles.providerRow}>
        {(['MTN MoMo', 'Airtel Money'] as Provider[]).map((item) => (
          <Pressable key={item} onPress={() => setWallet(item)} style={[styles.providerButton, wallet === item && styles.providerSelected]}>
            <View style={[styles.dot, { backgroundColor: item === 'MTN MoMo' ? '#FFCC00' : '#E52B35' }]} />
            <Text style={[styles.providerText, wallet === item && styles.providerTextActive]}>{item}</Text>
          </Pressable>
        ))}
      </View>

      {flow === 'airtime' && (
        <>
          <Text style={styles.label}>Airtime network</Text>
          <View style={styles.providerRow}>
            {(['MTN MoMo', 'Airtel Money'] as Provider[]).map((item) => (
              <Pressable key={item} onPress={() => setAirtimeNetwork(item)} style={[styles.providerButton, airtimeNetwork === item && styles.providerSelected]}>
                <View style={[styles.dot, { backgroundColor: item === 'MTN MoMo' ? '#FFCC00' : '#E52B35' }]} />
                <Text style={[styles.providerText, airtimeNetwork === item && styles.providerTextActive]}>{item.replace(' Money', '')}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}

      <Text style={styles.label}>{copy.recipientLabel}</Text>
      {flow === 'merchant' ? (
        <TextInput value={merchantCode} onChangeText={setMerchantCode} placeholder={copy.recipientPlaceholder} placeholderTextColor="#A5A9B2" keyboardType="number-pad" style={styles.input} />
      ) : (
        <TextInput value={recipient} onChangeText={setRecipient} placeholder={copy.recipientPlaceholder} placeholderTextColor="#A5A9B2" keyboardType="phone-pad" style={styles.input} />
      )}

      <Text style={styles.label}>Amount</Text>
      <View style={styles.amountWrap}>
        <Text style={styles.currency}>RWF</Text>
        <TextInput value={amount} onChangeText={setAmount} placeholder="0" placeholderTextColor="#A5A9B2" keyboardType="number-pad" style={styles.amountInput} />
      </View>
      {Number.isFinite(numericAmount) && numericAmount > 0 && (
        <Text style={styles.amountHint}>RWF {numericAmount.toLocaleString()}</Text>
      )}

      <View style={styles.notice}>
        <Text style={styles.noticeTitle}>Your payment stays under your control</Text>
        <Text style={styles.noticeText}>Macal opens the operator's USSD menu. Check the recipient, merchant name, amount and fees on your phone. Enter your PIN only in the operator's secure USSD prompt.</Text>
      </View>

      <Pressable onPress={continueToOperator} style={({ pressed }) => [styles.primaryButton, pressed && { opacity: 0.75 }]}>
        <Text style={styles.primaryText}>{copy.button}</Text>
      </Pressable>
      <Text style={styles.status}>{status}</Text>
      <Text style={styles.disclaimer}>Opening USSD does not mean a payment succeeded. Macal will only record a transaction after reliable provider confirmation. Keep the operator's confirmation message.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 22, paddingTop: 18, paddingBottom: 40, width: '100%', maxWidth: 560, alignSelf: 'center' },
  topLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  backButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: LINE },
  backText: { color: INK, fontSize: 28, lineHeight: 30 },
  topTitle: { color: INK, fontSize: 17, fontWeight: '800' },
  eyebrow: { color: BLUE, fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginBottom: 10 },
  heading: { color: INK, fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8, marginBottom: 9 },
  description: { color: MUTED, fontSize: 12, lineHeight: 19, marginBottom: 20 },
  flowRow: { flexDirection: 'row', gap: 7, marginBottom: 22 },
  flowButton: { flex: 1, borderRadius: 13, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: LINE },
  flowButtonActive: { backgroundColor: '#EEF0FF', borderColor: BLUE },
  flowButtonText: { color: MUTED, fontSize: 11, fontWeight: '700' },
  flowButtonTextActive: { color: BLUE },
  label: { color: INK, fontSize: 12, fontWeight: '800', marginBottom: 9, marginTop: 4 },
  providerRow: { flexDirection: 'row', gap: 9, marginBottom: 18 },
  providerButton: { flex: 1, minHeight: 50, borderRadius: 14, borderWidth: 1, borderColor: LINE, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7 },
  providerSelected: { borderColor: BLUE, backgroundColor: '#EEF0FF' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  providerText: { color: MUTED, fontSize: 10, fontWeight: '700' },
  providerTextActive: { color: BLUE },
  input: { backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: LINE, minHeight: 54, paddingHorizontal: 15, color: INK, fontSize: 14, marginBottom: 19 },
  amountWrap: { backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: LINE, minHeight: 62, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  currency: { color: MUTED, fontSize: 13, fontWeight: '800', marginRight: 12 },
  amountInput: { flex: 1, color: INK, fontSize: 23, fontWeight: '800', paddingVertical: 10 },
  amountHint: { color: MUTED, fontSize: 10, marginBottom: 16, marginTop: 5 },
  notice: { backgroundColor: '#FFF7EF', borderRadius: 15, padding: 14, marginTop: 20, marginBottom: 18 },
  noticeTitle: { color: '#79583F', fontSize: 11, fontWeight: '800', marginBottom: 5 },
  noticeText: { color: '#79583F', fontSize: 10, lineHeight: 16 },
  primaryButton: { backgroundColor: BLUE, borderRadius: 16, minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  status: { color: MUTED, fontSize: 10, lineHeight: 16, marginTop: 13 },
  disclaimer: { color: MUTED, fontSize: 9, lineHeight: 15, marginTop: 12 },
});
