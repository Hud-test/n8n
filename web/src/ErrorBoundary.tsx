import { Component, type ReactNode } from 'react';

/** Shows a message in place of a page that crashed. The rest of the app continues to work. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    // React does not send caught errors to window.onerror, but monitoring tools listen there.
    reportError(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert">
        <h1>Something went wrong</h1>
        <p>This page crashed. Try it again, or open another page.</p>
        <button onClick={() => this.setState({ failed: false })}>Try again</button>
      </div>
    );
  }
}
