import Panel from "./sub-components/Panel";
import Table from "./sub-components/Table";
import Stat from "./sub-components/Stat";

export default function Certificates({ totals, summary, percent, formatHours }) {
  return (
    <div className="grid gap-5">
      <Panel
        title="Completion Certificates"
        subtitle="Eligibility is based on completed hours greater than or equal to required hours."
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Stat label="Total Trainees" value={totals.count} />
          <Stat label="Eligible" value={totals.eligible} />
          <Stat label="In Progress" value={totals.count - totals.eligible} />
          <Stat
            label="Completion Rate"
            value={percent(totals.completionRate)}
          />
        </div>
      </Panel>
      <Panel title="Certificate Tracker">
        <Table
          columns={[
            "Employee ID",
            "Full Name",
            "Dept",
            "Required",
            "Completed",
            "Progress",
            "Certificate Status",
            "Date Started",
          ]}
          rows={summary.map((row) => [
            row.id,
            row.name,
            row.department,
            row.requiredHours,
            formatHours(row.completedHours),
            percent(row.progress),
            row.certificate,
            row.dateStarted || "—",
          ])}
        />
      </Panel>
    </div>
  );
}
