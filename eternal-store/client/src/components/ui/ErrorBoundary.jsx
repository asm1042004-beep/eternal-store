import React from 'react';

// Last line of defence: a render error anywhere in the storefront must never leave a blank page.
// The shopper gets a readable message and a way back; the error is logged for us.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[storefront] render failed:', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div dir="rtl" className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="font-display text-2xl text-olive-deep">حدث خطأ مؤقت</h1>
        <p className="mt-3 text-ink/80">لم تكتمل هذه الصفحة. جرّب إعادة تحميلها أو العودة إلى المتجر.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => window.location.reload()} className="btn-primary">إعادة التحميل</button>
          <a href="/shop" className="btn-ghost">المتجر</a>
        </div>
      </div>
    );
  }
}
