import type { Part } from "../types.js";
import type { LayoutNote, PathSegment } from "./types.js";

/** The Priority of a Part with no `priority` option. */
export const DEFAULT_PRIORITY = 50;

type Node = { name: string; priority?: number; variants?: readonly Node[]; children?: readonly Node[]; items?: readonly Node[] };
type Parts = readonly Node[];

/** The reductions applied so far, keyed by the Path a Part has in the input document. */
interface State {
  removed: Set<string>;
  /** Number of Variants used, per Part. 0 means the first (full) version. */
  used: Map<string, number>;
}

interface Candidate {
  path: PathSegment[];
  key: string;
  priority: number;
  /** Position in a walk of the document, parents before their children. */
  order: number;
  hasVariant: boolean;
  removable: boolean;
}

const keyOf = (path: readonly PathSegment[]) => path.join("\u0000");

/** True when the Part, or anything inside it at any depth, is a cut. */
function holdsCut(part: Node): boolean {
  if (part.name === "cut") return true;
  return [part.children, part.items, part.variants].some((list) => list?.some(holdsCut));
}

/**
 * The Path of the Part's contents: the Part's own Path, or the Path of its Variant when one is
 * in use. Keying by it keeps a Variant's children apart from the children of the full Part.
 */
function contentPath(path: readonly PathSegment[], key: string, state: State): PathSegment[] {
  const used = state.used.get(key) ?? 0;
  return used > 0 ? [...path, "variants", used - 1] : [...path];
}

/** The Part as it stands under the current state: its Variant if one is in use. */
function current(part: Node, key: string, state: State): Node {
  const used = state.used.get(key) ?? 0;
  return used > 0 ? (part.variants![used - 1] as Node) : part;
}

/** The Parts left after the reductions, with the contents of replaced Parts swapped in. */
function materialize(parts: Parts, prefix: readonly PathSegment[], key: string, state: State): Part[] {
  const out: Part[] = [];
  parts.forEach((part, index) => {
    const path = [...prefix, key, index];
    const id = keyOf(path);
    if (state.removed.has(id)) return;
    const base = current(part, id, state);
    const copy: Record<string, unknown> = { ...base };
    for (const child of ["children", "items"] as const) {
      if (base[child]) copy[child] = materialize(base[child], contentPath(path, id, state), child, state);
    }
    out.push(copy as unknown as Part);
  });
  return out;
}

function collect(
  parts: Parts,
  prefix: readonly PathSegment[],
  key: string,
  state: State,
  out: Candidate[],
  counter: { next: number },
): void {
  const remaining = parts.filter((_p, index) => !state.removed.has(keyOf([...prefix, key, index]))).length;
  parts.forEach((part, index) => {
    const path = [...prefix, key, index];
    const id = keyOf(path);
    if (state.removed.has(id)) return;
    const base = current(part, id, state);
    const order = counter.next++;
    if (!holdsCut(part)) {
      out.push({
        path,
        key: id,
        priority: part.priority ?? DEFAULT_PRIORITY,
        order,
        hasVariant: (state.used.get(id) ?? 0) < (part.variants?.length ?? 0),
        // The last Part of a list, a group or the document stays, so none of them ends up empty.
        removable: remaining > 1,
      });
    }
    for (const child of ["children", "items"] as const) {
      if (base[child]) collect(base[child], contentPath(path, id, state), child, state, out, counter);
    }
  });
}

export interface ReduceResult {
  parts: Part[];
  notes: LayoutNote[];
}

/**
 * Cuts the document down until `render` says it is short enough. Each step takes the
 * lowest Priority that can still change, uses up the Variants of every Part at that
 * Priority (later Parts first) before it removes one (later first again), and stops at
 * the first step that fits. Never removes a cut, a Part with a cut inside it, or the
 * last Part of the document, a group or a list.
 *
 * `render` lays out the given Parts and says whether they fit. Notes carry the Paths the
 * Parts have in the input document, so they stay valid after earlier removals.
 */
export function reduce(parts: readonly Part[], render: (parts: Part[]) => boolean): ReduceResult {
  const state: State = { removed: new Set(), used: new Map() };
  const notes: LayoutNote[] = [];
  const source = parts as unknown as Parts;
  for (;;) {
    const candidates: Candidate[] = [];
    collect(source, [], "parts", state, candidates, { next: 0 });
    const changeable = candidates.filter((c) => c.hasVariant || c.removable);
    if (changeable.length === 0) {
      notes.push({ kind: "budget-exceeded", path: [] });
      return { parts: materialize(source, [], "parts", state), notes };
    }
    const lowest = Math.min(...changeable.map((c) => c.priority));
    const atLowest = changeable.filter((c) => c.priority === lowest).sort((a, b) => b.order - a.order);
    const withVariant = atLowest.find((c) => c.hasVariant);
    if (withVariant) {
      state.used.set(withVariant.key, (state.used.get(withVariant.key) ?? 0) + 1);
      notes.push({ kind: "variant-used", path: withVariant.path, variant: state.used.get(withVariant.key) });
    } else {
      const target = atLowest.find((c) => c.removable)!;
      state.removed.add(target.key);
      notes.push({ kind: "part-removed", path: target.path });
    }
    const reduced = materialize(source, [], "parts", state);
    if (render(reduced)) return { parts: reduced, notes };
  }
}
