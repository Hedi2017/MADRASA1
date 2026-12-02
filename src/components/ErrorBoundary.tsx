import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught an error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      const lang = (typeof document !== 'undefined' ? document.documentElement.lang : 'fr') || 'fr';
      const labels =
        lang === 'it'
          ? { title: 'Qualcosa è andato storto', reload: "Ricarica l'applicazione" }
          : lang === 'ar'
          ? { title: 'حدث خطأ غير متوقع', reload: 'إعادة تحميل التطبيق' }
          : lang === 'en'
          ? { title: 'Something went wrong', reload: 'Reload Application' }
          : { title: 'Une erreur est survenue', reload: "Recharger l'application" };

      let parsedError: { error?: string; operationType?: string; path?: string } | null = null;
      try {
        parsedError = JSON.parse(this.state.errorMessage);
      } catch {
        parsedError = null;
      }

      return (
        <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-[#f8f9ff] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-red-200 shadow-lg p-6 space-y-4 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-3xl">error</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900">{labels.title}</h2>
            <p className="text-xs text-slate-600 break-words">
              {parsedError?.error || this.state.errorMessage}
            </p>
            {parsedError?.path && (
              <p className="text-[11px] font-mono text-slate-400">
                {parsedError.operationType}: {parsedError.path}
              </p>
            )}
            <button
              onClick={() => window.location.reload()}
              className="w-full py-2.5 bg-[#00288e] hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-colors"
            >
              {labels.reload}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
