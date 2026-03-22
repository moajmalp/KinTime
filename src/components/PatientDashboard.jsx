import React, { useState, useEffect } from 'react';
import DarkModeToggle from './DarkModeToggle';
import PWAInstall from './PWAInstall';

/**
 * A highly accessible dashboard for patients with low tech literacy.
 * Focuses on high contrast, large text, and clear visual cues.
 */
export function PatientDashboard({ patient, onToggle, reminders, setReminders, onLogout }) {
  const [confirmModal, setConfirmModal] = useState(null);
  const meds = patient.medications;
  const settings = patient.settings || { showPillImages: true, enableOverdueAlerts: true, simpleMode: false };

  const toggleMedication = (id) => {
    const med = meds.find(m => m.id === id);
    if (!med) return;
    
    setConfirmModal({
      title: med.isTaken ? 'Undo Action' : 'Confirm Action',
      message: med.isTaken ? `Are you sure you want to undo taking ${med.name}?` : `Mark ${med.name} as taken?`,
      onConfirm: () => {
        onToggle(patient.id, id);
        setConfirmModal(null);
      }
    });
  };

  const parseTime = (timeStr) => {
    const [time, period] = timeStr.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + (minutes || 0);
  };
  
   // Helper to get fallback icon color based on time (Morning vs Evening)
  const getFallbackIcon = (timeStr) => {
    const isEvening = timeStr.includes('PM');
    return isEvening ? { icon: '🌙', bg: 'bg-indigo-100', text: 'text-indigo-600' } : { icon: '☀️', bg: 'bg-amber-100', text: 'text-amber-500' };
  };

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // Sort meds by time
  const sortedMeds = [...meds].sort((a, b) => parseTime(a.time) - parseTime(b.time));

  // Find the next upcoming medication (first one not taken)
  const nextMed = sortedMeds.find(m => !m.isTaken);
  const allTaken = sortedMeds.every(m => m.isTaken);
  const isOverdue = settings.enableOverdueAlerts && nextMed && parseTime(nextMed.time) < currentMinutes;

  const activeReminders = (reminders || []).filter(r => r.userId === patient.id && !r.isDismissed);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-12">
      <div className="flex justify-between items-center mb-12">
        <div className="flex items-center gap-4">
          <PWAInstall />
          <DarkModeToggle />
        </div>
        <button
          onClick={() => {
            setConfirmModal({
              title: 'Sign Out',
              message: 'Are you sure you want to sign out?',
              onConfirm: () => {
                setConfirmModal(null);
                onLogout();
              }
            });
          }}
          className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold py-3 px-6 rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
        >
          Sign Out
        </button>
      </div>

      <div className="text-center px-2">
        <h2 className="text-4xl sm:text-6xl font-black text-slate-950 dark:text-white tracking-tight mb-2">
          Hello, {patient.name}
        </h2>
        <p className="text-xl sm:text-3xl font-bold text-slate-600 dark:text-slate-400">
          Your medications for today
        </p>
      </div>

      {/* 2. REMINDERS (If any) */}
      {activeReminders.length > 0 && (
        <div className="space-y-4 animate-in slide-in-from-top-4">
          {activeReminders.map(rem => (
            <div key={rem.id} className="bg-amber-100 border-l-8 border-amber-500 rounded-4xl p-8 flex flex-col md:flex-row md:items-center justify-between shadow-xl gap-8">
              <div className="flex items-center gap-6">
                <span className="text-7xl animate-bounce-slow">🔔</span>
                <div>
                  <h4 className="text-4xl font-black text-amber-900 mb-2">Notice</h4>
                  <p className="text-3xl font-bold text-amber-800">{rem.text}</p>
                </div>
              </div>
              <button 
                onClick={() => setReminders(reminders.map(r => r.id === rem.id ? { ...r, isDismissed: true } : r))}
                className="w-full md:w-auto bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-amber-50 text-4xl font-black py-6 px-10 rounded-3xl shadow-lg transition-all"
              >
                Okay
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 3. NEXT TASK CARD (Massive Centerpiece) */}
      {!allTaken ? (
        <div className={`bg-white dark:bg-slate-800/95 dark:backdrop-blur-md border-8 rounded-4xl p-12 shadow-2xl text-center transform transition-all hover:scale-[1.01] ${
          isOverdue ? 'border-red-500 animate-pulse-red' : 'border-indigo-600'
        }`}>
          <span className={`inline-block px-8 py-3 rounded-full text-2xl font-bold uppercase tracking-widest mb-8 ${
            isOverdue ? 'bg-red-100 text-red-700' : 'bg-indigo-100 text-indigo-700'
          }`}>
            {isOverdue ? '⚠️ OVERDUE TASK' : 'Next Task'}
          </span>
          
          <div className="flex flex-col items-center space-y-4 mb-10">
            {nextMed.image_url && settings.showPillImages ? (
              <img 
                src={nextMed.image_url} 
                alt={nextMed.name} 
                className="w-48 h-48 rounded-full object-cover border-8 border-slate-100 dark:border-slate-700/50 shadow-inner mb-2"
              />
            ) : (
                <div className={`w-48 h-48 rounded-full flex items-center justify-center text-8xl mb-2 ${getFallbackIcon(nextMed.time).bg} ${getFallbackIcon(nextMed.time).text}`}>
                   {getFallbackIcon(nextMed.time).icon}
                </div>
            )}
            <h3 className="text-4xl sm:text-7xl font-black text-slate-950 dark:text-white">
              {nextMed.name}
            </h3>
            <div className="flex items-center justify-center gap-3 text-2xl sm:text-4xl font-bold text-slate-600 dark:text-slate-400">
              <span className="text-3xl sm:text-5xl">⏰</span>
              <span>At {nextMed.time}</span>
            </div>
            <p className="text-lg sm:text-2xl text-slate-400 dark:text-slate-500 font-medium pt-2">
              {nextMed.pill_description}
            </p>
            {nextMed.special_instructions && (
              <p className="text-2xl text-indigo-500 font-bold bg-indigo-50 px-4 py-2 rounded-xl mt-2">
                ℹ️ {nextMed.special_instructions}
              </p>
            )}
          </div>

          <button 
            onClick={() => toggleMedication(nextMed.id)}
            className="w-full bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-3xl sm:text-5xl font-black py-8 sm:py-12 px-6 rounded-3xl sm:rounded-4xl shadow-2xl transition-all active:scale-95 flex flex-col items-center justify-center gap-2 sm:gap-4 border-b-8 sm:border-b-12 border-emerald-900"
          >
            <span>I HAVE TAKEN THIS</span>
            <span className="text-4xl sm:text-6xl text-white">✓</span>
          </button>
        </div>
      ) : (
        <div className="bg-green-100 border-8 border-green-500 rounded-4xl p-16 text-center animate-bounce-slow">
          <div className="text-9xl mb-6">🎉</div>
          <h3 className="text-6xl font-black text-green-900 mb-4">You're All Done!</h3>
          <p className="text-3xl font-bold text-green-700">See you tomorrow morning.</p>
        </div>
      )}

      {/* 3. SIMPLIFIED SCHEDULE LIST (Checkmarks/Warnings) */}
      {!settings.simpleMode && (
      <div className="pt-12 space-y-6">
        <h4 className="text-3xl font-black text-slate-800 dark:text-slate-100 border-b-4 border-slate-100 dark:border-slate-700/50 pb-4">
          Today's Schedule
        </h4>
        
        <div className="space-y-4">
          {sortedMeds.map(med => {
            const medOverdue = settings.enableOverdueAlerts && !med.isTaken && parseTime(med.time) < currentMinutes;
            return (
              <div 
                key={med.id}
                onClick={() => toggleMedication(med.id)}
                className={`flex items-center gap-8 p-8 rounded-4xl border-4 cursor-pointer transition-all ${
                  med.isTaken 
                    ? 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/50 opacity-60' 
                    : medOverdue 
                      ? 'bg-red-50 border-red-200 shadow-md'
                      : 'bg-white dark:bg-slate-800/95 dark:backdrop-blur-md border-slate-100 dark:border-slate-700/50 shadow-md hover:border-yellow-200'
                }`}
              >
                
                {med.image_url && settings.showPillImages ? (
                   <img 
                    src={med.image_url} 
                    alt={med.name} 
                    className={`h-24 w-24 shrink-0 rounded-3xl object-cover ${med.isTaken ? 'opacity-50 grayscale' : 'shadow-md border border-slate-200 dark:border-slate-700/50'}`}
                  />
                ) : (
                  <div className={`h-24 w-24 shrink-0 rounded-3xl flex items-center justify-center text-5xl relative overflow-hidden ${
                    med.isTaken ? 'bg-green-500 text-white' : medOverdue ? 'bg-red-500 text-white' : getFallbackIcon(med.time).bg
                  }`}>
                      {!med.isTaken && !medOverdue && <span className={`absolute inset-0 flex items-center justify-center ${getFallbackIcon(med.time).text}`}>{getFallbackIcon(med.time).icon}</span>}
                      {(med.isTaken || medOverdue) && <span className="relative z-10">{med.isTaken ? '✓' : '!'}</span>}
                  </div>
                )}
              
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center pr-2 sm:pr-4">
                    <h5 className={`text-2xl sm:text-4xl font-black truncate ${med.isTaken ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-950'}`}>
                      {med.name}
                    </h5>
                    <span className="text-xl sm:text-3xl font-black text-slate-700 dark:text-slate-300">{med.time}</span>
                  </div>
                  <p className="text-lg sm:text-2xl font-bold text-slate-500 dark:text-slate-400 mt-1 truncate">{med.pill_description}</p>
                  {med.special_instructions && (
                    <p className="text-xl font-bold text-indigo-500 mt-2 flex items-center gap-2">
                       ℹ️ {med.special_instructions}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* Global Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-8 rounded-3xl shadow-2xl w-full max-w-md animate-in zoom-in-95 duration-200">
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2 flex items-center gap-2">
              <span className="text-indigo-500">🛡️</span> {confirmModal.title}
            </h3>
            <p className="text-slate-600 dark:text-slate-400 font-medium text-lg leading-relaxed mb-8">
              {confirmModal.message}
            </p>
            <div className="flex gap-4 border-t border-slate-100 dark:border-slate-700/50 pt-6">
              <button 
                onClick={() => setConfirmModal(null)}
                className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-3 px-6 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmModal.onConfirm}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-xl shadow-md transition-all hover:-translate-y-0.5"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
