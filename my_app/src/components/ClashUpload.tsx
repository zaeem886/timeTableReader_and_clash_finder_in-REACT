import { useCallback, useEffect } from 'react';
import { useFileParser } from '../hooks/useFileParser';
import { useTimetableContext } from '../context/TimetableContext';

function findColumn(row: any, names: string[]): string {
  for (const name of names) {
    if (row[name] != null) return String(row[name]);
  }
  const keys = Object.keys(row);
  for (const name of names) {
    const found = keys.find((k) => k.toLowerCase().trim() === name.toLowerCase().trim());
    if (found && row[found] != null) return String(row[found]);
  }
  return '';
}

function extractCourseCode(name: string): string {
  const m = name.match(/^([A-Z]{2,4}\d{3,5})/i);
  return m ? m[1].toUpperCase() : name.trim().toUpperCase();
}

function mapToRegistration(row: any) {
  const courseName = findColumn(row, [
    'Course Name', 'CourseName', 'course_name', 'Course',
    'Subject', 'Subject Name', 'Name', 'B',
  ]);
  const section = findColumn(row, [
    'Section', 'Sec', 'section', 'Group', 'C',
  ]);
  const regCount = findColumn(row, [
    'Reg. Count', 'Reg Count', 'RegCount', 'Registration Count',
    'Count', 'Students', 'No of Students', 'Reg_Count', 'D',
  ]);

  if (!courseName || !section) return null;

  return {
    courseCode: extractCourseCode(courseName),
    courseName: courseName.trim(),
    section: section.trim(),
    regCount: parseInt(regCount) || 0,
  };
}

function computeClashes(timetable: any[], registrations: any[]) {

  function findRegCount(courseName: string, section: string): number {
    const lower = courseName.trim().toLowerCase();

    for (const reg of registrations) {
      if (reg.section !== section) continue;

      const codeMatch = courseName.match(/^([A-Z]{2,4}\d{3,5})/i);
      if (codeMatch && codeMatch[1].toUpperCase() === reg.courseCode) {
        return reg.regCount;
      }

      const regLower = reg.courseName.trim().toLowerCase();
      const dash = reg.courseName.indexOf(' - ');
      const regNameOnly = dash !== -1
        ? reg.courseName.substring(dash + 3).trim().toLowerCase()
        : regLower;

      if (lower === regLower || lower === regNameOnly
        || lower.includes(regNameOnly) || regNameOnly.includes(lower)) {
        return reg.regCount;
      }

      if (lower.includes(reg.courseCode.toLowerCase())) {
        return reg.regCount;
      }
    }

    return 0;
  }

  const sectionSlots: { [key: string]: { course: string; room: string }[] } = {};
  for (const entry of timetable) {
    const course = (entry['Course'] || '').trim();
    const day = (entry['Day'] || '').trim();
    const time = (entry['Time'] || '').trim();
    const room = (entry['Room'] || '').trim();
    const section = (entry['Section'] || '').trim();

    if (!course || !day || !time || !section) continue;

    const key = section + '|' + day + '|' + time;
    if (!sectionSlots[key]) sectionSlots[key] = [];
    sectionSlots[key].push({ course, room });
  }

  const clashes: any[] = [];
  const seen: { [key: string]: boolean } = {};

  for (const key of Object.keys(sectionSlots)) {
    const entries = sectionSlots[key];
    const parts = key.split('|');
    const section = parts[0];
    const day = parts[1];
    const time = parts[2];

    const courses = [...new Set(entries.map((e) => e.course))];
    if (courses.length < 2) continue;

    for (let i = 0; i < courses.length; i++) {
      for (let j = i + 1; j < courses.length; j++) {
        const c1 = courses[i];
        const c2 = courses[j];

        const pairKey = [c1, c2].sort().join('::') + '@' + section + '@' + day + '|' + time;
        if (seen[pairKey]) continue;
        seen[pairKey] = true;

        const rooms1 = [...new Set(entries.filter((e) => e.course === c1).map((e) => e.room))];
        const rooms2 = [...new Set(entries.filter((e) => e.course === c2).map((e) => e.room))];

        const count1 = findRegCount(c1, section);
        const count2 = findRegCount(c2, section);
        const students = Math.min(count1, count2);

        clashes.push({
          course1: c1,
          course2: c2,
          day: day,
          timeSlot: time,
          room1: rooms1.join(', '),
          room2: rooms2.join(', '),
          commonSections: [section],
          clashingStudents: students,
        });
      }
    }
  }

  clashes.sort((a: any, b: any) => b.clashingStudents - a.clashingStudents);
  return clashes;
}

export default function ClashUpload() {
  const { timetable, registrations, setRegistrations, setClashReport } = useTimetableContext();
  const { fileInputRef, isLoading, error, parseFile, triggerFileSelect } = useFileParser();

  useEffect(() => {
    if (timetable.length > 0 && registrations.length > 0) {
      const clashes = computeClashes(timetable, registrations);
      setClashReport(clashes);
    }
  }, [timetable, registrations, setClashReport]);

  const handleFileChange = useCallback(
    async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const rawData = await parseFile(file);

        const entries: any[] = [];
        for (const row of rawData) {
          const reg = mapToRegistration(row);
          if (reg) entries.push(reg);
        }

        setRegistrations(entries);

        if (timetable.length > 0) {
          const clashes = computeClashes(timetable, entries);
          setClashReport(clashes);
        }
      } catch {
        console.error('Failed to parse clash report');
      }

      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [parseFile, setRegistrations, setClashReport, timetable, fileInputRef]
  );

  return (
    <div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".xlsx,.xls,.csv"
        style={{ display: 'none' }}
      />
      <button className="upload-btn clash-btn" onClick={triggerFileSelect} disabled={isLoading}>
        {isLoading ? 'Parsing...' : 'Upload Clash Report'}
      </button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  );
}
