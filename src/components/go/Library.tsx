/**
 * P-104 (B-17 journeys 1–3), P-105 (journey 4), P-106 (slice 3): the library's parts on screen.
 *
 * - `LibraryRowView`: a library row — one target: its name, then its one line on what it is for beside its signature
 *   (what it asks and hands back), wrapping whole. Spoken "<name>, <line>, <signature>, in the library" (or "yours");
 *   "Learn ▢" is spoken "Learn blank".
 * - `LibrarySheet`: the preview — P-118: a pushed page over the list (not Plan: no PLAN, no grips, menus or Add row),
 *   ← Back top-left. The steps as read-only rows; pinned lowest the one filled button — **Copy**, **Copy…** (a template:
 *   P-118, it goes through New's wizard on its start — was a sheet asking a name), **Open yours** (the person has it:
 *   nothing is copied) or, from Plan, **Copy and add**.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { libraryPreview, LibraryRow, PreviewRow } from '@/domain/library';

import { decorative } from '../a11y';
import { Mark } from './marks';
import { G, SP, TARGET } from './tokens';
import { Btn, Page, T, ViewRef } from './ui';
import { Gives } from './Values';

/** A library row's signature: "asks {material} · gives {faults}". */
export function librarySignature(r: Pick<LibraryRow, 'asks' | 'gives'>): string {
  const names = (ns: string[]) => ns.map((n) => `{${n}}`).join(', ');
  return [r.asks.length ? `asks ${names(r.asks)}` : '', r.gives.length ? `gives ${names(r.gives)}` : ''].filter(Boolean).join(' · ');
}

/** What a library row says: its name (a blank spoken "blank"), its line, its signature, and whose it is. */
export function librarySpoken(r: LibraryRow): string {
  return [r.spoken, r.for, librarySignature(r), r.yours ? 'yours' : 'in the library'].filter(Boolean).join(', ');
}

/** A name with its blank drawn ("Learn ▢"); the blank itself is not read (the row's spoken name says "blank"). */
export function LibraryName({ name, size = 18, testID }: { name: string; size?: number; testID?: string }) {
  const parts = name.split('▢');
  return (
    <T bold size={size} testID={testID}>
      {parts.map((p, i) => (
        <Text key={i}>
          {p}
          {i < parts.length - 1 && (
            <Text style={styles.blank} {...decorative}>
              ▢
            </Text>
          )}
        </Text>
      ))}
      {/* (A space after it, so the row's words read apart: its spoken name holds them in order.) */}
      {' '}
    </T>
  );
}

/** One library row: a single target, its name then its line beside its signature. */
export function LibraryRowView({ row, onPress, bodyRef }: { row: LibraryRow; onPress: () => void; bodyRef?: (el: ViewRef | null) => void }) {
  const sig = librarySignature(row);
  return (
    <Pressable
      ref={bodyRef}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={librarySpoken(row)}
      testID="go-lib-row"
      {...{ dataSet: { lib: row.id, yours: row.yours ? 'true' : 'false' } }}
      style={(state) => [styles.row, (state as { focused?: boolean }).focused && styles.ring]}>
      <LibraryName name={row.name} testID="go-lib-name" />
      <View style={styles.line}>
        <T dim testID="go-lib-for">
          {sig ? `${row.for} ` : row.for}
        </T>
        {!!sig && (
          <T dim testID="go-lib-sig">
            {sig}
          </T>
        )}
      </View>
    </Pressable>
  );
}

/** One step of the preview: read-only, its depth by indent. */
function PreviewLine({ r }: { r: PreviewRow }) {
  return (
    <View style={[styles.step, { paddingLeft: r.depth * SP.s3 }]} testID="go-lib-step" {...{ dataSet: { kind: r.kind, depth: String(r.depth) } }}>
      <View style={styles.stepWords}>
        {(r.kind === 'call' || r.kind === 'slot') && <Mark name="routine" size={18} color={G.dim} />}
        <T bold={r.kind === 'part' || r.kind === 'call'} style={styles.flex}>
          {r.words}
        </T>
      </View>
      {r.with?.map((w) => (
        <T key={w} dim testID="go-lib-with">
          {w}
        </T>
      ))}
      {!!r.gives && <Gives names={[r.gives]} testID="go-lib-gives" />}
    </View>
  );
}

/**
 * The preview — P-118: a pushed page (← Back top-left, its steps to read, the one filled button pinned lowest), no
 * longer a sheet. `mode` 'copy' (My routines): Copy, Copy… (a template: it goes through New's wizard, on its start) or
 * Open yours; 'add' (Plan's "@" and Add's "a routine"): Copy and add. Nothing here is a button but its way out and the
 * controls at the foot.
 */
/** P-117: `onQueue` — ↑ Queue (My routines' library): the method copied (or theirs by its name) and its next step put on home's queue. */
export function LibrarySheet({ row, mode, onCopy, onOpenYours, onQueue, onClose, fallback, backTo }: { row: LibraryRow; mode: 'copy' | 'add'; onCopy: () => void; onOpenYours?: () => void; onQueue?: () => void; onClose: () => void; fallback: { current: unknown }; backTo?: string }) {
  const steps = libraryPreview(row.id);
  const sig = librarySignature(row);
  const yours = mode === 'copy' && !!row.yours;
  const label = mode === 'add' ? 'Copy and add' : yours ? 'Open yours' : row.template ? 'Copy…' : 'Copy';
  const spoken = mode === 'add' ? `Copy and add ${row.spoken}` : yours ? `Open yours: ${row.spoken}` : `${row.template ? 'Copy…' : 'Copy'} ${row.spoken}`;
  return (
    <Page
      title={row.name}
      spoken={row.spoken}
      bodyLabel="Steps"
      onClose={onClose}
      waySpoken={backTo ? `Back to ${backTo}` : undefined}
      testID="go-lib-sheet"
      wayTestID="go-lib-close"
      fallback={fallback}
      foot={
        <>
          <Btn kind="filled" label={label} spoken={spoken} onPress={yours ? onOpenYours : onCopy} size={18} testID="go-lib-copy" />
          {/* (P-117: not for a template that asks its name first — Copy… is its way in.) */}
          {mode === 'copy' && onQueue && (yours || !row.template) && <Btn mark="up" label="Queue" spoken={`Queue ${row.spoken}`} onPress={onQueue} testID="go-lib-queue" />}
        </>
      }>
      <T dim testID="go-lib-sheet-for">
        {row.for}
      </T>
      {!!sig && (
        <T dim testID="go-lib-sheet-sig">
          {sig}
        </T>
      )}
      <View style={styles.steps} testID="go-lib-steps">
        {steps.map((r, i) => (
          <PreviewLine key={i} r={r} />
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flexShrink: 1 },
  row: { minHeight: TARGET, paddingHorizontal: SP.s3, paddingVertical: SP.s2, gap: SP.s1, borderWidth: 2, borderColor: G.line, backgroundColor: G.surf },
  line: { flexDirection: 'row', flexWrap: 'wrap', columnGap: SP.s2 },
  ring: { outlineStyle: 'solid', outlineWidth: 2, outlineColor: G.text, outlineOffset: -4 } as object,
  blank: { color: G.dim },
  steps: { gap: SP.s2 },
  step: { gap: 0 },
  stepWords: { flexDirection: 'row', alignItems: 'center', gap: SP.s1 },
});
