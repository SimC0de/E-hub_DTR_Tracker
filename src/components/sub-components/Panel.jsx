export default function Panel({ title, subtitle, children }) {
  return (
    <section className="panel">
      <div className="mb-4">
        <h2 className="mb-1 text-2xl font-bold text-[#122f4f]">{title}</h2>
        {subtitle ? <p className="text-sm text-slate-500">{subtitle}</p> : null}
      </div>
      {children}
    </section>
  );
}