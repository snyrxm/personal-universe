import React from "react";

interface Props {
  children: React.ReactNode;
  onNavigate: (path: string) => void;
  dossierPath: string;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message:
        error instanceof Error ? error.message : "Failed to initialize simulator module.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="lab-fallback" role="alert">
          <p className="mono-meta lab-eyebrow">SIMULATOR UNAVAILABLE</p>
          <h2>The interactive simulator could not be started</h2>
          <p>{this.state.message}</p>
          <div className="lab-actions">
            <button
              type="button"
              className="ui-btn-primary"
              onClick={() => this.setState({ hasError: false, message: "" })}
            >
              Retry simulator
            </button>
            <button
              type="button"
              className="ui-btn-secondary"
              onClick={() => this.props.onNavigate(this.props.dossierPath)}
            >
              Read how it works
            </button>
            <button
              type="button"
              className="ui-btn-ghost"
              onClick={() => this.props.onNavigate("/laboratory")}
            >
              Return to Projects
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
