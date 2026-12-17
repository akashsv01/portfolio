"use client";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { tours } from "@/lib/world";
import { useLatest } from "../engine/useLatest";
import { createTour, type Deps } from "./controller";

export { ISLAND_SPEED, CITY_SPEED, plan, targetOf } from "./journey";
export type { TourStatus } from "./progress";

export function useTour({ city, showScene, enter, follow }: Deps) {
  const deps = useLatest({ showScene, enter, follow });
  const tour = useMemo(
    () => createTour(city, () => deps.current),
    [city, deps],
  );
  const snapshot = useSyncExternalStore(
    tour.subscribe,
    tour.getSnapshot,
    tour.getSnapshot,
  );
  useEffect(() => tour.connect(), [tour]);
  return {
    ...tour.actions,
    ...snapshot,
    steps: tours[snapshot.state.tour]?.steps ?? [],
  };
}
export type Tour = ReturnType<typeof useTour>;
