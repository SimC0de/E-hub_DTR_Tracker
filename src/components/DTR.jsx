import Panel from "./sub-components/Panel";
import Table from "./sub-components/Table";

export default function DTR({ 
    onAddDtrModal,
    dtrEntries,
    weekday,
    hoursFor,
    onStartDtrEdit,
    onDeleteDtr
}) {
  return (
    <Panel
      title="Daily Time Record"
      subtitle="Hours are calculated from In AM, Out AM, In PM, and Out PM."
    >
      <div className="mb-5 flex justify-end">
        <button
          className="btn-primary"
          type="button"
          onClick={onAddDtrModal}
        >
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
        rows={dtrEntries
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 20)
          .map((row) => [
            row.employeeId,
            row.date,
            weekday(row.date),
            row.inAm || "—",
            row.outAm || "—",
            row.inPm || "—",
            row.outPm || "—",
            hoursFor(row) || "—",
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
