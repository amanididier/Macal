import { requireNativeModule } from 'expo-modules-core';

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

type MacalNativeModuleType = {
  getDeviceProfile(): MacalDeviceProfile;
  getSimSubscriptions(): MacalSimResult;
};

export default requireNativeModule<MacalNativeModuleType>('MacalNative');
