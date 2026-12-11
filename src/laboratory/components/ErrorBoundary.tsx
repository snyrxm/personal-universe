import React from "react";

interface Props {
  children: React.ReactNode;
  onNavigate: (path: string) => void;
  dossierPath: string;
}

interface State {
  error: Error | null;
  retryKey: number;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null, retryKey: 0 };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  render(): React.ReactNode {
    if (this.state.error) {
      return (
        <section className="lab-fallback" role="alert">
          <p className="lab-eyebrow">SIMULATOR RECOVERY</p>
          <h2>The interactive simulator could not be mounted.</h2>
          <p>{this.state.error.message || "An unexpected error interrupted initialization."}</p>
          <div className="lab-actions">
            <button
              onClick={() =>
                this.setState((s) => ({ error: null, retryKey: s.retryKey + 1 }))
              }
            >
              Retry simulator
            </button>
            <button onClick={() => this.props.onNavigate(this.props.dossierPath)}>
              Read scientific dossier ↗
            </button>
            <button onClick={() => this.props.onNavigate("/laboratory")}>
              Return to Laboratory
            </button>
          </div>
        </section>
      );
    }
    return (
      <React.Fragment key={this.state.retryKey}>
        {this.props.children}
      </React.Fragment>
    );
  }
}
