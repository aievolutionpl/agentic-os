import React from "react";
import { Icon } from "./ui";

/**
 * Keeps one broken screen from blanking the whole workspace: the sidebar and
 * top bar stay usable, and the screen can be retried or left.
 */
export class ViewBoundary extends React.Component<
  { pl: boolean; onHome: () => void; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("View failed to render", error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const { pl, onHome } = this.props;
    return (
      <div className="error view-error" role="alert">
        <Icon name="info" />
        <span>{pl ? "Nie udało się wyświetlić tego widoku." : "This screen could not be displayed."}</span>
        <button onClick={() => this.setState({ failed: false })}>{pl ? "Spróbuj ponownie" : "Try again"}</button>
        <button onClick={onHome}>{pl ? "Wróć do rozmów" : "Back to conversations"}</button>
      </div>
    );
  }
}
