export default function Stat({ label, value }) {
  return (
    <article className="card">
      <span className="text-sm text-slate-500">{label}</span>
      <strong className="mt-2 block text-xl font-bold text-[#122f4f]">
        {value}
      </strong>
    </article>
  );
}