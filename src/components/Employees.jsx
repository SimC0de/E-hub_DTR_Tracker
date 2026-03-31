import Panel from "./sub-components/Panel";
import Table from "./sub-components/Table";

export default function Employees({
  employees,
  nextEmployeeIdLabel,
  onAddEmployee,
  onEditEmployee,
  onDeleteEmployee,
}) {
  return (
    <Panel
      title="Employee Master List"
      subtitle={`Next available ID: ${nextEmployeeIdLabel}`}
    >
      <div className="mb-5 flex justify-end">
        <button
          className="btn-primary"
          type="button"
          onClick={onAddEmployee}
        >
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
        rows={employees.map((row) => [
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