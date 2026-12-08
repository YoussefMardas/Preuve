export function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="card">
      <p className="text-sm text-muted">{label}</p>
      <p className="text-4xl font-extrabold">{value}</p>
    </div>
  );
}
