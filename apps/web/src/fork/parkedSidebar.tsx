import { useAtomValue } from "@effect/atom-react";
import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { Atom } from "effect/reactivity";

import { SortableSidebarMarker } from "~/components/sidebar/SidebarListMarkers";
import { CollapsibleSectionHeader } from "~/components/ui/collapsible-section-header";
import { environmentCatalog } from "~/connection/catalog";
import { cn } from "~/lib/utils";
import { serverEnvironment } from "~/state/server";

import { parkedThreadHasOpenRequest, type ParkedThreadIds } from "./parkedThreads.logic";

export { resolveParkedPlacement, resolveParkHoverAction } from "./parkedThreads.logic";
export { readThreadParked, runParkedThreadMenuAction } from "./parkedThreadActions";

export const PARKED_SHELF_EXPANDED_KEY = "t3code:sidebar:parked-expanded";

const parkedThreadIdsAtom = Atom.make((get): ParkedThreadIds => {
  const parkedThreadIds = new Map<EnvironmentId, ReadonlySet<ThreadId>>();
  for (const environmentId of get(environmentCatalog.catalogValueAtom).entries.keys()) {
    const settings = get(serverEnvironment.settingsValueAtom(environmentId));
    if (settings) parkedThreadIds.set(environmentId, new Set(settings.parkedThreadIds));
  }
  return parkedThreadIds;
}).pipe(Atom.withLabel("fork-parked-thread-ids"));

const parkedThreadKeysAtom = Atom.make((get) => {
  const keys = new Set<string>();
  for (const [environmentId, threadIds] of get(parkedThreadIdsAtom)) {
    for (const threadId of threadIds) {
      keys.add(scopedThreadKey(scopeThreadRef(environmentId, threadId)));
    }
  }
  return keys;
}).pipe(Atom.withLabel("fork-parked-thread-keys"));

export function useParkedThreadIds(): ParkedThreadIds {
  return useAtomValue(parkedThreadIdsAtom);
}

export function useParkedThreadKeys(): ReadonlySet<string> {
  return useAtomValue(parkedThreadKeysAtom);
}

export function ParkedShelfHeader(props: {
  threads: readonly EnvironmentThreadShell[];
  expanded: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <SortableSidebarMarker
      marker="parked-header"
      data-testid="sidebar-parked-header"
      className={cn("relative mx-0.5 h-8", props.className)}
    >
      <CollapsibleSectionHeader
        data-sidebar-row="shelf:parked"
        onClick={props.onToggle}
        expanded={props.expanded}
        tone="muted"
        data-testid="sidebar-parked-shelf-toggle"
        accessory={
          <>
            {props.threads.some(parkedThreadHasOpenRequest) ? (
              <span
                role="img"
                aria-label="Needs attention"
                className="size-1.5 shrink-0 rounded-full bg-warning"
              />
            ) : null}
            <span className="font-normal tabular-nums">{props.threads.length}</span>
          </>
        }
      >
        Parked
      </CollapsibleSectionHeader>
    </SortableSidebarMarker>
  );
}
