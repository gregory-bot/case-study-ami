import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { AppData } from "./types";

type State = { status: "loading" } | { status: "error"; error: string } | { status: "ready"; data: AppData };

const DataContext = createContext<State>({ status: "loading" });

async function getJson<T>(file: string): Promise<T> {
  const res = await fetch(`/data/${file}`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

/** Loads the backend's exported marts once and shares them with every page. */
export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    Promise.all([
      getJson<AppData["participants"]>("participant_outcomes.json"),
      getJson<AppData["cohorts"]>("cohort_summary.json"),
      getJson<AppData["segments"]>("segment_outcomes.json"),
      getJson<AppData["dq"]>("dq_issues.json"),
      getJson<AppData["reconciliation"]>("reconciliation.json"),
      getJson<AppData["meta"]>("meta.json"),
    ])
      .then(([participants, cohorts, segments, dq, reconciliation, meta]) =>
        setState({ status: "ready", data: { participants, cohorts, segments, dq, reconciliation, meta } }),
      )
      .catch((e: Error) => setState({ status: "error", error: e.message }));
  }, []);

  return <DataContext.Provider value={state}>{children}</DataContext.Provider>;
}

export const useDataState = () => useContext(DataContext);

/** For components rendered only once data is ready (inside <RequireData>). */
export function useData(): AppData {
  const s = useContext(DataContext);
  if (s.status !== "ready") throw new Error("useData() used before data loaded");
  return s.data;
}
