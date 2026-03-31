export default function Field({ label, children }) {
  return (
    <label className="grid gap-2 text-sm font-semibold text-[#122f4f]">
      <span>{label}</span>
      {children}
    </label>
  );
}