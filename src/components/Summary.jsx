import Panel from "./sub-components/Panel";
import Table from "./sub-components/Table";

export default function Summary({ summary, totals, percent, formatHours }) {
  return (
    <Panel
      title="OJT Progress Summary"
      subtitle="All trainees ranked by hours completed."
    >
      <Table
        columns={[
          "#",
          "Employee ID",
          "Full Name",
          "Dept",
          "Required",
          "Completed",
          "Remaining",
          "Progress",
          "Present",
          "Absent",
          "Half Day",
          "Status",
        ]}
        rows={summary.map((row, index) => [
          index + 1,
          row.id,
          row.name,
          row.department,
          row.requiredHours,
          formatHours(row.completedHours),
          formatHours(row.remainingHours),
          percent(row.progress),
          row.present,
          row.absent,
          row.halfDay,
          row.status,
        ])}
        footer={[
          "Totals / Avg",
          "",
          `${summary.length} trainees`,
          "",
          totals.requiredHours,
          formatHours(totals.completedHours),
          formatHours(totals.remainingHours),
          percent(totals.averageProgress),
          totals.present,
          totals.absent,
          totals.halfDay,
          `${percent(totals.completionRate)} complete`,
        ]}
      />
    </Panel>
  );
}
