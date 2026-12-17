export default function Placeholder({ title }: { title: string }) {
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>{title}</h2>
      <p className="hint">Funcionalidade prevista para uma fase seguinte do plano.</p>
    </div>
  );
}
