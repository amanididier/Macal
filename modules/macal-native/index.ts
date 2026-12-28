import { requireNativeModule } from 'expo-modules-core';

export type MacalDeviceProfile = {
  manufacturer: string;
  model: string;
  androidVersion: string;
  apiLevel: number;
  hasTelephony: boolean;
};

type MacalNativeModuleType = {
  getDeviceProfile(): MacalDeviceProfile;
};

export default requireNativeModule<MacalNativeModuleType>('MacalNative');