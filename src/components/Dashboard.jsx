import { useEffect, useMemo, useRef, useState } from "react";
import Panel from "./sub-components/Panel";
import Table from "./sub-components/Table";
import Field from "./sub-components/Field";
import Stat from "./sub-components/Stat";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function Dashboard({
  selectedId,
  setSelectedId,
  summary,
  selected,
  percent,
  recent,
  attendanceEntries,
  weekday,
  hoursFor,
  formatHours,
}) {
  const [employeeSearch, setEmployeeSearch] = useState(
    `(${selected.id}) ${selected.name}`,
  );
  const [isEmployeeMenuOpen, setIsEmployeeMenuOpen] = useState(false);
  const employeePickerRef = useRef(null);

  useEffect(() => {
    setEmployeeSearch(`(${selected.id}) ${selected.name}`);
  }, [selected.id, selected.name]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!employeePickerRef.current?.contains(event.target)) {
        setIsEmployeeMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const availableYears = useMemo(() => {
    const years = new Set(
      attendanceEntries.map((row) => Number(row.date?.slice(0, 4))).filter(Boolean),
    );

    if (selected.dateStarted) {
      years.add(Number(selected.dateStarted.slice(0, 4)));
    }

    years.add(new Date().getFullYear());
    return [...years].sort((left, right) => right - left);
  }, [attendanceEntries, selected.dateStarted]);

  const [calendarYear, setCalendarYear] = useState(() => new Date().getFullYear());

  const resolvedYear = availableYears.includes(calendarYear)
    ? calendarYear
    : availableYears[0];

  const attendanceByDate = useMemo(
    () =>
      attendanceEntries.reduce((map, row) => {
        if (row.date) {
          map[row.date] = row;
        }
        return map;
      }, {}),
    [attendanceEntries],
  );

  const filteredEmployees = useMemo(() => {
    const normalizedSearch = employeeSearch.trim().toLowerCase();

    if (!normalizedSearch) return summary;

    return summary.filter((row) =>
      `${row.id} ${row.name}`.toLowerCase().includes(normalizedSearch),
    );
  }, [employeeSearch, summary]);

  return (
    <div className="grid gap-5">
      <Panel
        title="OJT Trainee Dashboard"
        subtitle="Select an employee to view their complete OJT summary."
      >
        <div className="mb-5 py-3">
          <div className="flex flex-wrap items-end gap-4 xl:gap-6">
            <div className="min-w-0 max-w-3xl">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#de8c3f]">
                {selected.department || "Department not set"}
              </p>
              <h3 className="mt-2 truncate text-2xl font-bold text-[#122f4f] md:text-3xl">
                {selected.name}
              </h3>
              <p className="mt-1 text-sm font-semibold tracking-[0.08em] text-slate-500">
                {selected.id}
              </p>
            </div>
            <div
              ref={employeePickerRef}
              className="relative w-full max-w-md lg:w-96 lg:self-center"
            >
              <label className="grid gap-2 text-sm font-semibold text-[#122f4f]">
                <span>Employee</span>
                <input
                  className="w-full rounded-[14px] border border-slate-900/12 bg-white px-3.5 py-3 text-slate-900 outline-none transition focus:border-[#de8c3f] focus:ring-2 focus:ring-[#de8c3f]/25 disabled:cursor-not-allowed disabled:bg-slate-100"
                  value={employeeSearch}
                  onChange={(e) => {
                    setEmployeeSearch(e.target.value);
                    setIsEmployeeMenuOpen(true);
                  }}
                  onFocus={() => setIsEmployeeMenuOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setIsEmployeeMenuOpen(false);
                      setEmployeeSearch(`(${selected.id}) ${selected.name}`);
                    }
                  }}
                  placeholder="Search employee ID or full name"
                />
              </label>
              {isEmployeeMenuOpen ? (
                <div className="absolute z-20 mt-2 max-h-72 w-full overflow-auto rounded-[18px] border border-slate-900/10 bg-white p-2 shadow-[0_18px_36px_rgba(18,47,79,0.16)]">
                  {filteredEmployees.length ? (
                    filteredEmployees.map((row) => (
                      <button
                        key={row.id}
                        className="flex w-full flex-col rounded-[14px] px-3 py-2 text-left transition hover:bg-[#fff2e2]"
                        type="button"
                        onClick={() => {
                          setSelectedId(row.id);
                          setEmployeeSearch(`(${row.id}) ${row.name}`);
                          setIsEmployeeMenuOpen(false);
                        }}
                      >
                        <span className="font-semibold text-[#122f4f]">
                          {row.name}
                        </span>
                        <span className="text-sm text-slate-500">
                          {row.id}
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-3 text-sm text-slate-500">
                      No employees match that search.
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Stat label="Required Hours" value={selected.requiredHours} />
          <Stat label="Hours Completed" value={formatHours(selected.completedHours)} />
          <Stat label="Hours Remaining" value={formatHours(selected.remainingHours)} />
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
        title="Attendance Calendar"
        subtitle="Review the selected trainee's attendance for each day of the chosen year."
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <Field label="Calendar Year">
            <select
              className="w-full rounded-[14px] border border-slate-900/12 bg-white px-3.5 py-3 text-slate-900 outline-none transition focus:border-[#de8c3f] focus:ring-2 focus:ring-[#de8c3f]/25"
              value={resolvedYear}
              onChange={(event) => setCalendarYear(Number(event.target.value))}
            >
              {availableYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-wrap gap-3 text-sm font-semibold text-[#122f4f]">
            <Legend label="Present" className="bg-[#de8c3f] text-white" />
            <Legend label="Absent" className="bg-[#122f4f] text-white" />
            <Legend label="Half Day" className="bg-[#ffd4a8] text-[#122f4f]" />
            <Legend label="Excused" className="bg-[#f3f4f6] text-[#122f4f]" />
          </div>
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          {MONTH_NAMES.map((month, index) => (
            <MonthCalendar
              key={`${resolvedYear}-${month}`}
              year={resolvedYear}
              monthIndex={index}
              monthName={month}
              attendanceByDate={attendanceByDate}
            />
          ))}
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
            formatHours(hoursFor(row)),
            row.status,
            row.remarks || "—",
          ])}
        />
      </Panel>
    </div>
  );
}

function Legend({ label, className }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-slate-900/10 bg-white px-3 py-2">
      <span className={`h-3.5 w-3.5 rounded-full ${className}`} />
      {label}
    </span>
  );
}

function MonthCalendar({ year, monthIndex, monthName, attendanceByDate }) {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [];

  for (let index = 0; index < firstDay; index += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const isoDate = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({
      day,
      entry: attendanceByDate[isoDate] || null,
    });
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return (
    <article className="rounded-[20px] border border-slate-900/10 bg-white/80 p-4 shadow-[0_16px_30px_rgba(18,47,79,0.08)]">
      <h3 className="text-lg font-bold text-[#122f4f]">{monthName}</h3>
      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[0.72rem] font-bold uppercase tracking-[0.08em] text-slate-500">
        {WEEKDAY_LABELS.map((label) => (
          <span key={`${monthName}-${label}`}>{label}</span>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1.5">
        {cells.map((cell, index) =>
          cell ? (
            <DayCell
              key={`${monthName}-${cell.day}`}
              day={cell.day}
              entry={cell.entry}
            />
          ) : (
            <div
              key={`${monthName}-empty-${index}`}
              className="aspect-square rounded-[12px] border border-dashed border-slate-900/6 bg-slate-900/3"
            />
          ),
        )}
      </div>
    </article>
  );
}

function DayCell({ day, entry }) {
  const style = getAttendanceCellStyle(entry?.status);

  return (
    <div className="relative group">
      <div
        className={`aspect-square rounded-[12px] border px-1.5 py-1 text-xs font-semibold shadow-[0_8px_20px_rgba(18,47,79,0.06)] transition ${style.className}`}
      >
        <div className="flex h-full flex-col justify-between">
          <span>{day}</span>
          {entry && (
            <span className="text-[0.65rem] font-bold uppercase tracking-[0.08em]">
              {style.shortLabel}
            </span>
          )}
        </div>
      </div>

      {/* 🔥 BIGGER TOOLTIP */}
      {entry && (
        <div className="pointer-events-none absolute z-50 left-1/2 top-0 -translate-x-1/2 -translate-y-[125%] opacity-0 group-hover:opacity-100 transition duration-200">
          
          <div className="relative w-72 rounded-xl bg-white text-[#122f4f] shadow-[0_14px_40px_rgba(0,0,0,0.18)] border border-slate-200 overflow-hidden">
            
            {/* Accent bar */}
            <div className="h-1.5 w-full bg-[#de8c3f]" />

            {/* Content */}
            <div className="p-5">
              <p className="text-base font-bold tracking-wide text-[#122f4f]">
                {entry.date}
              </p>

              <div className="mt-3 text-sm leading-relaxed">
                <p>
                  <span className="text-slate-500">Status:</span>{" "}
                  <span className="font-semibold text-[#122f4f]">
                    {entry.status}
                  </span>
                </p>

                <p className="mt-2">
                  <span className="text-slate-500">Remarks:</span>{" "}
                  <span className="italic text-slate-700">
                    {entry.remarks || "No remarks"}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Arrow */}
          <div className="mx-auto h-3.5 w-3.5 rotate-45 bg-white border-r border-b border-slate-200 -mt-2 shadow-sm" />
        </div>
      )}
    </div>
  );
}

function getAttendanceCellStyle(status) {
  switch (status) {
    case "Present":
      return {
        className: "border-[#de8c3f]/25 bg-[#de8c3f] text-white",
        shortLabel: "P",
      };
    case "Absent":
      return {
        className: "border-[#122f4f]/25 bg-[#122f4f] text-white",
        shortLabel: "A",
      };
    case "Half Day":
      return {
        className: "border-[#ffd4a8] bg-[#fff2e2] text-[#122f4f]",
        shortLabel: "HD",
      };
    case "Excused":
      return {
        className: "border-slate-300 bg-slate-100 text-[#122f4f]",
        shortLabel: "EX",
      };
    case "Leave":
      return {
        className: "border-emerald-200 bg-emerald-50 text-emerald-800",
        shortLabel: "LV",
      };
    case "Holiday":
      return {
        className: "border-sky-200 bg-sky-50 text-sky-800",
        shortLabel: "H",
      };
    default:
      return {
        className: "border-slate-900/8 bg-white text-[#122f4f]",
        shortLabel: "",
      };
  }
}
