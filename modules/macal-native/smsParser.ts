import type { MacalSmsMessage } from './index';

export type MobileMoneyProvider = 'MTN MoMo' | 'Airtel Money' | 'Unknown';
export type TransactionDirection = 'incoming' | 'outgoing' | 'unknown';
export type TransactionKind =
  | 'transfer'
  | 'payment'
  | 'deposit'
  | 'withdrawal'
  | 'airtime'
  | 'bundle'
  | 'unknown';

export type ParsedSmsTransaction = {
  provider: MobileMoneyProvider;
  direction: TransactionDirection;
  kind: TransactionKind;
  amount?: number;
  fee?: number;
  balance?: number;
  counterparty?: string;
  transactionId?: string;
  confidence: 'high' | 'medium' | 'low';
  rawSms: string;
  senderAddress: string;
  receivedAt: number;
};

function amountValue(value?: string) {
  if (!value) return undefined;
  const amount = Number(value.replace(/,/g, ''));
  return Number.isFinite(amount) ? amount : undefined;
}

function cleanParty(value?: string) {
  return value?.replace(/[.\s]+$/, '').trim() || undefined;
}

function providerFromSender(sender: string): MobileMoneyProvider {
  if (/airtel/i.test(sender)) return 'Airtel Money';
  if (/(mtn|momo)/i.test(sender)) return 'MTN MoMo';
  return 'Unknown';
}

/**
 * Independent, conservative parser based on message-shape patterns observed
 * in the eBara application bundle. It does not assume every carrier uses the
 * same wording. Unmatched messages remain unclassified for user review.
 */
export function parseMobileMoneySms(
  message: MacalSmsMessage,
): ParsedSmsTransaction | null {
  const body = message.body.replace(/\s+/g, ' ').trim();
  if (!body) return null;

  let direction: TransactionDirection = 'unknown';
  let kind: TransactionKind = 'unknown';
  let amount: number | undefined;
  let counterparty: string | undefined;
  let confidence: ParsedSmsTransaction['confidence'] = 'medium';
  let match: RegExpMatchArray | null = null;

  const patterns: Array<{
    regex: RegExp;
    direction: TransactionDirection;
    kind: TransactionKind;
    partyGroup?: number;
  }> = [
    {
      regex: /(?:you have received|received)\s+([\d,]+)\s*RWF\s+from\s+(.+?)(?:\s*(?:\([*\d+]+\))?\s*(?:at|on)\b|[.]|$)/i,
      direction: 'incoming',
      kind: 'transfer',
      partyGroup: 2,
    },
    {
      regex: /(?:transfer(?:red)?|sent)\s+([\d,]+)\s*RWF\s+(?:to|for)\s+(.+?)(?:\s+(?:was|has been|at|on)\b|[.]|$)/i,
      direction: 'outgoing',
      kind: 'transfer',
      partyGroup: 2,
    },
    {
      regex: /(?:your payment of|payment of)\s*([\d,]+)\s*RWF\s+to\s+(.+?)(?:\s+(?:was completed|has been completed|at|on)\b|[.]|$)/i,
      direction: 'outgoing',
      kind: 'payment',
      partyGroup: 2,
    },
    {
      regex: /transaction of\s+([\d,]+)\s*RWF\s+by\s+(.+?)\s+was completed\b/i,
      direction: 'outgoing',
      kind: 'payment',
      partyGroup: 2,
    },
    {
      regex: /(?:withdrawn|cash.?out|cash.?withdrawal|you withdrew)\s+([\d,]+)\s*RWF/i,
      direction: 'outgoing',
      kind: 'withdrawal',
    },
    {
      regex: /(?:deposit|cash deposit)\s+(?:of\s+)?([\d,]+)\s*RWF(?:\s+from\s+(.+?))?(?:\s+(?:was|at|on)\b|[.]|$)/i,
      direction: 'incoming',
      kind: 'deposit',
      partyGroup: 2,
    },
    {
      regex: /you have deposited\s+RWF\s*([\d,]+)\s+into\s+Mokash\s+from your Mobile Money Account/i,
      direction: 'outgoing',
      kind: 'deposit',
    },
    {
      regex: /(?:airtime|bundle|internet bundle|voice bundle).+?([\d,]+)\s*RWF/i,
      direction: 'outgoing',
      kind: 'airtime',
    },
    {
      regex: /you have cashed in\s+([\d,]+)\s*RWF\s+to\s+(.+?)\s+at\b/i,
      direction: 'incoming',
      kind: 'deposit',
      partyGroup: 2,
    },
  ];

  for (const pattern of patterns) {
    match = body.match(pattern.regex);
    if (!match) continue;
    direction = pattern.direction;
    kind = pattern.kind;
    amount = amountValue(match[1]);
    counterparty = pattern.partyGroup ? cleanParty(match[pattern.partyGroup]) : undefined;
    confidence = amount !== undefined ? 'high' : 'low';
    break;
  }

  if (amount === undefined) {
    const genericAmount = body.match(/(?:RWF\s*([\d,]+)|([\d,]+)\s*RWF)/i);
    amount = amountValue(genericAmount?.[1] ?? genericAmount?.[2]);
  }

  if (kind === 'unknown' && amount === undefined) return null;
  if (kind === 'unknown') confidence = 'low';

  const feeMatch = body.match(/(?:fee|charges?)[:\s]+([\d,]+)\s*RWF/i);
  const balanceMatch = body.match(/(?:account\s+balance|new\s+balance|balance)[:\s]+(?:RWF\s*)?([\d,]+)/i);
  const idMatch = body.match(/(?:TXID|transaction\s*(?:ID|number)|reference|ref)\s*[:#]?\s*([A-Z0-9-]{5,})/i);

  return {
    provider: providerFromSender(message.address),
    direction,
    kind,
    amount,
    fee: amountValue(feeMatch?.[1]),
    balance: amountValue(balanceMatch?.[1]),
    counterparty,
    transactionId: idMatch?.[1],
    confidence,
    rawSms: body,
    senderAddress: message.address,
    receivedAt: message.date,
  };
}
