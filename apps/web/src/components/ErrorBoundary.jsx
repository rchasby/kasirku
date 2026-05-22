import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center space-y-4">
          <div className="text-5xl">⚠️</div>
          <h1 className="text-xl font-bold text-gray-900">Terjadi Kesalahan</h1>
          <p className="text-sm text-gray-500">
            Halaman ini mengalami error yang tidak terduga. Coba muat ulang halaman.
          </p>
          <p className="text-xs font-mono bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-red-600 text-left break-all">
            {this.state.error.message}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="w-full py-2.5 bg-brand-600 text-white rounded-xl text-sm font-medium hover:bg-brand-700 transition-colors"
          >
            Muat Ulang Halaman
          </button>
        </div>
      </div>
    );
  }
}
