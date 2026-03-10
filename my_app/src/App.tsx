

import { useEffect } from 'react';
import { TimetableProvider, useTimetableContext } from './context/TimetableContext';
import TimetableUpload from './components/TimetableUpload';
import ClashUpload from './components/ClashUpload';
import TimetableDisplay from './components/TimetableDisplay';
import ClashDisplay from './components/ClashDisplay';
import './App.css';

function AppContent() {
  const { timetable, clashReport, registrations } = useTimetableContext();

  useEffect(() => {
    if (timetable.length > 0 && clashReport.length > 0) {
      document.title = 'Timetable (' + timetable.length + ' entries, ' + clashReport.length + ' clashes)';
    } else if (timetable.length > 0 && registrations.length > 0) {
      document.title = 'Timetable (' + timetable.length + ' entries, ' + registrations.length + ' registrations)';
    } else if (timetable.length > 0) {
      document.title = 'Timetable (' + timetable.length + ' entries)';
    } else {
      document.title = 'Timetable Clash Detector';
    }
  }, [timetable, clashReport, registrations]);

  return (
    <div>
      <h1>Timetable Clash Detector</h1>
      <p style={{ color: '#888' }}>Upload your timetable and clash report to detect scheduling conflicts</p>

      <div className="upload-area">
        <TimetableUpload />
        <ClashUpload />
      </div>

      <TimetableDisplay />
      <ClashDisplay />
    </div>
  );
}

function App() {
  return (
    <TimetableProvider>
      <AppContent />
    </TimetableProvider>
  );
}

export default App;
