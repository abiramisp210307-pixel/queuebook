export const dateTime = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
export const time = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
export const day = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
export const money = (n) => (n ? `₹${Number(n).toLocaleString('en-IN')}` : 'Free');
// A confirmed booking whose time has passed is shown as "completed"
export const statusOf = (b) => (b.status === 'cancelled' ? 'cancelled' : new Date(b.startsAt) < new Date() ? (b.status === 'confirmed' ? 'completed' : 'expired') : b.status);
