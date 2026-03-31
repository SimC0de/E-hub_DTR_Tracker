export default function Table({ columns, rows, footer }) {
  return (
    <div className="overflow-auto rounded-[18px] border border-slate-900/12">
      <table className="min-w-245 w-full border-collapse">
        <thead>
          <tr>
            {columns.map((value) => (
              <th
                key={value}
                className="bg-[#122f4f] px-3 py-3.5 text-left text-sm font-semibold text-white"
              >
                {value}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="even:bg-slate-900/3">
              {row.map((value, cell) => (
                <td
                  key={cell}
                  className="border-b border-slate-900/8 px-3 py-3.5 text-sm text-slate-700 align-top"
                >
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer ? (
          <tfoot>
            <tr>
              {footer.map((value, index) => (
                <td
                  key={index}
                  className="bg-[#de8c3f]/14 px-3 py-3.5 text-sm font-semibold text-slate-800"
                >
                  {value}
                </td>
              ))}
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}