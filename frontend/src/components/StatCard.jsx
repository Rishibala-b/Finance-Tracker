/** `tone` ("positive" | "negative") colours the value, e.g. for savings. */
export default function StatCard({ title, value, hint, tone }) {
  return (
    <div className="card stat-card">
      <h3>{title}</h3>
      <p className={`stat-value ${tone ? `tone-${tone}` : ''}`}>{value}</p>
      {hint && <p className="stat-hint">{hint}</p>}
    </div>
  );
}
