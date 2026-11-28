import { useEffect, useRef } from "react";

import type { LoadStatus } from "~/types/common";

/** Runs `load` once while a list is still "idle". "failed" never auto-retries (no request loops). */
export function useLoadOnMount(status: LoadStatus, load: () => unknown) {
  const ref = useRef(load);
  ref.current = load;
  useEffect(() => {
    if (status === "idle") ref.current();
  }, [status]);
}
