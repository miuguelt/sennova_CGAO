import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Button from '../ui/Button';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    if (this.props.onError) {
      this.props.onError(error, info);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onGoHome) {
      this.props.onGoHome();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      const compact = Boolean(this.props.compact);
      return (
        <div
          role="alert"
          className={
            compact
              ? 'bg-white border border-rose-200 rounded-2xl p-8 text-center shadow-sm max-w-xl mx-auto my-8'
              : 'min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6'
          }
        >
          <div className={compact ? '' : 'bg-white border border-rose-200 rounded-2xl p-8 text-center shadow-sm max-w-md w-full'}>
            <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} aria-hidden="true" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              {this.props.title || 'Ocurrió un error inesperado'}
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              {this.props.description || 'Esta vista no pudo cargarse correctamente. Puedes intentar de nuevo o volver al inicio.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
              <Button variant="primary" size="sm" onClick={this.handleRetry}>
                <RefreshCw size={15} aria-hidden="true" />
                Reintentar
              </Button>
              <Button variant="outline" size="sm" onClick={this.handleGoHome}>
                <Home size={15} aria-hidden="true" />
                {this.props.onGoHome ? 'Ir al inicio' : 'Recargar aplicación'}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
