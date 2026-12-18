import { useSyncExternalStore } from 'react';
import { getSnapshot, initStore, subscribe } from '@vytrons/services';

if (typeof window !== 'undefined') initStore();

export function useStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export * from '@vytrons/services';
export { toast } from './components/ui';
