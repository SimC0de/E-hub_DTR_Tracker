import { useMemo, useState } from "react";
import Panel from "./sub-components/Panel";
import Table from "./sub-components/Table";

const SEARCH_COLUMNS = [
  { value: "id", label: "Employee ID" },
  { value: "name", label: "Name" },
  { value: "department", label: "Department" },
  { value: "requiredHours", label: "Required Hours" },
  { value: "allowedSaturday", label: "Saturday" },
  { value: "email", label: "Email" },
  { value: "dateStarted", label: "Date Started" },
];

export default function Employees({
  employees,
  nextEmployeeIdLabel,
  onAddEmployee,
  onEditEmployee,
  onDeleteEmployee,
}) {
  const [searchColumn, setSearchColumn] = useState("id");
  const [searchTerm, setSearchTerm] = useState("");

  const filteredEmployees = useMemo(() => {
    const normalizedTerm = searchTerm.trim().toLowerCase();

    if (!normalizedTerm) {
      return employees;
    }

    return employees.filter((row) =>
      String(row[searchColumn] || "").toLowerCase().includes(normalizedTerm),
    );
  }, [employees, searchColumn, searchTerm]);

  return (
    <Panel
      title="Employee Master List"
      subtitle={`Next available ID: ${nextEmployeeIdLabel}`}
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
              placeholder={`Search by ${SEARCH_COLUMNS.find((column) => column.value === searchColumn)?.label || "column"}`}
            />
          </label>
        </div>
        <button className="btn-primary" type="button" onClick={onAddEmployee}>
          Add Employee
        </button>
      </div>
      <Table
        columns={[
          "Employee ID",
          "Name",
          "Dept",
          "Required Hours",
          "Saturday",
          "Email",
          "Date Started",
          "Actions",
        ]}
        rows={filteredEmployees.map((row) => [
          row.id,
          row.name,
          row.department,
          row.requiredHours,
          row.allowedSaturday,
          row.email,
          row.dateStarted,
          <div className="flex flex-wrap gap-2" key={`employee-actions-${row.id}`}>
            <button
              className="rounded-full border border-slate-900/12 bg-slate-900/8 px-3 py-1.5 text-sm font-semibold text-[#122f4f]"
              type="button"
              onClick={() => onEditEmployee(row)}
            >
              Edit
            </button>
            <button
              className="rounded-full border border-[#b13f2a]/20 bg-[#de4a34]/12 px-3 py-1.5 text-sm font-semibold text-[#b13f2a]"
              type="button"
              onClick={() => onDeleteEmployee(row.id)}
            >
              Delete
            </button>
          </div>,
        ])}
      />
    </Panel>
  );
}
