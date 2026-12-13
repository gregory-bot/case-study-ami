import type { ReactNode } from "react";
import { useDataState } from "../data/DataContext";

/** Shows a loading or error state until the backend's JSON has loaded. */
export default function RequireData({ children }: { children: ReactNode }) {
  const s = useDataState();
  if (s.status === "loading")
    return <div className="state" role="status"><div><div className="spinner" />Loading programme data…</div></div>;
  if (s.status === "error")
    return (
      <div className="state" role="alert">
        <div>
          <h2>Data could not be loaded</h2>
          <p style={{ marginTop: 10 }}>{s.error}</p>
          <p style={{ marginTop: 6 }}>Run <code>python scripts/run_pipeline.py</code> in <code>backend/</code> to export it.</p>
        </div>
      </div>
    );
  return <>{children}</>;
}
