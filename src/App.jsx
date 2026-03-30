import { useEffect, useMemo, useState } from "react";

const DB_NAME = "dtr-tracker-db";
const DB_VERSION = 1;
const STORE_NAME = "app-state";
const STATE_RECORD_KEY = "main";
const TABS = [
  "Instructions",
  "Employees",
  "DTR",
  "Dashboard",
  "Summary",
  "Certificates",
];
const DEPARTMENTS = ["ECT", "EMT", "EET"];
const STATUS_OPTIONS = [
  "Present",
  "Absent",
  "Half Day",
  "Excused",
  "Holiday",
  "Leave",
];
const TIME_OPTIONS = [
  "6:00 AM",
  "6:30 AM",
  "7:00 AM",
  "7:30 AM",
  "8:00 AM",
  "8:30 AM",
  "9:00 AM",
  "9:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "12:30 PM",
  "1:00 PM",
  "1:30 PM",
  "2:00 PM",
  "2:30 PM",
  "3:00 PM",
  "3:30 PM",
  "4:00 PM",
  "4:30 PM",
  "5:00 PM",
  "5:30 PM",
  "6:00 PM",
];
const EMPTY_EMPLOYEE = {
  id: "",
  name: "",
  department: "ECT",
  requiredHours: 500,
  allowedSaturday: "No",
  email: "",
  dateStarted: "",
};
const EMPTY_DTR = {
  employeeId: "",
  date: "",
  inAm: "",
  outAm: "",
  inPm: "",
  outPm: "",
  status: "Present",
  remarks: "",
};
const EMPTY_STATE = {
  employees: [],
  dtrEntries: [],
};

const panelClass =
  "rounded-[24px] border border-slate-900/8 bg-white/90 p-5 shadow-[0_18px_36px_rgba(18,47,79,0.12)] md:p-6";
const cardClass =
  "rounded-[18px] border border-slate-900/12 bg-gradient-to-b from-white/95 to-[#f7f3ec]/95 p-4";
const inputClass =
  "w-full rounded-[14px] border border-slate-900/12 bg-white px-3.5 py-3 text-slate-900 outline-none transition focus:border-[#de8c3f] focus:ring-2 focus:ring-[#de8c3f]/25 disabled:cursor-not-allowed disabled:bg-slate-100";
const primaryButtonClass =
  "rounded-full bg-[#de8c3f] px-4 py-2.5 font-semibold text-white transition hover:-translate-y-0.5";
const secondaryButtonClass =
  "rounded-full border border-slate-900/12 bg-slate-900/8 px-4 py-2.5 font-semibold text-[#122f4f] transition hover:-translate-y-0.5";
const dangerButtonClass =
  "rounded-full bg-gradient-to-br from-[#d86b3a] to-[#b13f2a] px-4 py-2.5 font-semibold text-white transition hover:-translate-y-0.5";
const tabBaseClass =
  "rounded-full border px-4 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5";

export default function App() {
  const [tab, setTab] = useState("Dashboard");
  const [state, setState] = useState(EMPTY_STATE);
  const [isHydrated, setIsHydrated] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [employeeDraft, setEmployeeDraft] = useState(EMPTY_EMPLOYEE);
  const [dtrDraft, setDtrDraft] = useState(EMPTY_DTR);
  const [editingEmployeeId, setEditingEmployeeId] = useState("");
  const [editingDtrId, setEditingDtrId] = useState("");
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false);
  const [dtrModalOpen, setDtrModalOpen] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [selectedId, setSelectedId] = useState("");

  useEffect(() => {
    let cancelled = false;

    loadState().then((savedState) => {
      if (cancelled) return;
      setState(savedState);
      setSelectedId(savedState.employees[0]?.id || "");
      setEmployeeDraft({
        ...EMPTY_EMPLOYEE,
        id: nextEmployeeId(savedState.employees),
      });
      setIsHydrated(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    saveState(state);
  }, [isHydrated, state]);

  useEffect(
    () =>
      setEmployeeDraft((value) =>
        editingEmployeeId || value.id
          ? value
          : { ...value, id: nextEmployeeId(state.employees) },
      ),
    [editingEmployeeId, state.employees],
  );

  const summary = useMemo(
    () => buildSummary(state.employees, state.dtrEntries),
    [state],
  );
  const selected = summary.find((row) => row.id === selectedId) || summary[0];
  const recent = [...state.dtrEntries]
    .filter((row) => row.employeeId === selected?.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10);
  const totals = getTotals(summary);

  const openAddEmployeeModal = () => {
    setEditingEmployeeId("");
    setEmployeeDraft({
      ...EMPTY_EMPLOYEE,
      id: nextEmployeeId(state.employees),
    });
    setEmployeeModalOpen(true);
  };

  const openAddDtrModal = () => {
    setEditingDtrId("");
    setDtrDraft(EMPTY_DTR);
    setDtrModalOpen(true);
  };

  const saveEmployee = (event) => {
    event.preventDefault();
    if (!employeeDraft.id || !employeeDraft.name || !employeeDraft.dateStarted)
      return;
    const normalizedEmployee = {
      ...employeeDraft,
      requiredHours: Number(employeeDraft.requiredHours) || 0,
    };
    const nextEmployees = editingEmployeeId
      ? state.employees.map((row) =>
          row.id === editingEmployeeId ? normalizedEmployee : row,
        )
      : [...state.employees, normalizedEmployee];

    setState((current) => ({
      ...current,
      employees: editingEmployeeId
        ? current.employees.map((row) =>
            row.id === editingEmployeeId ? normalizedEmployee : row,
          )
        : [...current.employees, normalizedEmployee],
    }));
    setSelectedId(normalizedEmployee.id);
    setEditingEmployeeId("");
    setEmployeeModalOpen(false);
    setEmployeeDraft({ ...EMPTY_EMPLOYEE, id: nextEmployeeId(nextEmployees) });
  };

  const saveDtr = (event) => {
    event.preventDefault();
    if (!dtrDraft.employeeId || !dtrDraft.date) return;
    const nextEntry = editingDtrId
      ? { id: editingDtrId, ...dtrDraft }
      : { id: String(Date.now()), ...dtrDraft };
    setState((current) => ({
      ...current,
      dtrEntries: editingDtrId
        ? current.dtrEntries.map((row) =>
            row.id === editingDtrId ? nextEntry : row,
          )
        : [nextEntry, ...current.dtrEntries],
    }));
    setSelectedId(dtrDraft.employeeId);
    setEditingDtrId("");
    setDtrModalOpen(false);
    setDtrDraft((current) => ({
      ...EMPTY_DTR,
      employeeId: current.employeeId,
    }));
  };

  const startEmployeeEdit = (row) => {
    setEditingEmployeeId(row.id);
    setEmployeeDraft({ ...row });
    setEmployeeModalOpen(true);
  };

  const deleteEmployee = (employeeId) => {
    const employee = state.employees.find((row) => row.id === employeeId);
    setConfirmState({
      title: "Delete Employee?",
      message: `Delete ${employee?.name || employeeId}? This will also remove all related DTR entries.`,
      confirmLabel: "Delete Employee",
      danger: true,
      onConfirm: () => {
        setState((current) => ({
          employees: current.employees.filter((row) => row.id !== employeeId),
          dtrEntries: current.dtrEntries.filter(
            (row) => row.employeeId !== employeeId,
          ),
        }));
        if (editingEmployeeId === employeeId) {
          setEditingEmployeeId("");
          setEmployeeDraft({
            ...EMPTY_EMPLOYEE,
            id: nextEmployeeId(
              state.employees.filter((row) => row.id !== employeeId),
            ),
          });
        }
        if (selectedId === employeeId) {
          const fallback = state.employees.find((row) => row.id !== employeeId);
          setSelectedId(fallback?.id || "");
        }
        setConfirmState(null);
      },
    });
  };

  const startDtrEdit = (row) => {
    setEditingDtrId(row.id);
    setDtrDraft({ ...row });
    setDtrModalOpen(true);
  };

  const deleteDtr = (dtrId) => {
    const row = state.dtrEntries.find((entry) => entry.id === dtrId);
    setConfirmState({
      title: "Delete DTR Entry?",
      message: `Delete the DTR entry for ${row?.employeeId || "this employee"} on ${row?.date || "this date"}?`,
      confirmLabel: "Delete Entry",
      danger: true,
      onConfirm: () => {
        setState((current) => ({
          ...current,
          dtrEntries: current.dtrEntries.filter((entry) => entry.id !== dtrId),
        }));
        if (editingDtrId === dtrId) {
          setEditingDtrId("");
          setDtrDraft(EMPTY_DTR);
        }
        setConfirmState(null);
      },
    });
  };

  const cancelEmployeeEdit = () => {
    setEditingEmployeeId("");
    setEmployeeModalOpen(false);
    setEmployeeDraft({
      ...EMPTY_EMPLOYEE,
      id: nextEmployeeId(state.employees),
    });
  };

  const cancelDtrEdit = () => {
    setEditingDtrId("");
    setDtrModalOpen(false);
    setDtrDraft(EMPTY_DTR);
  };

  return (
    <div className="mx-auto max-w-360 p-4 md:p-6">
      <header className="grid gap-5 rounded-[28px] bg-[radial-gradient(circle_at_top_right,rgba(222,140,63,0.35),transparent_30%),linear-gradient(135deg,#122f4f_0%,#0b1f36_100%)] p-7 text-white shadow-[0_18px_36px_rgba(18,47,79,0.12)] lg:grid-cols-[1.6fr_1fr]">
        <div className="flex">
          <img src="favicon2.png" className="max-w-45 h-auto"/>
          <div className="flex flex-col justify-center">
            <p className="mb-2 text-[0.84rem] uppercase tracking-[0.2em] text-[#ffd4a8]">
              OJT Daily Time Record
            </p>
            <h1 className="mb-2 text-4xl font-bold md:text-5xl">
              E-HUB DTR Tracker
            </h1>
          </div>
        </div>
        <div className="grid gap-4">
          <p className="justify-self-start rounded-full border border-white/15 bg-white/12 px-4 py-2.5 text-sm font-semibold text-white">
            {formatLiveDateTime(currentTime)}
          </p>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-3">
            <Stat label="Trainees" value={summary.length} />
            <Stat label="Logs" value={state.dtrEntries.length} />
            <Stat label="Rate" value={percent(totals.completionRate)} />
          </div>
        </div>
      </header>

      <nav className="my-6 flex flex-wrap gap-2.5">
        {TABS.map((name) => (
          <button
            key={name}
            className={`${tabBaseClass} ${name === tab ? "border-[#de8c3f] bg-[#de8c3f] text-white" : "border-slate-900/12 bg-white/85 text-[#122f4f]"}`}
            onClick={() => setTab(name)}
            type="button"
          >
            {name}
          </button>
        ))}
      </nav>

      {tab === "Instructions" && (
        <Panel title="How To Use">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Info
              title="Employees"
              text="Add trainees with ID, department, hours, Saturday permission, email, and start date."
            />
            <Info
              title="DTR"
              text="Log AM and PM times. Total hours are calculated from the four time fields."
            />
            <Info
              title="Dashboard"
              text="Pick one trainee to see their progress, attendance counts, and recent entries."
            />
            <Info
              title="Summary & Certificates"
              text="Compare all trainees and track who is eligible for completion certificates."
            />
          </div>
        </Panel>
      )}

      {tab === "Employees" && (
        <Panel
          title="Employee Master List"
          subtitle={`Next available ID: ${nextEmployeeId(state.employees)}`}
        >
          <div className="mb-5 flex justify-end">
            <button
              className={primaryButtonClass}
              type="button"
              onClick={openAddEmployeeModal}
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
            rows={state.employees.map((row) => [
              row.id,
              row.name,
              row.department,
              row.requiredHours,
              row.allowedSaturday,
              row.email,
              row.dateStarted,
              <div
                className="flex flex-wrap gap-2"
                key={`employee-actions-${row.id}`}
              >
                <button
                  className="rounded-full border border-slate-900/12 bg-slate-900/8 px-3 py-1.5 text-sm font-semibold text-[#122f4f]"
                  type="button"
                  onClick={() => startEmployeeEdit(row)}
                >
                  Edit
                </button>
                <button
                  className="rounded-full border border-[#b13f2a]/20 bg-[#de4a34]/12 px-3 py-1.5 text-sm font-semibold text-[#b13f2a]"
                  type="button"
                  onClick={() => deleteEmployee(row.id)}
                >
                  Delete
                </button>
              </div>,
            ])}
          />
        </Panel>
      )}

      {tab === "DTR" && (
        <Panel
          title="Daily Time Record"
          subtitle="Hours are calculated from In AM, Out AM, In PM, and Out PM."
        >
          <div className="mb-5 flex justify-end">
            <button
              className={primaryButtonClass}
              type="button"
              onClick={openAddDtrModal}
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
            rows={[...state.dtrEntries]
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
                <div
                  className="flex flex-wrap gap-2"
                  key={`dtr-actions-${row.id}`}
                >
                  <button
                    className="rounded-full border border-slate-900/12 bg-slate-900/8 px-3 py-1.5 text-sm font-semibold text-[#122f4f]"
                    type="button"
                    onClick={() => startDtrEdit(row)}
                  >
                    Edit
                  </button>
                  <button
                    className="rounded-full border border-[#b13f2a]/20 bg-[#de4a34]/12 px-3 py-1.5 text-sm font-semibold text-[#b13f2a]"
                    type="button"
                    onClick={() => deleteDtr(row.id)}
                  >
                    Delete
                  </button>
                </div>,
              ])}
          />
        </Panel>
      )}

      {tab === "Dashboard" && selected ? (
        <div className="grid gap-5">
          <Panel
            title="OJT Trainee Dashboard"
            subtitle="Select an employee to view their complete OJT summary."
          >
            <div className="mb-4 flex justify-end">
              <Field label="Employee">
                <select
                  className={inputClass}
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
      ) : null}

      {tab === "Dashboard" && !selected ? (
        <Panel
          title="OJT Trainee Dashboard"
          subtitle="Add an employee first to start viewing progress, attendance, and completion status."
        >
          <div className={cardClass}>
            <p className="text-sm leading-6 text-slate-500">
              There are no employee records yet. Add your first trainee from the
              Employees tab, then log attendance entries in the DTR tab.
            </p>
          </div>
        </Panel>
      ) : null}

      {tab === "Summary" && (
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
              row.completedHours,
              row.remainingHours,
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
              totals.completedHours,
              totals.remainingHours,
              percent(totals.averageProgress),
              totals.present,
              totals.absent,
              totals.halfDay,
              `${percent(totals.completionRate)} complete`,
            ]}
          />
        </Panel>
      )}

      {tab === "Certificates" && (
        <div className="grid gap-5">
          <Panel
            title="Completion Certificates"
            subtitle="Eligibility is based on completed hours greater than or equal to required hours."
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Stat label="Total Trainees" value={totals.count} />
              <Stat label="Eligible" value={totals.eligible} />
              <Stat
                label="In Progress"
                value={totals.count - totals.eligible}
              />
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
                row.completedHours,
                percent(row.progress),
                row.certificate,
                row.dateStarted || "—",
              ])}
            />
          </Panel>
        </div>
      )}

      {confirmState ? (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          danger={confirmState.danger}
          onCancel={() => setConfirmState(null)}
          onConfirm={confirmState.onConfirm}
        />
      ) : null}

      {employeeModalOpen ? (
        <FormModal
          eyebrow="Employee Form"
          title={editingEmployeeId ? "Edit Employee" : "Add Employee"}
          subtitle="Fill in the trainee details, then save to update the master list."
          onClose={cancelEmployeeEdit}
        >
          <form
            className="grid gap-3 md:grid-cols-2"
            onSubmit={saveEmployee}
          >
            <Field label="Employee ID">
              <input
                className={inputClass}
                value={employeeDraft.id}
                onChange={(e) =>
                  setEmployeeDraft({ ...employeeDraft, id: e.target.value })
                }
                disabled={Boolean(editingEmployeeId)}
              />
            </Field>
            <Field label="Employee Name">
              <input
                className={inputClass}
                value={employeeDraft.name}
                onChange={(e) =>
                  setEmployeeDraft({ ...employeeDraft, name: e.target.value })
                }
              />
            </Field>
            <Field label="Department">
              <select
                className={inputClass}
                value={employeeDraft.department}
                onChange={(e) =>
                  setEmployeeDraft({
                    ...employeeDraft,
                    department: e.target.value,
                  })
                }
              >
                {DEPARTMENTS.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </Field>
            <Field label="Required Hours">
              <input
                className={inputClass}
                type="number"
                value={employeeDraft.requiredHours}
                onChange={(e) =>
                  setEmployeeDraft({
                    ...employeeDraft,
                    requiredHours: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Allowed Saturday">
              <select
                className={inputClass}
                value={employeeDraft.allowedSaturday}
                onChange={(e) =>
                  setEmployeeDraft({
                    ...employeeDraft,
                    allowedSaturday: e.target.value,
                  })
                }
              >
                <option>Yes</option>
                <option>No</option>
              </select>
            </Field>
            <Field label="Email">
              <input
                className={inputClass}
                value={employeeDraft.email}
                onChange={(e) =>
                  setEmployeeDraft({ ...employeeDraft, email: e.target.value })
                }
              />
            </Field>
            <Field label="Date Started">
              <input
                className={inputClass}
                type="date"
                value={employeeDraft.dateStarted}
                onChange={(e) =>
                  setEmployeeDraft({
                    ...employeeDraft,
                    dateStarted: e.target.value,
                  })
                }
              />
            </Field>
            <div className="grid content-end gap-2 md:col-span-2 md:grid-cols-[1fr_auto_auto] md:items-end">
              <p className="text-sm text-slate-500">
                Required fields: Employee ID, Employee Name, and Date Started.
              </p>
              <button
                className={secondaryButtonClass}
                type="button"
                onClick={cancelEmployeeEdit}
              >
                Cancel
              </button>
              <button className={primaryButtonClass} type="submit">
                {editingEmployeeId ? "Update Employee" : "Add Employee"}
              </button>
            </div>
          </form>
        </FormModal>
      ) : null}

      {dtrModalOpen ? (
        <FormModal
          eyebrow="DTR Form"
          title={editingDtrId ? "Edit DTR Entry" : "Add DTR Entry"}
          subtitle="Record the trainee attendance details and save the computed working hours."
          onClose={cancelDtrEdit}
        >
          <form className="grid gap-3 md:grid-cols-2" onSubmit={saveDtr}>
            <Field label="Employee ID">
              <select
                className={inputClass}
                value={dtrDraft.employeeId}
                onChange={(e) =>
                  setDtrDraft({ ...dtrDraft, employeeId: e.target.value })
                }
              >
                <option value="">Select employee</option>
                {state.employees.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.id}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date">
              <input
                className={inputClass}
                type="date"
                value={dtrDraft.date}
                onChange={(e) =>
                  setDtrDraft({ ...dtrDraft, date: e.target.value })
                }
              />
            </Field>
            <Field label="In AM">
              <select
                className={inputClass}
                value={dtrDraft.inAm}
                onChange={(e) =>
                  setDtrDraft({ ...dtrDraft, inAm: e.target.value })
                }
              >
                <option value="">Select</option>
                {TIME_OPTIONS.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </Field>
            <Field label="Out AM">
              <select
                className={inputClass}
                value={dtrDraft.outAm}
                onChange={(e) =>
                  setDtrDraft({ ...dtrDraft, outAm: e.target.value })
                }
              >
                <option value="">Select</option>
                {TIME_OPTIONS.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </Field>
            <Field label="In PM">
              <select
                className={inputClass}
                value={dtrDraft.inPm}
                onChange={(e) =>
                  setDtrDraft({ ...dtrDraft, inPm: e.target.value })
                }
              >
                <option value="">Select</option>
                {TIME_OPTIONS.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </Field>
            <Field label="Out PM">
              <select
                className={inputClass}
                value={dtrDraft.outPm}
                onChange={(e) =>
                  setDtrDraft({ ...dtrDraft, outPm: e.target.value })
                }
              >
                <option value="">Select</option>
                {TIME_OPTIONS.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </Field>
            <Field label="Status">
              <select
                className={inputClass}
                value={dtrDraft.status}
                onChange={(e) =>
                  setDtrDraft({ ...dtrDraft, status: e.target.value })
                }
              >
                {STATUS_OPTIONS.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </Field>
            <Field label="Remarks">
              <input
                className={inputClass}
                value={dtrDraft.remarks}
                onChange={(e) =>
                  setDtrDraft({ ...dtrDraft, remarks: e.target.value })
                }
              />
            </Field>
            <div className="grid content-end gap-2 md:col-span-2 md:grid-cols-[1fr_auto_auto] md:items-end">
              <p className="text-sm text-slate-500">
                Calculated hours: {hoursFor(dtrDraft)}
              </p>
              <button
                className={secondaryButtonClass}
                type="button"
                onClick={cancelDtrEdit}
              >
                Cancel
              </button>
              <button className={primaryButtonClass} type="submit">
                {editingDtrId ? "Update Entry" : "Add Entry"}
              </button>
            </div>
          </form>
        </FormModal>
      ) : null}
    </div>
  );
}

function Panel({ title, subtitle, children }) {
  return (
    <section className={panelClass}>
      <div className="mb-4">
        <h2 className="mb-1 text-2xl font-bold text-[#122f4f]">{title}</h2>
        {subtitle ? <p className="text-sm text-slate-500">{subtitle}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Field({ label, children }) {
  return (
    <label className="grid gap-2 text-sm font-semibold text-[#122f4f]">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Info({ title, text }) {
  return (
    <article className={cardClass}>
      <h3 className="text-lg font-bold text-[#122f4f]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
    </article>
  );
}

function Stat({ label, value }) {
  return (
    <article className={cardClass}>
      <span className="text-sm text-slate-500">{label}</span>
      <strong className="mt-2 block text-xl font-bold text-[#122f4f]">
        {value}
      </strong>
    </article>
  );
}

function Table({ columns, rows, footer }) {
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

function ConfirmModal({
  title,
  message,
  confirmLabel,
  danger,
  onCancel,
  onConfirm,
}) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#0b1f36]/45 p-6 backdrop-blur-sm"
      role="presentation"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-115 rounded-3xl border border-slate-900/12 bg-[radial-gradient(circle_at_top_right,rgba(222,140,63,0.16),transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(247,243,236,0.98))] p-6 shadow-[0_28px_60px_rgba(11,31,54,0.28)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="mb-2 text-[0.78rem] font-bold uppercase tracking-[0.16em] text-[#de8c3f]">
          Please Confirm
        </p>
        <h3
          id="confirm-title"
          className="mb-2 text-2xl font-bold text-[#122f4f]"
        >
          {title}
        </h3>
        <p className="text-slate-500 leading-7">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            className={secondaryButtonClass}
            type="button"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className={danger ? dangerButtonClass : primaryButtonClass}
            type="button"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function FormModal({ eyebrow, title, subtitle, children, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#0b1f36]/45 p-6 backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="w-full max-w-190 rounded-3xl border border-slate-900/12 bg-[radial-gradient(circle_at_top_right,rgba(222,140,63,0.16),transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(247,243,236,0.98))] p-6 shadow-[0_28px_60px_rgba(11,31,54,0.28)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-[0.78rem] font-bold uppercase tracking-[0.16em] text-[#de8c3f]">
              {eyebrow}
            </p>
            <h3
              id="form-modal-title"
              className="mb-2 text-2xl font-bold text-[#122f4f]"
            >
              {title}
            </h3>
            {subtitle ? (
              <p className="text-slate-500 leading-7">{subtitle}</p>
            ) : null}
          </div>
          <button
            className="rounded-full border border-slate-900/12 bg-white px-3 py-1.5 text-sm font-semibold text-[#122f4f] transition hover:-translate-y-0.5"
            type="button"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function buildSummary(employees, dtrEntries) {
  return employees
    .map((employee) => {
      const ownEntries = dtrEntries.filter(
        (entry) => entry.employeeId === employee.id,
      );
      const completedHours = ownEntries.reduce(
        (sum, entry) => sum + hoursFor(entry),
        0,
      );
      const requiredHours = Number(employee.requiredHours) || 0;
      const progress = requiredHours ? completedHours / requiredHours : 0;
      const remainingHours = Math.max(requiredHours - completedHours, 0);
      const present = ownEntries.filter(
        (entry) => entry.status === "Present",
      ).length;
      const absent = ownEntries.filter(
        (entry) => entry.status === "Absent",
      ).length;
      const halfDay = ownEntries.filter(
        (entry) => entry.status === "Half Day",
      ).length;
      const excused = ownEntries.filter(
        (entry) => entry.status === "Excused",
      ).length;
      const status =
        completedHours >= requiredHours
          ? "Completed"
          : completedHours === 0
            ? "Not Started"
            : "In Progress";
      const certificate =
        completedHours >= requiredHours
          ? "ELIGIBLE - Ready to Print"
          : `IN PROGRESS - ${remainingHours} hrs remaining`;
      return {
        ...employee,
        completedHours,
        progress,
        remainingHours,
        present,
        absent,
        halfDay,
        excused,
        status,
        certificate,
      };
    })
    .sort(
      (a, b) =>
        b.completedHours - a.completedHours || a.name.localeCompare(b.name),
    );
}

function getTotals(rows) {
  const total = rows.reduce(
    (acc, row) => {
      acc.count += 1;
      acc.requiredHours += row.requiredHours;
      acc.completedHours += row.completedHours;
      acc.remainingHours += row.remainingHours;
      acc.present += row.present;
      acc.absent += row.absent;
      acc.halfDay += row.halfDay;
      acc.eligible += row.completedHours >= row.requiredHours ? 1 : 0;
      acc.averageProgress += row.progress;
      return acc;
    },
    {
      count: 0,
      requiredHours: 0,
      completedHours: 0,
      remainingHours: 0,
      present: 0,
      absent: 0,
      halfDay: 0,
      eligible: 0,
      averageProgress: 0,
    },
  );
  total.averageProgress = total.count ? total.averageProgress / total.count : 0;
  total.completionRate = total.count ? total.eligible / total.count : 0;
  return total;
}

function hoursFor(entry) {
  if (!entry.inAm || !entry.outAm || !entry.inPm || !entry.outPm) return 0;
  const total =
    toHours(entry.outAm) -
    toHours(entry.inAm) +
    toHours(entry.outPm) -
    toHours(entry.inPm);
  return total > 0 ? total : 0;
}

function toHours(value) {
  const [time, suffix] = value.split(" ");
  const [rawHour, minute] = time.split(":").map(Number);
  let hour = rawHour % 12;
  if (suffix === "PM") hour += 12;
  return hour + minute / 60;
}

function weekday(date) {
  return date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
        weekday: "long",
      })
    : "—";
}

function percent(value) {
  return `${Math.round((value || 0) * 100)}%`;
}

function formatLiveDateTime(value) {
  return value.toLocaleString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

function nextEmployeeId(employees) {
  const max = employees.reduce(
    (current, row) => Math.max(current, Number(row.id?.split("-").pop()) || 0),
    0,
  );
  return `EHUB-OJT-${String(max + 1).padStart(3, "0")}`;
}

async function loadState() {
  if (typeof window === "undefined" || !window.indexedDB) return EMPTY_STATE;

  try {
    const db = await openDatabase();
    const saved = await runRequest(db, STORE_NAME, "readonly", (store) =>
      store.get(STATE_RECORD_KEY),
    );
    db.close();
    return normalizeState(saved);
  } catch {
    return EMPTY_STATE;
  }
}

async function saveState(state) {
  if (typeof window === "undefined" || !window.indexedDB) return;

  try {
    const db = await openDatabase();
    await runRequest(db, STORE_NAME, "readwrite", (store) =>
      store.put(state, STATE_RECORD_KEY),
    );
    db.close();
  } catch {
    // Ignore persistence failures so the UI remains usable.
  }
}

function normalizeState(value) {
  return {
    employees: Array.isArray(value?.employees) ? value.employees : [],
    dtrEntries: Array.isArray(value?.dtrEntries) ? value.dtrEntries : [],
  };
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Failed to open IndexedDB."));
  });
}

function runRequest(db, storeName, mode, callback) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const store = transaction.objectStore(storeName);
    const request = callback(store);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("IndexedDB request failed."));
    transaction.onerror = () =>
      reject(transaction.error || new Error("IndexedDB transaction failed."));
  });
}
