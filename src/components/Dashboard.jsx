import Panel from "./sub-components/Panel";
import Table from "./sub-components/Table";
import Field from "./sub-components/Field";
import Stat from "./sub-components/Stat";

export default function Dashboard({
  selectedId,
  setSelectedId,
  summary,
  selected,
  percent,
  recent,
  weekday,
  hoursFor,
}) {
  return (
    <div className="grid gap-5">
      <Panel
        title="OJT Trainee Dashboard"
        subtitle="Select an employee to view their complete OJT summary."
      >
        <div className="mb-4 flex justify-end">
          <Field label="Employee">
            <select
              className="w-full rounded-[14px] border border-slate-900/12 bg-white px-3.5 py-3 text-slate-900 outline-none transition focus:border-[#de8c3f] focus:ring-2 focus:ring-[#de8c3f]/25 disabled:cursor-not-allowed disabled:bg-slate-100"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {summary.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.id}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Stat label="Full Name" value={selected.name} />
          <Stat label="Department" value={selected.department} />
          <Stat label="Required Hours" value={selected.requiredHours} />
          <Stat label="Hours Completed" value={selected.completedHours} />
          <Stat label="Hours Remaining" value={selected.remainingHours} />
          <Stat label="Progress %" value={percent(selected.progress)} />
          <Stat label="Days Present" value={selected.present} />
          <Stat label="Days Absent" value={selected.absent} />
          <Stat label="Half Days" value={selected.halfDay} />
          <Stat label="Excused" value={selected.excused} />
          <Stat label="Date Started" value={selected.dateStarted || "—"} />
          <Stat label="OJT Status" value={selected.status} />
        </div>
        <div className="mt-5 h-3.5 overflow-hidden rounded-full bg-slate-900/8">
          <span
            className="block h-full bg-linear-to-r from-[#de8c3f] to-[#ffb15e]"
            style={{ width: `${Math.min(selected.progress * 100, 100)}%` }}
          />
        </div>
      </Panel>
      <Panel
        title="Recent Attendance Log"
        subtitle="Last 10 entries for the selected employee."
      >
        <Table
          columns={[
            "Date",
            "Day",
            "In AM",
            "Out AM",
            "In PM",
            "Out PM",
            "Hours",
            "Status",
            "Remarks",
          ]}
          rows={recent.map((row) => [
            row.date,
            weekday(row.date),
            row.inAm || "—",
            row.outAm || "—",
            row.inPm || "—",
            row.outPm || "—",
            hoursFor(row) || "—",
            row.status,
            row.remarks || "—",
          ])}
        />
      </Panel>
    </div>
  );
}
