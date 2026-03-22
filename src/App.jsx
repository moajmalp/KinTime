import { useState, useEffect } from 'react';
import { mockData } from './mockData';
import { PatientDashboard } from './components/PatientDashboard';
import { SuperadminDashboard } from './components/SuperadminDashboard';
import { Login } from './components/Login';

function App() {
  const [patients, setPatients] = useState(mockData.patients);
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('kintime_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [actionLog, setActionLog] = useState(() => {
    const saved = localStorage.getItem('kintime_log');
    return saved ? JSON.parse(saved) : [];
  });
  const [reminders, setReminders] = useState([]);

  useEffect(() => {
    localStorage.setItem('kintime_log', JSON.stringify(actionLog));
  }, [actionLog]);

  const addLog = (text, targetTab = 'applog') => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setActionLog(prev => [{ text: `${text} at ${timeStr}`, id: Date.now(), targetTab }, ...prev].slice(0, 20));
  };

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('kintime_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('kintime_user');
    }
  }, [currentUser]);

  const toggleMedication = (patientId, medId) => {
    setPatients(prev => prev.map(p => {
      if (p.id !== patientId) return p;

      let medName = '';
      let taking = false;

      const newMeds = p.medications.map(m => {
        if (m.id === medId) {
          medName = m.name;
          taking = !m.isTaken;
          return { 
            ...m, 
            isTaken: taking,
            pills_remaining: taking && m.pills_remaining !== undefined ? Math.max(0, m.pills_remaining - 1) : (!taking && m.pills_remaining !== undefined ? m.pills_remaining + 1 : m.pills_remaining)
          };
        }
        return m;
      });

      if (taking && medName) {
        addLog(`${p.name} marked ${medName} as taken`, 'dashboard');
      } else if (!taking && medName) {
        addLog(`${p.name} un-marked ${medName}`, 'dashboard');
      }

      return { ...p, medications: newMeds };
    }));
  };

  const updateSettings = (patientId, newSettings) => {
    setPatients(prev => prev.map(p => {
      if (p.id === patientId) {
        addLog(`Updated settings for ${p.name}`, 'dashboard');
        return { ...p, settings: newSettings };
      }
      return p;
    }));
  };

  const addMedication = (patientId, newMed) => {
    setPatients(prev => prev.map(p => {
      if (p.id !== patientId) return p;
      addLog(`Added new medication: ${newMed.name} to ${p.name}`, 'dashboard');
      return {
        ...p,
        medications: [...p.medications, { ...newMed, id: `m-${Date.now()}`, isTaken: false, pills_remaining: newMed.pills_remaining || 30 }]
      };
    }));
  };



  if (!currentUser) {
    return (
      <Login 
        onLogin={setCurrentUser} 
        patients={patients} 
        superadmin={mockData.superadmin} 
      />
    );
  }

  // Sync current user if they are a patient
  const activeUser = currentUser.role === 'Superadmin' 
    ? currentUser 
    : patients.find(p => p.id === currentUser.id);

  if (activeUser.role === 'Superadmin') {
    return (
      <SuperadminDashboard 
        currentUser={currentUser}
        patients={patients} 
        onAddMedication={addMedication} 
        onToggleMedication={toggleMedication}
        actionLog={actionLog}
        addLog={addLog}
        reminders={reminders}
        setReminders={setReminders}
        onUpdateSettings={updateSettings}
        onLogout={() => {
          addLog(`${currentUser.name} signed out`);
          setCurrentUser(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold bg-linear-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
            KinTime
          </h1>
          
          <div className="flex items-center gap-4">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-widest hidden sm:inline-block">
              {currentUser.role}: {currentUser.name}
            </span>
            <button 
              onClick={() => setCurrentUser(null)}
              className="px-4 py-2 rounded-xl text-sm font-bold bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-all focus:ring-2 focus:ring-slate-300 outline-none"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <PatientDashboard 
          patient={activeUser} 
          onToggle={toggleMedication} 
          reminders={reminders} 
          setReminders={setReminders} 
          onLogout={() => setCurrentUser(null)}
        />
      </main>

      <footer className="py-10 text-center text-slate-400 text-sm">
        KinTime &copy; 2026 • Premium Care Management
      </footer>
    </div>
  );
}

export default App;
