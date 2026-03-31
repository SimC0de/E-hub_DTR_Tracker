export default function Info({ title, text }) {
  return (
    <article className={cardClass}>
      <h3 className="text-lg font-bold text-[#122f4f]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
    </article>
  );
}