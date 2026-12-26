import { Component, type ReactNode } from "react";

/** Catches a page that failed to load or crashed, most often because the connection dropped. */
export class ErrorPage extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="broken">
        <h1>This page did not open</h1>
        <p>Check your connection and load it again. No payment was sent from this screen.</p>
        <button type="button" className="btn" onClick={() => location.reload()}>
          Load again
        </button>
      </div>
    );
  }
}
