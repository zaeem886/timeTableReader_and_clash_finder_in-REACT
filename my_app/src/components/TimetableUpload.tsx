import { useCallback } from 'react';
import { useFileParser, XLSX } from '../hooks/useFileParser';
import { useTimetableContext } from '../context/TimetableContext';

const TIME_PATTERN = /\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}/;

function sheetToGrid(sheet: any): string[][] {
  const ref = sheet['!ref'];
  if (!ref) return [];

  const range = XLSX.utils.decode_range(ref);
  const rows = range.e.r - range.s.r + 1;
  const cols = range.e.c - range.s.c + 1;

  const grid: string[][] = [];
  for (let i = 0; i < rows; i++) {
    const row: string[] = [];
    for (let j = 0; j < cols; j++) row.push('');
    grid.push(row);
  }

  for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = sheet[addr];
      if (cell && cell.v != null) {
        grid[r - range.s.r][c - range.s.c] = String(cell.v).trim();
      }
    }
  }

  const merges = sheet['!merges'] || [];
  for (const m of merges) {
    const ri0 = m.s.r - range.s.r;
    const ci0 = m.s.c - range.s.c;
    const val = (ri0 >= 0 && ci0 >= 0) ? (grid[ri0]?.[ci0] || '') : '';

    for (let r = m.s.r; r <= m.e.r; r++) {
      for (let c = m.s.c; c <= m.e.c; c++) {
        const ri = r - range.s.r;
        const ci = c - range.s.c;
        if (ri >= 0 && ri < rows && ci >= 0 && ci < cols) {
          grid[ri][ci] = val;
        }
      }
    }
  }

  return grid;
}

function isGridFormat(grid: string[][]): boolean {
  for (let r = 0; r < Math.min(15, grid.length); r++) {
    let count = 0;
    for (let c = 0; c < grid[r].length; c++) {
      if (TIME_PATTERN.test(grid[r][c])) count++;
    }
    if (count >= 2) return true;
  }
  return false;
}

function findTimeHeaderRow(grid: string[][]): number {
  for (let r = 0; r < Math.min(15, grid.length); r++) {
    let count = 0;
    for (let c = 0; c < grid[r].length; c++) {
      if (TIME_PATTERN.test(grid[r][c])) count++;
    }
    if (count >= 2) return r;
  }
  return -1;
}

function findDataStartRow(grid: string[][], afterRow: number): number {
  for (let r = afterRow + 1; r < grid.length; r++) {
    for (let c = 0; c <= Math.min(2, grid[r].length - 1); c++) {
      const cell = grid[r][c];
      if (!cell) continue;
      if (/^(S\.?\s*Hall|F-?\d+|[A-Z]-?\d+|Lab|LR|CR)/i.test(cell)) return r;
      if (/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/i.test(cell)) return r;
    }
  }
  return afterRow + 2;
}

function parseCellContent(text: string) {
  if (!text || text.trim() === '') return null;

  const m1 = text.match(/^(.+?)\s*\(([^)]+)\)\s*[;:]\s*(.+)$/);
  if (m1) return { course: m1[1].trim(), section: m1[2].trim(), instructor: m1[3].trim() };

  const m2 = text.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (m2) return { course: m2[1].trim(), section: m2[2].trim(), instructor: '' };

  if (text.length > 2 && !/^\d+$/.test(text)) {
    return { course: text.trim(), section: '', instructor: '' };
  }

  return null;
}

function parseGridTimetable(grid: string[][]): any[] {
  const timeRow = findTimeHeaderRow(grid);
  if (timeRow === -1) return [];

  const dataStart = findDataStartRow(grid, timeRow);

  let dayCol = 0;
  let roomCol = 1;
  let dataColStart = 2;

  let foundDay = false;
  for (let r = dataStart; r < Math.min(dataStart + 30, grid.length); r++) {
    if (/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/i.test(grid[r][0] || '')) {
      foundDay = true;
      break;
    }
  }

  if (!foundDay) {
    for (let r = dataStart; r < Math.min(dataStart + 30, grid.length); r++) {
      if (/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/i.test(grid[r][1] || '')) {
        dayCol = 1;
        roomCol = 2;
        dataColStart = 3;
        break;
      }
    }
  }

  const entries: any[] = [];
  let currentDay = '';

  for (let r = dataStart; r < grid.length; r++) {
    const dayVal = (grid[r][dayCol] || '').trim();
    if (dayVal && /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/i.test(dayVal)) {
      currentDay = dayVal;
    }

    const room = (grid[r][roomCol] || '').trim();
    if (!room || /^room$/i.test(room)) continue;

    const seen: { [key: string]: boolean } = {};

    for (let c = dataColStart; c < grid[r].length; c++) {
      const cellText = (grid[r][c] || '').trim();
      if (!cellText) continue;
      if (TIME_PATTERN.test(cellText)) continue;
      if (/^\d{1,3}$/.test(cellText)) continue;
      if (/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/i.test(cellText)) continue;

      const timeSlot = (grid[timeRow][c] || '').trim();
      const key = cellText + '|' + timeSlot;
      if (seen[key]) continue;
      seen[key] = true;

      const parsed = parseCellContent(cellText);
      if (!parsed) continue;

      entries.push({
        Day: currentDay || 'N/A',
        Room: room,
        Time: timeSlot || 'N/A',
        Course: parsed.course,
        Section: parsed.section,
        Instructor: parsed.instructor,
      });
    }
  }

  return entries;
}

function parseTabularTimetable(rawData: any[]) {
  if (rawData.length === 0) return { entries: [] as any[], columns: [] as string[] };

  const columns = Object.keys(rawData[0]);
  const entries = rawData
    .map((row: any) => {
      const entry: any = {};
      for (const col of columns) {
        entry[col] = row[col] != null ? String(row[col]) : '';
      }
      return entry;
    })
    .filter((entry: any) => Object.values(entry).some((v: any) => String(v).trim() !== ''));

  return { entries, columns };
}

export default function TimetableUpload() {
  const { setTimetable, setColumns, setCourseCodeColumn } = useTimetableContext();
  const { fileInputRef, isLoading, error, parseFile, parseFileAsWorkbook, triggerFileSelect } = useFileParser();

  const handleFileChange = useCallback(
    async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const workbook = await parseFileAsWorkbook(file);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const grid = sheetToGrid(sheet);

        if (isGridFormat(grid)) {
          let allEntries: any[] = [];

          for (const name of workbook.SheetNames) {
            const s = workbook.Sheets[name];
            const g = sheetToGrid(s);
            if (isGridFormat(g)) {
              allEntries = allEntries.concat(parseGridTimetable(g));
            }
          }

          setColumns(['Day', 'Room', 'Time', 'Course', 'Section', 'Instructor']);
          setCourseCodeColumn('Course');
          setTimetable(allEntries);
        } else {
          const rawData = XLSX.utils.sheet_to_json(sheet);
          const { entries, columns } = parseTabularTimetable(rawData);
          setColumns(columns);
          setCourseCodeColumn(columns[0] || '');
          setTimetable(entries);
        }
      } catch {
        try {
          const file2 = e.target.files?.[0];
          if (file2) {
            const rawData = await parseFile(file2);
            const { entries, columns } = parseTabularTimetable(rawData);
            setColumns(columns);
            setCourseCodeColumn(columns[0] || '');
            setTimetable(entries);
          }
        } catch {
          console.error('Failed to parse timetable');
        }
      }

      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [parseFile, parseFileAsWorkbook, setTimetable, setColumns, setCourseCodeColumn, fileInputRef]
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
      <button className="upload-btn timetable-btn" onClick={triggerFileSelect} disabled={isLoading}>
        {isLoading ? 'Parsing...' : 'Upload Timetable'}
      </button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  );
}
