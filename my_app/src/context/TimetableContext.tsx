import { createContext, useState, useCallback, useContext } from 'react';
import type { TimetableEntry, RegistrationEntry, ClashEntry } from '../types';

const TimetableContext = createContext<any>(null);

export function TimetableProvider({ children }: { children: React.ReactNode }) {
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [courseCodeColumn, setCourseCodeColumn] = useState('');

  const [registrations, setRegistrations] = useState<RegistrationEntry[]>([]);
  const [clashReport, setClashReport] = useState<ClashEntry[]>([]);

  const [filterText, setFilterText] = useState('');
  const [showOnlyClashing, setShowOnlyClashing] = useState(false);

  const toggleShowOnlyClashing = useCallback(() => {
    setShowOnlyClashing((prev) => !prev);
  }, []);

  return (
    <TimetableContext.Provider value={{
      timetable, setTimetable,
      columns, setColumns,
      courseCodeColumn, setCourseCodeColumn,
      registrations, setRegistrations,
      clashReport, setClashReport,
      filterText, setFilterText,
      showOnlyClashing, toggleShowOnlyClashing,
    }}>
      {children}
    </TimetableContext.Provider>
  );
}

export function useTimetableContext() {
  const context = useContext(TimetableContext);
  if (!context) {
    throw new Error('useTimetableContext must be used inside TimetableProvider');
  }
  return context;
}
