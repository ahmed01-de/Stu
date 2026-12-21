import { firebaseEnabled } from '../firebaseConfig';
import type { Store } from './Store';

// يُحمّل Firebase فقط عند تعبئة الإعدادات
export const store: Store = firebaseEnabled
  ? require('./firebaseStore').firebaseStore
  : require('./localStore').localStore;

export * from './Store';
