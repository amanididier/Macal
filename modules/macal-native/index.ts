import { EventEmitter, requireNativeModule } from 'expo-modules-core';

export type MacalDeviceProfile = {
  manufacturer: string;
  model: string;
  androidVersion: string;
  apiLevel: number;
  hasTelephony: boolean;
};

export type MacalSimSubscription = {
  carrierName: string;
  displayName: string;
  simSlotIndex: number;
  countryIso: string;
  subscriptionId: number;
};

export type MacalSimResult = {
  permissionGranted: boolean;
  subscriptions: MacalSimSubscription[];
};

export type MacalSmsMessage = {
  id: number;
  address: string;
  body: string;
  date: number;
  dateSent: number;
  read: boolean;
  threadId: number;
  type: number;
};

export type MacalSmsInboxResult = {
  count: number;
  messages: MacalSmsMessage[];
};

type MacalNativeModuleType = {
  getDeviceProfile(): MacalDeviceProfile;
  getSimSubscriptions(): MacalSimResult;
  getInboxMessagesAsync(limit: number): Promise<MacalSmsInboxResult>;
  startSmsReceiver(): { started: boolean; alreadyRunning: boolean };
  stopSmsReceiver(): { stopped: boolean };
  openUssdDialer(dialString: string): { started: boolean; mode: 'ACTION_DIAL' };
  callUssd(dialString: string, subscriptionId: number): { started: boolean; mode: 'ACTION_CALL' | 'TelecomManager.placeCall'; simSelected: boolean };
};

const MacalNative = requireNativeModule<MacalNativeModuleType>('MacalNative');
const emitter = new EventEmitter(MacalNative as any) as EventEmitter<{
  onSmsReceived: (message: MacalSmsMessage) => void;
}>;

export function addSmsReceivedListener(
  listener: (message: MacalSmsMessage) => void,
) {
  return emitter.addListener('onSmsReceived', listener);
}

export default MacalNative;
