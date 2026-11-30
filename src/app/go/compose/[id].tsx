import { useLocalSearchParams } from 'expo-router';

import { Composer } from '@/components/go/Composer';

/**
 * P-114 (B-19 slice 1), P-118: the wizard's questions (`?at=<n>`) and its review (`?at=review`) for a routine just made
 * from a start on New's first screen — one history entry per screen. Not remembered: opened any other way (a reload, a
 * link) it is the routine's Plan. `?from=routines`: opened from My routines (its way out goes back there).
 */
export default function GoCompose() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Composer routineId={String(id)} key={String(id)} />;
}
