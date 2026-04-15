import { useEffect, useMemo, useRef, useState } from "react";
import Panel from "./components/sub-components/Panel";
import Table from "./components/sub-components/Table";
import Employees from "./components/Employees";
import DTR from "./components/DTR";
import Dashboard from "./components/Dashboard";
import Summary from "./components/Summary";
import Certificates from "./components/Certificates";
import Stat from "./components/sub-components/Stat";
import Field from "./components/sub-components/Field";

const DB_NAME = "dtr-tracker-db";
const DB_VERSION = 1;
const STORE_NAME = "app-state";
const STATE_RECORD_KEY = "main";
const BACKUP_HANDLE_KEY = "backup-directory-handle";
const TABS = [
  "Dashboard",
  "Employees",
  "DTR",
  "Certificates",
  "Summary",
  "Data Tools",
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
const DTR_TIME_TEMPLATES = [
  {
    label: "8:00 AM - 12:00 PM / 1:00 PM - 5:00 PM",
    values: {
      inAm: "8:00 AM",
      outAm: "12:00 PM",
      inPm: "1:00 PM",
      outPm: "5:00 PM",
    },
  },
];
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
  const [dtrErrors, setDtrErrors] = useState([]);
  const [toastState, setToastState] = useState(null);
  const [selectedId, setSelectedId] = useState("");
  const [backupDirectoryHandle, setBackupDirectoryHandle] = useState(null);
  const [backupStatus, setBackupStatus] = useState("Backups not set");
  const [isBackingUp, setIsBackingUp] = useState(false);
  const lastSavedSignatureRef = useRef("");
  const skipNextBackupRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([loadState(), loadBackupDirectoryHandle()]).then(
      ([savedState, savedHandle]) => {
      if (cancelled) return;
      setState(savedState);
      setSelectedId(savedState.employees[0]?.id || "");
      setEmployeeDraft({
        ...EMPTY_EMPLOYEE,
        id: nextEmployeeId(savedState.employees),
      });
      setBackupDirectoryHandle(savedHandle);
      lastSavedSignatureRef.current = stateSignature(savedState);
      setIsHydrated(true);
      },
    );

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
    if (backupDirectoryHandle) {
      setBackupStatus((current) =>
        current === "Backups not set" ? "Backup folder connected" : current,
      );
    }
  }, [backupDirectoryHandle, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    const signature = stateSignature(state);
    if (signature === lastSavedSignatureRef.current) return;

    lastSavedSignatureRef.current = signature;
    saveState(state);

    if (skipNextBackupRef.current) {
      skipNextBackupRef.current = false;
      return;
    }

    if (backupDirectoryHandle) {
      void writeAutomaticBackup(backupDirectoryHandle, state, setBackupStatus, setIsBackingUp);
    } else {
      setBackupStatus("Backups not set");
    }
  }, [backupDirectoryHandle, isHydrated, state]);

  useEffect(() => {
    if (!toastState) return;
    const timer = window.setTimeout(() => {
      setToastState(null);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [toastState]);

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
    setDtrErrors([]);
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
    const errors = validateDtrDraft(dtrDraft, state.employees);
    if (errors.length) {
      setDtrErrors(errors);
      setToastState({
        tone: "error",
        title: "Unable to save DTR entry",
        messages: errors,
      });
      return;
    }
    const normalizedDraft = normalizeDtrDraft(dtrDraft);
    const nextEntry = editingDtrId
      ? { id: editingDtrId, ...normalizedDraft }
      : { id: String(Date.now()), ...normalizedDraft };
    setState((current) => ({
      ...current,
      dtrEntries: editingDtrId
        ? current.dtrEntries.map((row) =>
            row.id === editingDtrId ? nextEntry : row,
          )
        : [nextEntry, ...current.dtrEntries],
    }));
    setSelectedId(normalizedDraft.employeeId);
    setEditingDtrId("");
    setDtrErrors([]);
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
    setDtrErrors([]);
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
          setDtrErrors([]);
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
    setDtrErrors([]);
  };

  const exportExcel = async () => {
    const { default: ExcelJS } = await import("exceljs");
    const response = await fetch("/OJT_Tracker_template.xlsx");

    if (!response.ok) {
      throw new Error("Failed to load the Excel template.");
    }

    const workbook = new ExcelJS.Workbook();
    const templateBuffer = await response.arrayBuffer();
    await workbook.xlsx.load(templateBuffer);

    const employeesSheet = workbook.getWorksheet("Employees");
    const dtrSheet = workbook.getWorksheet("DTR");
    const dashboardSheet = workbook.getWorksheet("Dashboard");
    const listsSheet = workbook.getWorksheet("Lists");
    const instructionsSheet = workbook.getWorksheet("Instructions");
    const certificatesSheet = workbook.getWorksheet("Certificates");

    fillEmployeesSheet(employeesSheet, state.employees);
    fillDtrSheet(dtrSheet, state.dtrEntries);
    fillEmployeeListSheet(listsSheet, state.employees);
    configureDashboardSheet(
      dashboardSheet,
      state.employees,
      selectedId || state.employees[0]?.id || "",
    );

    if (instructionsSheet) instructionsSheet.state = "hidden";
    if (certificatesSheet) certificatesSheet.state = "hidden";

    workbook.calcProperties.fullCalcOnLoad = true;
    workbook.calcProperties.forceFullCalc = true;

    const output = await workbook.xlsx.writeBuffer();
    downloadWorkbook(output, `dtr-tracker-${timestampForFilename()}.xlsx`);
  };

  const chooseBackupFolder = async () => {
    if (!window.showDirectoryPicker) {
      setBackupStatus("Backup folders need Chrome or Edge");
      return;
    }

    try {
      const directoryHandle = await window.showDirectoryPicker({
        id: "dtr-tracker-backups",
        mode: "readwrite",
      });
      await saveBackupDirectoryHandle(directoryHandle);
      setBackupDirectoryHandle(directoryHandle);
      await writeAutomaticBackup(directoryHandle, state, setBackupStatus, setIsBackingUp);
    } catch (error) {
      if (error?.name !== "AbortError") {
        setBackupStatus("Backup folder access was not saved");
      }
    }
  };

  const restoreFromBackup = async () => {
    if (!window.showOpenFilePicker) {
      setBackupStatus("Backup restore needs Chrome or Edge");
      return;
    }

    try {
      const fileHandles = await window.showOpenFilePicker({
        id: "dtr-tracker-restore",
        multiple: true,
        types: [
          {
            description: "CSV backups",
            accept: { "text/csv": [".csv"] },
          },
        ],
      });
      const handlesToRead = await withMatchingBackupFiles(
        fileHandles,
        backupDirectoryHandle,
      );
      const nextState = await readStateFromBackupFiles(handlesToRead);
      if (!nextState.employees.length && !nextState.dtrEntries.length) {
        setBackupStatus("Selected CSV files were empty");
        return;
      }

      setConfirmState({
        title: "Restore Backup Data?",
        message:
          "This will replace the current employees and DTR records with the selected CSV backup files.",
        confirmLabel: "Restore Backup",
        danger: true,
        onConfirm: () => {
          skipNextBackupRef.current = true;
          setState(nextState);
          setSelectedId(nextState.employees[0]?.id || "");
          setEditingEmployeeId("");
          setEditingDtrId("");
          setEmployeeModalOpen(false);
          setDtrModalOpen(false);
          setEmployeeDraft({
            ...EMPTY_EMPLOYEE,
            id: nextEmployeeId(nextState.employees),
          });
          setDtrDraft(EMPTY_DTR);
          setBackupStatus("Backup restored to IndexedDB");
          setConfirmState(null);
        },
      });
    } catch (error) {
      if (error?.name !== "AbortError") {
        setBackupStatus("Backup restore was cancelled or invalid");
      }
    }
  };

  return (
    <div className="mx-auto max-w-360 p-4 md:p-6">
      {toastState ? (
        <Toast
          tone={toastState.tone}
          title={toastState.title}
          messages={toastState.messages}
          onClose={() => setToastState(null)}
        />
      ) : null}

      <header className="grid gap-5 rounded-[28px] bg-[radial-gradient(circle_at_top_right,rgba(222,140,63,0.35),transparent_30%),linear-gradient(135deg,#122f4f_0%,#0b1f36_100%)] p-7 text-white shadow-[0_18px_36px_rgba(18,47,79,0.12)] lg:grid-cols-[1.6fr_1fr]">
        <div className="flex">
          <img src="favicon2.png" className="max-w-45 h-auto" />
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
        <Employees
          employees={state.employees}
          nextEmployeeIdLabel={nextEmployeeId(state.employees)}
          onAddEmployee={openAddEmployeeModal}
          onEditEmployee={startEmployeeEdit}
          onDeleteEmployee={deleteEmployee}
        />
      )}

      {tab === "DTR" && (
        <DTR
          onAddDtrModal={openAddDtrModal}
          dtrEntries={state.dtrEntries}
          weekday={weekday}
          hoursFor={hoursFor}
          formatHours={formatHours}
          onStartDtrEdit={startDtrEdit}
          onDeleteDtr={deleteDtr}
        />
      )}

      {tab === "Dashboard" && selected ? (
        <Dashboard
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          summary={summary}
          selected={selected}
          percent={percent}
          recent={recent}
          attendanceEntries={state.dtrEntries.filter(
            (row) => row.employeeId === selected?.id,
          )}
          weekday={weekday}
          hoursFor={hoursFor}
          formatHours={formatHours}
        />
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
        <Summary
          summary={summary}
          totals={totals}
          percent={percent}
          formatHours={formatHours}
        />
      )}

      {tab === "Certificates" && (
        <Certificates
          totals={totals}
          summary={summary}
          percent={percent}
          formatHours={formatHours}
        />
      )}

      {tab === "Data Tools" && (
        <Panel
          title="Data Tools"
          subtitle="Manage Excel exports, local browser backups, and CSV recovery in one place."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <article className={cardClass}>
              <p className="text-[0.78rem] font-bold uppercase tracking-[0.16em] text-[#de8c3f]">
                Excel Export
              </p>
              <h3 className="mt-2 text-xl font-bold text-[#122f4f]">
                Download the workbook template
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Generate the styled Excel tracker with the current employees, DTR entries, dashboard formulas, and summary data.
              </p>
              <button
                className={`${primaryButtonClass} mt-5`}
                type="button"
                onClick={exportExcel}
              >
                Export Excel
              </button>
            </article>

            <article className={cardClass}>
              <p className="text-[0.78rem] font-bold uppercase tracking-[0.16em] text-[#de8c3f]">
                Browser Backups
              </p>
              <h3 className="mt-2 text-xl font-bold text-[#122f4f]">
                Auto-save CSV backups
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Pick a folder once and the app will keep writing fresh CSV backups there whenever employee or attendance data changes.
              </p>
              <p className="mt-4 rounded-[16px] border border-slate-900/10 bg-white/75 px-4 py-3 text-sm font-semibold text-[#122f4f]">
                {isBackingUp ? "Saving backup..." : backupStatus}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  className={secondaryButtonClass}
                  type="button"
                  onClick={chooseBackupFolder}
                >
                  {backupDirectoryHandle
                    ? "Change Backup Folder"
                    : "Choose Backup Folder"}
                </button>
                <button
                  className={secondaryButtonClass}
                  type="button"
                  onClick={restoreFromBackup}
                >
                  Restore Backup
                </button>
              </div>
            </article>
          </div>
        </Panel>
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
          <form className="grid gap-3 md:grid-cols-2" onSubmit={saveEmployee}>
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
              <SearchableSelect
                value={dtrDraft.employeeId}
                options={state.employees.map((row) => ({
                  value: row.id,
                  label: `(${row.id}) ${row.name}`,
                  hint: row.department || "",
                }))}
                placeholder="Search employee ID or full name"
                onChange={(nextValue) =>
                  setDtrDraft({ ...dtrDraft, employeeId: nextValue })
                }
              />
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
              <SearchableSelect
                value={dtrDraft.inAm}
                options={TIME_OPTIONS.map((value) => ({
                  value,
                  label: value,
                }))}
                placeholder="Search or choose time"
                onChange={(nextValue) =>
                  setDtrDraft({ ...dtrDraft, inAm: nextValue })
                }
              />
            </Field>
            <Field label="Out AM">
              <SearchableSelect
                value={dtrDraft.outAm}
                options={TIME_OPTIONS.map((value) => ({
                  value,
                  label: value,
                }))}
                placeholder="Search or choose time"
                onChange={(nextValue) =>
                  setDtrDraft({ ...dtrDraft, outAm: nextValue })
                }
              />
            </Field>
            <div className="md:col-span-2">
              <div className="rounded-[18px] border border-slate-900/10 bg-white/80 px-4 py-4">
                <p className="text-[0.78rem] font-bold uppercase tracking-[0.16em] text-[#de8c3f]">
                  Time Templates
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Apply a standard schedule when a trainee should only use an approved time-in and time-out pattern.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {DTR_TIME_TEMPLATES.map((template) => (
                    <button
                      key={template.label}
                      className={secondaryButtonClass}
                      type="button"
                      onClick={() =>
                        setDtrDraft((current) => ({
                          ...current,
                          ...template.values,
                        }))
                      }
                    >
                      {template.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <Field label="In PM">
              <SearchableSelect
                value={dtrDraft.inPm}
                options={TIME_OPTIONS.map((value) => ({
                  value,
                  label: value,
                }))}
                placeholder="Search or choose time"
                onChange={(nextValue) =>
                  setDtrDraft({ ...dtrDraft, inPm: nextValue })
                }
              />
            </Field>
            <Field label="Out PM">
              <SearchableSelect
                value={dtrDraft.outPm}
                options={TIME_OPTIONS.map((value) => ({
                  value,
                  label: value,
                }))}
                placeholder="Search or choose time"
                onChange={(nextValue) =>
                  setDtrDraft({ ...dtrDraft, outPm: nextValue })
                }
              />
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
                Calculated hours: {formatHours(hoursFor(dtrDraft))}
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

// function Field({ label, children }) {
//   return (
//     <label className="grid gap-2 text-sm font-semibold text-[#122f4f]">
//       <span>{label}</span>
//       {children}
//     </label>
//   );
// }

// function Info({ title, text }) {
//   return (
//     <article className={cardClass}>
//       <h3 className="text-lg font-bold text-[#122f4f]">{title}</h3>
//       <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
//     </article>
//   );
// }

// function Stat({ label, value }) {
//   return (
//     <article className={cardClass}>
//       <span className="text-sm text-slate-500">{label}</span>
//       <strong className="mt-2 block text-xl font-bold text-[#122f4f]">
//         {value}
//       </strong>
//     </article>
//   );
// }

// function Table({ columns, rows, footer }) {
//   return (
//     <div className="overflow-auto rounded-[18px] border border-slate-900/12">
//       <table className="min-w-245 w-full border-collapse">
//         <thead>
//           <tr>
//             {columns.map((value) => (
//               <th
//                 key={value}
//                 className="bg-[#122f4f] px-3 py-3.5 text-left text-sm font-semibold text-white"
//               >
//                 {value}
//               </th>
//             ))}
//           </tr>
//         </thead>
//         <tbody>
//           {rows.map((row, index) => (
//             <tr key={index} className="even:bg-slate-900/3">
//               {row.map((value, cell) => (
//                 <td
//                   key={cell}
//                   className="border-b border-slate-900/8 px-3 py-3.5 text-sm text-slate-700 align-top"
//                 >
//                   {value}
//                 </td>
//               ))}
//             </tr>
//           ))}
//         </tbody>
//         {footer ? (
//           <tfoot>
//             <tr>
//               {footer.map((value, index) => (
//                 <td
//                   key={index}
//                   className="bg-[#de8c3f]/14 px-3 py-3.5 text-sm font-semibold text-slate-800"
//                 >
//                   {value}
//                 </td>
//               ))}
//             </tr>
//           </tfoot>
//         ) : null}
//       </table>
//     </div>
//   );
// }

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

function Toast({ tone, title, messages, onClose }) {
  const toneClass =
    tone === "error"
      ? "border-[#b13f2a]/25 bg-[linear-gradient(180deg,rgba(255,245,242,0.98),rgba(255,236,229,0.98))] text-[#8f2f21]"
      : "border-slate-900/10 bg-white text-[#122f4f]";

  return (
    <div className="pointer-events-none fixed inset-x-0 top-6 z-[70] flex justify-center px-4">
      <div
        className={`pointer-events-auto w-full max-w-2xl rounded-[22px] border px-5 py-4 shadow-[0_22px_44px_rgba(11,31,54,0.18)] animate-[toast-slide_220ms_ease-out] ${toneClass}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-base font-bold">{title}</p>
            {messages?.length ? (
              <ul className="mt-2 list-disc pl-5 text-sm leading-6">
                {messages.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            ) : null}
          </div>
          <button
            className="rounded-full border border-current/15 px-3 py-1 text-sm font-semibold"
            type="button"
            onClick={onClose}
          >
            Close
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

function SearchableSelect({
  value,
  options,
  onChange,
  placeholder,
}) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const selectedOption = options.find((option) => option.value === value);
    setQuery(selectedOption?.label || value || "");
  }, [value]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) return options;

    return options.filter((option) =>
      `${option.value} ${option.label} ${option.hint || ""}`
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [options, query]);

  const commitValue = (nextValue) => {
    onChange(nextValue.trim());
  };

  return (
    <div ref={containerRef} className="relative">
      <input
        className={inputClass}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => {
          commitValue(query);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            const selectedOption = options.find((option) => option.value === value);
            setQuery(selectedOption?.label || value || "");
            setIsOpen(false);
          }
          if (event.key === "Enter") {
            event.preventDefault();
            commitValue(query);
            setIsOpen(false);
          }
        }}
        placeholder={placeholder}
      />
      {isOpen ? (
        <div className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-[18px] border border-slate-900/10 bg-white p-2 shadow-[0_18px_36px_rgba(18,47,79,0.16)]">
          {filteredOptions.length ? (
            filteredOptions.map((option) => (
              <button
                key={option.value}
                className="flex w-full flex-col rounded-[14px] px-3 py-2 text-left transition hover:bg-[#fff2e2]"
                type="button"
                onClick={() => {
                  commitValue(option.value);
                  setQuery(option.label);
                  setIsOpen(false);
                }}
              >
                <span className="font-semibold text-[#122f4f]">
                  {option.label}
                </span>
                {option.hint ? (
                  <span className="text-sm text-slate-500">{option.hint}</span>
                ) : null}
              </button>
            ))
          ) : (
            <p className="px-3 py-3 text-sm text-slate-500">
              No matching options found.
            </p>
          )}
        </div>
      ) : null}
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
          : `IN PROGRESS - ${formatHours(remainingHours)} hrs remaining`;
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
  const morningHours =
    entry.inAm && entry.outAm ? toHours(entry.outAm) - toHours(entry.inAm) : 0;
  const afternoonHours =
    entry.inPm && entry.outPm ? toHours(entry.outPm) - toHours(entry.inPm) : 0;
  const total = morningHours + afternoonHours;
  return total > 0 ? total : 0;
}

function validateDtrDraft(dtrDraft, employees) {
  const errors = [];
  const knownEmployee = employees.some((row) => row.id === dtrDraft.employeeId);
  const inAm = normalizeTimeInput(dtrDraft.inAm);
  const outAm = normalizeTimeInput(dtrDraft.outAm);
  const inPm = normalizeTimeInput(dtrDraft.inPm);
  const outPm = normalizeTimeInput(dtrDraft.outPm);

  if (!dtrDraft.employeeId) {
    errors.push("Employee ID is required.");
  } else if (!knownEmployee) {
    errors.push("Employee ID must match an existing employee.");
  }

  if (!dtrDraft.date) {
    errors.push("Date is required.");
  }

  if (dtrDraft.inAm && !inAm) {
    errors.push("In AM uses an invalid time format. Use values like 8:00 AM.");
  }
  if (dtrDraft.outAm && !outAm) {
    errors.push("Out AM uses an invalid time format. Use values like 12:00 PM.");
  }
  if (dtrDraft.inPm && !inPm) {
    errors.push("In PM uses an invalid time format. Use values like 1:00 PM.");
  }
  if (dtrDraft.outPm && !outPm) {
    errors.push("Out PM uses an invalid time format. Use values like 5:00 PM.");
  }

  if ((dtrDraft.inAm && !dtrDraft.outAm) || (!dtrDraft.inAm && dtrDraft.outAm)) {
    errors.push("AM attendance needs both In AM and Out AM.");
  }
  if ((dtrDraft.inPm && !dtrDraft.outPm) || (!dtrDraft.inPm && dtrDraft.outPm)) {
    errors.push("PM attendance needs both In PM and Out PM.");
  }
  if (!dtrDraft.inAm && !dtrDraft.outAm && !dtrDraft.inPm && !dtrDraft.outPm) {
    errors.push("Enter at least one complete AM or PM time range.");
  }

  if (inAm && outAm && toHours(outAm) <= toHours(inAm)) {
    errors.push("Out AM must be later than In AM.");
  }
  if (inPm && outPm && toHours(outPm) <= toHours(inPm)) {
    errors.push("Out PM must be later than In PM.");
  }

  return errors;
}

function normalizeDtrDraft(dtrDraft) {
  return {
    ...dtrDraft,
    employeeId: dtrDraft.employeeId.trim(),
    inAm: normalizeTimeInput(dtrDraft.inAm),
    outAm: normalizeTimeInput(dtrDraft.outAm),
    inPm: normalizeTimeInput(dtrDraft.inPm),
    outPm: normalizeTimeInput(dtrDraft.outPm),
    remarks: dtrDraft.remarks.trim(),
  };
}

function normalizeTimeInput(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";

  const match = raw.match(/^(\d{1,2}):([0-5]\d)\s*([AaPp][Mm])$/);
  if (!match) return "";

  const hour = Number(match[1]);
  const minute = match[2];
  const suffix = match[3].toUpperCase();

  if (hour < 1 || hour > 12) return "";
  return `${hour}:${minute} ${suffix}`;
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

function formatHours(value) {
  const amount = Number(value) || 0;
  return amount.toFixed(2);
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

async function loadBackupDirectoryHandle() {
  if (typeof window === "undefined" || !window.indexedDB) return null;

  try {
    const db = await openDatabase();
    const handle = await runRequest(db, STORE_NAME, "readonly", (store) =>
      store.get(BACKUP_HANDLE_KEY),
    );
    db.close();
    return handle || null;
  } catch {
    return null;
  }
}

async function saveBackupDirectoryHandle(handle) {
  if (typeof window === "undefined" || !window.indexedDB) return;

  try {
    const db = await openDatabase();
    await runRequest(db, STORE_NAME, "readwrite", (store) =>
      store.put(handle, BACKUP_HANDLE_KEY),
    );
    db.close();
  } catch {
    // Ignore so the app still works without automatic backups.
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

async function writeAutomaticBackup(directoryHandle, state, setBackupStatus, setIsBackingUp) {
  if (!directoryHandle) return;

  setIsBackingUp(true);

  try {
    const permission = await ensureDirectoryPermission(directoryHandle);
    if (permission !== "granted") {
      setBackupStatus("Backup folder permission is needed");
      return;
    }

    const backupsDirectory = await directoryHandle.getDirectoryHandle(
      "dtr-tracker-backups",
      { create: true },
    );
    const latestDirectory = await backupsDirectory.getDirectoryHandle("latest", {
      create: true,
    });
    const snapshotsDirectory = await backupsDirectory.getDirectoryHandle(
      "snapshots",
      { create: true },
    );

    const employeesCsv = employeesToCsv(state.employees);
    const dtrCsv = dtrToCsv(state.dtrEntries);
    const timestamp = timestampForFilename();

    await Promise.all([
      writeTextFile(latestDirectory, "employees-latest.csv", employeesCsv),
      writeTextFile(latestDirectory, "dtr-latest.csv", dtrCsv),
      writeTextFile(snapshotsDirectory, `employees-${timestamp}.csv`, employeesCsv),
      writeTextFile(snapshotsDirectory, `dtr-${timestamp}.csv`, dtrCsv),
    ]);

    setBackupStatus(`Backup saved ${formatBackupTime(new Date())}`);
  } catch {
    setBackupStatus("Automatic backup failed");
  } finally {
    setIsBackingUp(false);
  }
}

async function ensureDirectoryPermission(directoryHandle) {
  if (!directoryHandle) return "denied";
  if (!directoryHandle.queryPermission) return "granted";

  const options = { mode: "readwrite" };
  const current = await directoryHandle.queryPermission(options);
  if (current === "granted") return current;
  return directoryHandle.requestPermission(options);
}

async function writeTextFile(directoryHandle, filename, contents) {
  const fileHandle = await directoryHandle.getFileHandle(filename, {
    create: true,
  });
  const writable = await fileHandle.createWritable();
  await writable.write(contents);
  await writable.close();
}

async function readStateFromBackupFiles(fileHandles) {
  const parsed = {
    employees: [],
    dtrEntries: [],
  };

  for (const handle of fileHandles) {
    const file = await handle.getFile();
    const text = await file.text();
    const normalizedName = file.name.toLowerCase();

    if (normalizedName.includes("employee")) {
      parsed.employees = parseEmployeesCsv(text);
    } else if (normalizedName.includes("dtr")) {
      parsed.dtrEntries = parseDtrCsv(text);
    }
  }

  return parsed;
}

async function withMatchingBackupFiles(fileHandles, backupDirectoryHandle) {
  const handles = [...fileHandles];
  const names = new Set();

  for (const handle of handles) {
    const file = await handle.getFile();
    names.add(file.name.toLowerCase());
  }

  for (const handle of [...handles]) {
    const file = await handle.getFile();
    const companion = await findCompanionBackupHandle(
      file.name,
      names,
      backupDirectoryHandle,
    );
    if (!companion) continue;

    const companionFile = await companion.getFile();
    const lowerName = companionFile.name.toLowerCase();
    if (!names.has(lowerName)) {
      names.add(lowerName);
      handles.push(companion);
    }
  }

  return handles;
}

async function findCompanionBackupHandle(
  filename,
  selectedNames,
  backupDirectoryHandle,
) {
  if (!backupDirectoryHandle) return null;

  const lowerName = filename.toLowerCase();
  const counterpartName = lowerName.startsWith("employees-")
    ? lowerName.replace(/^employees-/, "dtr-")
    : lowerName.startsWith("dtr-")
      ? lowerName.replace(/^dtr-/, "employees-")
      : "";

  if (!counterpartName || selectedNames.has(counterpartName)) return null;

  try {
    const backupsDirectory = await backupDirectoryHandle.getDirectoryHandle(
      "dtr-tracker-backups",
    );
    const directoryName = lowerName.includes("-latest.")
      ? "latest"
      : "snapshots";
    const targetDirectory =
      await backupsDirectory.getDirectoryHandle(directoryName);
    return targetDirectory.getFileHandle(counterpartName);
  } catch {
    return null;
  }
}

function stateSignature(state) {
  return JSON.stringify({
    employees: [...state.employees].sort((left, right) => left.id.localeCompare(right.id)),
    dtrEntries: [...state.dtrEntries].sort((left, right) =>
      `${left.employeeId}-${left.date}-${left.id}`.localeCompare(
        `${right.employeeId}-${right.date}-${right.id}`,
      ),
    ),
  });
}

function fillEmployeesSheet(sheet, employees) {
  if (!sheet) return;

  sheet.views = [
    {
      state: "frozen",
      ySplit: 3,
      topLeftCell: "A4",
      activeCell: "A4",
      showGridLines: false,
      zoomScale: 100,
      zoomScaleNormal: 100,
      workbookViewId: 0,
    },
  ];

  for (let row = 4; row <= 1003; row += 1) {
    for (let column = 1; column <= 7; column += 1) {
      sheet.getRow(row).getCell(column).value = null;
    }
  }

  employees.slice(0, 1000).forEach((employee, index) => {
    const row = sheet.getRow(4 + index);
    row.getCell(1).value = employee.id || "";
    row.getCell(2).value = employee.name || "";
    row.getCell(3).value = employee.department || "";
    row.getCell(4).value = Number(employee.requiredHours) || 0;
    row.getCell(5).value = employee.allowedSaturday || "";
    row.getCell(6).value = employee.email || "";
    row.getCell(7).value = employee.dateStarted || "";
  });
}

function fillDtrSheet(sheet, dtrEntries) {
  if (!sheet) return;

  sheet.views = [
    {
      state: "frozen",
      ySplit: 2,
      topLeftCell: "A3",
      activeCell: "A3",
      showGridLines: false,
      zoomScale: 100,
      zoomScaleNormal: 100,
      workbookViewId: 0,
    },
  ];

  const sortedEntries = [...dtrEntries]
    .filter((entry) => entry.employeeId && entry.date)
    .sort(
      (left, right) =>
        left.employeeId.localeCompare(right.employeeId) ||
        left.date.localeCompare(right.date) ||
        String(left.id).localeCompare(String(right.id)),
    );

  for (let row = 3; row <= 2002; row += 1) {
    const currentRow = sheet.getRow(row);
    currentRow.getCell(1).value = null;
    currentRow.getCell(3).value = null;
    currentRow.getCell(5).value = null;
    currentRow.getCell(6).value = null;
    currentRow.getCell(7).value = null;
    currentRow.getCell(8).value = null;
    currentRow.getCell(10).value = null;
    currentRow.getCell(11).value = null;
  }

  sortedEntries.slice(0, 2000).forEach((entry, index) => {
    const row = sheet.getRow(3 + index);
    row.getCell(1).value = entry.employeeId || "";
    row.getCell(3).value = toExcelDate(entry.date);
    row.getCell(5).value = entry.inAm || null;
    row.getCell(6).value = entry.outAm || null;
    row.getCell(7).value = entry.inPm || null;
    row.getCell(8).value = entry.outPm || null;
    row.getCell(10).value = entry.status || "";
    row.getCell(11).value = entry.remarks || null;
  });
}

function fillEmployeeListSheet(sheet, employees) {
  if (!sheet) return;

  for (let row = 1; row <= 1000; row += 1) {
    sheet.getRow(row).getCell(1).value = null;
  }

  if (!employees.length) {
    sheet.getCell("A1").value = "";
    return;
  }

  employees.slice(0, 1000).forEach((employee, index) => {
    sheet.getRow(1 + index).getCell(1).value = employee.id || "";
  });
}

function configureDashboardSheet(sheet, employees, selectedEmployeeId) {
  if (!sheet) return;

  const lastListRow = Math.max(employees.length, 1);
  const employeeId = employees.some((row) => row.id === selectedEmployeeId)
    ? selectedEmployeeId
    : employees[0]?.id || "";

  sheet.getCell("E4").value = employeeId;
  sheet.getCell("E4").dataValidation = {
    type: "list",
    allowBlank: employees.length === 0,
    showErrorMessage: true,
    formulae: [`Lists!$A$1:$A$${lastListRow}`],
  };
}

function toExcelDate(value) {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

function timestampForFilename() {
  const value = new Date();
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
    String(value.getHours()).padStart(2, "0"),
    String(value.getMinutes()).padStart(2, "0"),
    String(value.getSeconds()).padStart(2, "0"),
  ].join("-");
}

function formatBackupTime(value) {
  return value.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function employeesToCsv(employees) {
  return toCsv(
    [
      "id",
      "name",
      "department",
      "requiredHours",
      "allowedSaturday",
      "email",
      "dateStarted",
    ],
    employees.map((employee) => [
      employee.id,
      employee.name,
      employee.department,
      Number(employee.requiredHours) || 0,
      employee.allowedSaturday,
      employee.email,
      employee.dateStarted,
    ]),
  );
}

function dtrToCsv(dtrEntries) {
  return toCsv(
    [
      "id",
      "employeeId",
      "date",
      "inAm",
      "outAm",
      "inPm",
      "outPm",
      "status",
      "remarks",
    ],
    dtrEntries.map((entry) => [
      entry.id,
      entry.employeeId,
      entry.date,
      entry.inAm,
      entry.outAm,
      entry.inPm,
      entry.outPm,
      entry.status,
      entry.remarks,
    ]),
  );
}

function toCsv(headers, rows) {
  return [headers, ...rows]
    .map((row) => row.map((value) => escapeCsvCell(value ?? "")).join(","))
    .join("\n");
}

function escapeCsvCell(value) {
  const text = String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

function parseEmployeesCsv(text) {
  const [headers, ...rows] = parseCsv(text);
  const headerMap = createHeaderMap(headers);

  return rows
    .filter((row) => row.some((value) => value.trim()))
    .map((row) => ({
      id: getCsvValue(row, headerMap, "id"),
      name: getCsvValue(row, headerMap, "name"),
      department: getCsvValue(row, headerMap, "department") || "ECT",
      requiredHours: Number(getCsvValue(row, headerMap, "requiredHours")) || 0,
      allowedSaturday:
        getCsvValue(row, headerMap, "allowedSaturday") || "No",
      email: getCsvValue(row, headerMap, "email"),
      dateStarted: getCsvValue(row, headerMap, "dateStarted"),
    }))
    .filter((row) => row.id && row.name);
}

function parseDtrCsv(text) {
  const [headers, ...rows] = parseCsv(text);
  const headerMap = createHeaderMap(headers);

  return rows
    .filter((row) => row.some((value) => value.trim()))
    .map((row, index) => ({
      id: getCsvValue(row, headerMap, "id") || `restored-${Date.now()}-${index}`,
      employeeId: getCsvValue(row, headerMap, "employeeId"),
      date: getCsvValue(row, headerMap, "date"),
      inAm: getCsvValue(row, headerMap, "inAm"),
      outAm: getCsvValue(row, headerMap, "outAm"),
      inPm: getCsvValue(row, headerMap, "inPm"),
      outPm: getCsvValue(row, headerMap, "outPm"),
      status: getCsvValue(row, headerMap, "status") || "Present",
      remarks: getCsvValue(row, headerMap, "remarks"),
    }))
    .filter((row) => row.employeeId && row.date);
}

function parseCsv(text) {
  const rows = [];
  let currentRow = [];
  let currentValue = "";
  let insideQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const nextCharacter = text[index + 1];

    if (character === '"') {
      if (insideQuotes && nextCharacter === '"') {
        currentValue += '"';
        index += 1;
      } else {
        insideQuotes = !insideQuotes;
      }
      continue;
    }

    if (character === "," && !insideQuotes) {
      currentRow.push(currentValue);
      currentValue = "";
      continue;
    }

    if ((character === "\n" || character === "\r") && !insideQuotes) {
      if (character === "\r" && nextCharacter === "\n") {
        index += 1;
      }
      currentRow.push(currentValue);
      rows.push(currentRow);
      currentRow = [];
      currentValue = "";
      continue;
    }

    currentValue += character;
  }

  if (currentValue || currentRow.length) {
    currentRow.push(currentValue);
    rows.push(currentRow);
  }

  return rows;
}

function createHeaderMap(headers = []) {
  return headers.reduce((map, header, index) => {
    map[header] = index;
    return map;
  }, {});
}

function getCsvValue(row, headerMap, key) {
  const index = headerMap[key];
  return index === undefined ? "" : row[index] || "";
}

function downloadWorkbook(buffer, filename) {
  const blob = new Blob(
    [
      buffer instanceof ArrayBuffer
        ? buffer
        : buffer.buffer.slice(
            buffer.byteOffset,
            buffer.byteOffset + buffer.byteLength,
          ),
    ],
    {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  );
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}
