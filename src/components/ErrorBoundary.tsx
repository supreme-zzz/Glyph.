import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Something went wrong.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Glyph ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'An unexpected error occurred. Please try again.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = parsed.error.includes('permissions')
            ? 'Could not sync with Community due to permissions. Please sign in and retry.'
            : parsed.error;
        }
      } catch {
        if (this.state.message) {
          friendly = this.state.message;
        }
      }

      return (
        <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#0b0b0c] px-6 text-center text-white">
          <div className="w-full max-w-[360px] rounded-[28px] border border-white/[0.1] bg-[#141416] p-6">
            <h2 className="text-[20px] font-bold">Something needs a refresh</h2>
            <p className="mt-2 text-[13px] text-zinc-400">{friendly}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-5 flex h-12 w-full cursor-pointer items-center justify-center rounded-[18px] bg-white text-[14px] font-bold text-[#0b0b0c]"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
