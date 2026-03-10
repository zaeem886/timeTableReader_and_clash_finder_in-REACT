
import { useEffect, useMemo, useState } from 'react';
import { useTimetableContext } from '../context/TimetableContext';

export default function ClashDisplay() {
  const { clashReport, registrations } = useTimetableContext();

  const [detailsVisible, setDetailsVisible] = useState(true);

  useEffect(() => {
    if (clashReport.length > 0) {
      console.log('Found ' + clashReport.length + ' clashing course pairs');
    }
  }, [clashReport]);

  const slotCounts = useMemo(() => {
    const counts: { [key: string]: number } = {};
    for (const clash of clashReport) {
      const key = clash.day && clash.timeSlot
        ? clash.day + ' | ' + clash.timeSlot
        : clash.timeSlot || clash.day || 'Unknown Slot';
      counts[key] = (counts[key] || 0) + clash.clashingStudents;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [clashReport]);

  const courseCounts = useMemo(() => {
    const counts: { [key: string]: number } = {};
    for (const clash of clashReport) {
      const c1 = clash.course1.trim();
      const c2 = clash.course2.trim();
      if (c1) counts[c1] = (counts[c1] || 0) + clash.clashingStudents;
      if (c2) counts[c2] = (counts[c2] || 0) + clash.clashingStudents;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [clashReport]);

  const totalStudents = useMemo(() => {
    return clashReport.reduce((sum: number, clash: any) => sum + clash.clashingStudents, 0);
  }, [clashReport]);

  if (registrations.length === 0 && clashReport.length === 0) return null;

  return (
    <div className="clash-section">
      <h2>Clash Report Summary</h2>

      {registrations.length > 0 && clashReport.length === 0 && (
        <div className="empty-state">
          <p>{registrations.length} registration entries loaded. Upload a timetable first to detect clashes.</p>
        </div>
      )}

      {clashReport.length > 0 && (
        <>
          <div className="clash-stats">
            <div className="stat-card">
              <span className="stat-number">{clashReport.length}</span>
              <span className="stat-label">Clashing Pairs</span>
            </div>
            <div className="stat-card">
              <span className="stat-number">{totalStudents}</span>
              <span className="stat-label">Students Affected</span>
            </div>
            <div className="stat-card">
              <span className="stat-number">{courseCounts.length}</span>
              <span className="stat-label">Courses Involved</span>
            </div>
            <div className="stat-card">
              <span className="stat-number">{slotCounts.length}</span>
              <span className="stat-label">Slots with Clashes</span>
            </div>
          </div>

          <button className="toggle-btn" onClick={() => setDetailsVisible((prev) => !prev)}>
            {detailsVisible ? 'Hide Details' : 'Show Details'}
          </button>

          {detailsVisible && (
            <>
              <div className="clash-detail-section">
                <h3>Clashing Students Per Time Slot</h3>
                <table className="clash-table">
                  <thead>
                    <tr><th>#</th><th>Time Slot</th><th>Clashing Students</th></tr>
                  </thead>
                  <tbody>
                    {slotCounts.map(([slot, count], idx) => (
                      <tr key={slot}>
                        <td>{idx + 1}</td>
                        <td>{slot}</td>
                        <td><span className="clash-badge">{count}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="clash-detail-section">
                <h3>Clashing Students Per Course</h3>
                <table className="clash-table">
                  <thead>
                    <tr><th>#</th><th>Course</th><th>Total Clashing Students</th></tr>
                  </thead>
                  <tbody>
                    {courseCounts.map(([course, count], idx) => (
                      <tr key={course}>
                        <td>{idx + 1}</td>
                        <td className="course-code">{course}</td>
                        <td><span className="clash-badge">{count}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="clash-detail-section">
                <h3>All Clashing Course Pairs</h3>
                <table className="clash-table">
                  <thead>
                    <tr>
                      <th>#</th><th>Course 1</th><th>Course 2</th>
                      <th>Day</th><th>Time Slot</th>
                      <th>Common Sections</th><th>Clashing Students</th>
                    </tr>Clashing Students Per Course
                  </thead>
                  <tbody>
                    {clashReport.map((clash: any, index: number) => (
                      <tr key={index}>
                        <td>{index + 1}</td>
                        <td className="course-code">{clash.course1}</td>
                        <td className="course-code">{clash.course2}</td>
                        <td>{clash.day}</td>
                        <td>{clash.timeSlot}</td>
                        <td>{clash.commonSections.join(', ') || '-'}</td>
                        <td><span className="clash-badge">{clash.clashingStudents}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
