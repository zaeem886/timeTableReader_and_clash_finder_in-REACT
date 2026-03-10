
import { useEffect, useRef, useMemo } from 'react';
import { useTimetableContext } from '../context/TimetableContext';

export default function TimetableDisplay() {
  const {
    timetable, columns, courseCodeColumn,
    clashReport, filterText, setFilterText,
    showOnlyClashing, toggleShowOnlyClashing,
  } = useTimetableContext();

  const tableRef = useRef<any>(null);

  useEffect(() => {
    if (timetable.length > 0 && tableRef.current) {
      tableRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [timetable]);

  const clashingCodes = useMemo(() => {
    const codes: { [key: string]: boolean } = {};
    for (const clash of clashReport) {
      if (clash.course1) codes[clash.course1.trim().toUpperCase()] = true;
      if (clash.course2) codes[clash.course2.trim().toUpperCase()] = true;
    }
    return codes;
  }, [clashReport]);

  const clashCounts = useMemo(() => {
    const counts: { [key: string]: number } = {};
    for (const clash of clashReport) {
      const c1 = clash.course1.trim().toUpperCase();
      const c2 = clash.course2.trim().toUpperCase();
      if (c1) counts[c1] = (counts[c1] || 0) + clash.clashingStudents;
      if (c2) counts[c2] = (counts[c2] || 0) + clash.clashingStudents;
    }
    return counts;
  }, [clashReport]);

  const filteredTimetable = useMemo(() => {
    let result = timetable;

    if (showOnlyClashing && clashReport.length > 0 && courseCodeColumn) {
      result = result.filter((entry: any) => {
        const code = (entry[courseCodeColumn] || '').trim().toUpperCase();
        return clashingCodes[code] === true;
      });
    }

    if (filterText.trim()) {
      const search = filterText.toLowerCase().trim();
      result = result.filter((entry: any) =>
        Object.values(entry).some((val: any) => String(val).toLowerCase().includes(search))
      );
    }

    return result;
  }, [timetable, clashReport, filterText, showOnlyClashing, clashingCodes, courseCodeColumn]);

  if (timetable.length === 0) {
    return (
      <div className="empty-state">
        <p>No timetable uploaded yet. Upload an Excel file to get started.</p>
      </div>
    );
  }

  return (
    <div className="timetable-section" ref={tableRef}>
      <h2>Timetable ({filteredTimetable.length} of {timetable.length} entries)</h2>

      <div className="filter-controls">
        <input
          type="text"
          placeholder="Search by course, instructor, day, room..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="filter-input"
        />
        {clashReport.length > 0 && (
          <label className="clash-toggle">
            <input
              type="checkbox"
              checked={showOnlyClashing}
              onChange={toggleShowOnlyClashing}
            />
            Show only clashing courses
          </label>
        )}
      </div>

      <div className="table-wrapper">
        <table className="timetable-table">
          <thead>
            <tr>
              <th>#</th>
              {columns.map((col: any) => <th key={col}>{col}</th>)}
              {clashReport.length > 0 && <th>Clash Count</th>}
            </tr>
          </thead>
          <tbody>
            {filteredTimetable.map((entry: any, index: number) => {
              const courseVal = courseCodeColumn ? (entry[courseCodeColumn] || '').trim().toUpperCase() : '';
              const isClashing = clashReport.length > 0 && clashingCodes[courseVal] === true;
              const count = clashCounts[courseVal] || 0;

              return (
                <tr key={index} className={isClashing ? 'clash-row' : ''}>
                  <td>{index + 1}</td>
                  {columns.map((col: any) => (
                    <td key={col} className={col === courseCodeColumn ? 'course-code' : ''}>
                      {entry[col] || ''}
                    </td>
                  ))}
                  {clashReport.length > 0 && (
                    <td>
                      {isClashing ? <span className="clash-badge">{count}</span> : '-'}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
