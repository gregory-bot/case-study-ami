import { Component, type ReactNode } from "react";
import { Link } from "react-router-dom";

/** Catches a render error in one page so the header, footer and navigation keep working. */
export default class ErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="state" role="alert">
        <div>
          <h2>Something went wrong on this page</h2>
          <p style={{ marginTop: 10 }}>{this.state.error.message}</p>
          <p style={{ marginTop: 14 }}><Link to="/">Back to the home page</Link></p>
        </div>
      </div>
    );
  }
}
