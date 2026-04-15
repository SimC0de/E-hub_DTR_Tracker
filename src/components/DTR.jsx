import { useMemo, useState } from "react";
import Panel from "./sub-components/Panel";
import Table from "./sub-components/Table";

const SEARCH_COLUMNS = [
  { value: "employeeId", label: "Employee ID" },
  { value: "date", label: "Date" },
  { value: "day", label: "Day" },
  { value: "inAm", label: "In AM" },
  { value: "outAm", label: "Out AM" },
  { value: "inPm", label: "In PM" },
  { value: "outPm", label: "Out PM" },
  { value: "hours", label: "Hours" },
  { value: "status", label: "Status" },
  { value: "remarks", label: "Remarks" },
];

export default function DTR({
  onAddDtrModal,
  dtrEntries,
  weekday,
  hoursFor,
  formatHours,
  onStartDtrEdit,
  onDeleteDtr,
}) {
  const [searchColumn, setSearchColumn] = useState("employeeId");
  const [searchTerm, setSearchTerm] = useState("");

  const filteredEntries = useMemo(() => {
    const normalizedTerm = searchTerm.trim().toLowerCase();
    const sortedEntries = [...dtrEntries].sort((a, b) =>
      b.date.localeCompare(a.date),
    );

    if (!normalizedTerm) {
      return sortedEntries.slice(0, 20);
    }

    return sortedEntries
      .filter((row) =>
        getSearchValue(row, searchColumn, weekday, hoursFor)
          .toLowerCase()
          .includes(normalizedTerm),
      )
      .slice(0, 20);
  }, [dtrEntries, hoursFor, searchColumn, searchTerm, weekday]);

  return (
    <Panel
      title="Daily Time Record"
      subtitle="Hours are calculated from In AM, Out AM, In PM, and Out PM."
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="grid flex-1 gap-3 md:grid-cols-[220px_minmax(0,1fr)]">
          <label className="grid gap-2 text-sm font-semibold text-[#122f4f]">
            <span>Search Column</span>
            <select
              className="w-full rounded-[14px] border border-slate-900/12 bg-white px-3.5 py-3 text-slate-900 outline-none transition focus:border-[#de8c3f] focus:ring-2 focus:ring-[#de8c3f]/25"
              value={searchColumn}
              onChange={(event) => setSearchColumn(event.target.value)}
            >
              {SEARCH_COLUMNS.map((column) => (
                <option key={column.value} value={column.value}>
                  {column.label}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-2 text-sm font-semibold text-[#122f4f]">
            <span>Search Value</span>
            <input
              className="w-full rounded-[14px] border border-slate-900/12 bg-white px-3.5 py-3 text-slate-900 outline-none transition focus:border-[#de8c3f] focus:ring-2 focus:ring-[#de8c3f]/25"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={`Search by ${
                SEARCH_COLUMNS.find((column) => column.value === searchColumn)
                  ?.label || "column"
              }`}
            />
          </label>
        </div>

        <button className="btn-primary" type="button" onClick={onAddDtrModal}>
          Add DTR Entry
        </button>
      </div>

      <Table
        columns={[
          "Employee ID",
          "Date",
          "Day",
          "In AM",
          "Out AM",
          "In PM",
          "Out PM",
          "Hours",
          "Status",
          "Remarks",
          "Actions",
        ]}
        rows={filteredEntries.map((row) => [
          row.employeeId,
          row.date,
          weekday(row.date),
          row.inAm || "—",
          row.outAm || "—",
          row.inPm || "—",
          row.outPm || "—",
          formatHours(hoursFor(row)),
          row.status,
          row.remarks || "—",

          <div className="flex flex-wrap gap-2" key={`dtr-actions-${row.id}`}>
            <button
              className="rounded-full border border-slate-900/12 bg-slate-900/8 px-3 py-1.5 text-sm font-semibold text-[#122f4f]"
              type="button"
              onClick={() => onStartDtrEdit(row)}
            >
              Edit
            </button>
            <button
              className="rounded-full border border-[#b13f2a]/20 bg-[#de4a34]/12 px-3 py-1.5 text-sm font-semibold text-[#b13f2a]"
              type="button"
              onClick={() => onDeleteDtr(row.id)}
            >
              Delete
            </button>
          </div>,
        ])}
      />
    </Panel>
  );
}

function getSearchValue(row, column, weekday, hoursFor) {
  switch (column) {
    case "day":
      return weekday(row.date);

    case "hours":
      return String(hoursFor(row) || 0);

    case "remarks":
      return row.remarks || "";

    default:
      return String(row[column] || "");
  }
}
