import MacalNative from './index';

export type UssdFieldName = 'recipient' | 'amount' | 'merchantCode' | 'reference';

export type UssdFieldValues = Partial<Record<UssdFieldName, string | number>>;

/**
 * Fills a verified operator-provided USSD template.
 * Templates are intentionally kept separate from code: do not add a carrier
 * template until its exact sequence has been verified on a test SIM.
 */
export function buildUssdDialString(
  template: string,
  values: UssdFieldValues,
): string {
  const rendered = template.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g, (_match, key: string) => {
    if (!['recipient', 'amount', 'merchantCode', 'reference'].includes(key)) {
      throw new Error(`Unsupported USSD field: ${key}`);
    }
    const value = values[key as UssdFieldName];
    if (value === undefined || value === null || String(value).trim() === '') {
      throw new Error(`Missing USSD field: ${key}`);
    }
    const text = String(value).trim();
    if (!/^\d+$/.test(text)) {
      throw new Error(`USSD field ${key} must contain digits only`);
    }
    return text;
  });

  if (/[{}]/.test(rendered)) {
    throw new Error('The USSD template contains an unresolved field.');
  }
  if (rendered.length > 64 || !/^\*[0-9*#]+#$/.test(rendered)) {
    throw new Error('The rendered value is not a valid USSD shortcut string.');
  }
  return rendered;
}

export function openUssdShortcut(template: string, values: UssdFieldValues) {
  return MacalNative.openUssdDialer(buildUssdDialString(template, values));
}

/**
 * Starts a USSD request using Android ACTION_CALL.
 * Call this only after showing the provider, recipient and amount for explicit
 * user confirmation. It never inserts or handles a mobile-money PIN.
 */
export function callUssdShortcut(
  template: string,
  values: UssdFieldValues,
  subscriptionId?: number,
) {
  return MacalNative.callUssd(
    buildUssdDialString(template, values),
    subscriptionId ?? -1,
  );
}
