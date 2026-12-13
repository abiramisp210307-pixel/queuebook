// Small building blocks shared by many pages.
import { useEffect } from 'react';

export const Loader = () => <div className="loader" role="status" aria-label="Loading" />;
export const Alert = ({ children, kind = 'error' }) => (children ? <div className={`alert ${kind}`} role="alert">{children}</div> : null);
export const Badge = ({ status }) => <span className={`badge ${status}`}>{status === 'waitlisted' ? 'Waiting list' : status}</span>;
export const Empty = ({ children }) => <p className="empty">{children}</p>;
export const PageHead = ({ title, children }) => (
  <header className="page-head"><div className="wrap"><h1>{title}</h1>{children && <p>{children}</p>}</div></header>
);
// Shows a spinner, an error, or the content
export const Loaded = ({ state, children }) =>
  state.loading ? <Loader /> : state.data ? <><Alert>{state.error}</Alert>{children(state.data)}</> : <Alert>{state.error}</Alert>;

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="row between"><h3>{title}</h3><button className="btn small ghost" onClick={onClose}>Close</button></div>
        {children}
      </div>
    </div>
  );
}
