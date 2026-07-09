import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <main className="app-crash">
        <section className="crash-card">
          <span className="eyebrow">FRONTEND ERROR</span>
          <h1>Chuwa Shop could not render this view.</h1>
          <p>
            A browser-side React error occurred. Restarting the page may recover, but this
            message is shown so the demo does not fail as a blank white screen.
          </p>
          <pre>{this.state.error.message}</pre>
          <button className="button primary" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </section>
      </main>
    )
  }
}
