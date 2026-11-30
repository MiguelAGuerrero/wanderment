import { NewWizard } from '@/components/go/Composer';

/**
 * P-118: New — the wizard's first screen ("What do you want to do?", the five starts, Start from scratch). `?from=routines`:
 * opened from My routines (its ways out go back there); `?start=<key>`: a library template's Copy…, on that start.
 */
export default function GoNew() {
  return <NewWizard />;
}
