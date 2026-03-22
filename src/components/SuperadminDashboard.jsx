import React, { useState, useEffect } from 'react';
import DarkModeToggle from './DarkModeToggle';
import PWAInstall from './PWAInstall';

const CustomSelect = ({ value, onChange, options, placeholder = "Select..." }) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find(o => String(o.value) === String(value));

  return (
    <div className="relative w-full">
      <button 
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-left bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all text-slate-900 dark:text-white font-medium flex justify-between items-center hover:bg-white dark:bg-slate-800/95 dark:backdrop-blur-md"
      >
        <span className={selectedOption ? '' : 'text-slate-400 dark:text-slate-500'}>{selectedOption ? selectedOption.label : placeholder}</span>
        <span className={`text-slate-400 dark:text-slate-500 text-sm transition-transform ${isOpen ? 'rotate-180 text-indigo-500' : ''}`}>▼</span>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)}></div>
          <div className="absolute z-50 w-full mt-2 bg-white dark:bg-slate-800/95 dark:backdrop-blur-md border border-slate-100 dark:border-slate-700/50 rounded-2xl shadow-xl max-h-60 overflow-y-auto no-scrollbar animate-in fade-in zoom-in-95 duration-200 py-2">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`w-full text-left px-5 py-3 transition-colors font-medium flex items-center justify-between ${
                  String(value) === String(opt.value)
                    ? 'bg-indigo-50 text-indigo-700' 
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900'
                }`}
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
              >
                {opt.label}
                {String(value) === String(opt.value) && <span className="text-indigo-600 font-bold">✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const defaultFeaturesByRole = (role) => {
  if (role === 'Superadmin') return { dashboard: true, addMedication: true, manageUsers: true, globalReminders: true };
  if (role === 'Caregiver') return { dashboard: true, addMedication: true, manageUsers: false, globalReminders: false };
  return { dashboard: true, addMedication: false, manageUsers: false, globalReminders: false };
};

export function SuperadminDashboard({ currentUser, patients, onAddMedication, onToggleMedication, actionLog, addLog, onUpdateSettings, onLogout, reminders, setReminders }) {
  const [activeTab, setActiveTab] = useState(() => {
    return localStorage.getItem('kintime_superadmin_tab') || 'dashboard';
  });

  useEffect(() => {
    localStorage.setItem('kintime_superadmin_tab', activeTab);
  }, [activeTab]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // User Management State
  const [usersList, setUsersList] = useState([
    { id: 'admin-1', name: 'Me', email: 'admin@kintime.com', phone: '555-0100', role: 'Superadmin', features: defaultFeaturesByRole('Superadmin') },
    { id: 'care-1', name: 'Sister', email: 'sister@kintime.com', phone: '555-0101', role: 'Caregiver', features: defaultFeaturesByRole('Caregiver') },
    ...patients.map(p => ({ id: p.id, name: p.name, email: `${p.name.toLowerCase().replace(' ', '')}@kintime.com`, phone: '555-0000', role: p.role, features: defaultFeaturesByRole(p.role) }))
  ]);
  const [newUser, setNewUser] = useState({ name: '', email: '', phone: '', role: 'Patient', password: '' });
  const [passwordEdited, setPasswordEdited] = useState(false);
  const [showUserPassword, setShowUserPassword] = useState(false);
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [permissionsModalUser, setPermissionsModalUser] = useState(null);
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [userDetailUser, setUserDetailUser] = useState(null);

  const [confirmModal, setConfirmModal] = useState(null); // { title: string, message: string, onConfirm: function }

  const handleUserChange = (field, value) => {
    const updated = { ...newUser, [field]: value };
    if (!passwordEdited && (field === 'name' || field === 'email')) {
      const n = (updated.name || '').slice(0, 3).toLowerCase();
      const e = (updated.email || '').slice(0, 3).toLowerCase();
      updated.password = n || e ? `${n}@${e}` : '';
    }
    setNewUser(updated);
  };

  const handleCreateUser = (e) => {
    e.preventDefault();
    if (!newUser.name || !newUser.email) return;

    setConfirmModal({
      title: isEditingUser ? 'Confirm Changes' : 'Confirm New User',
      message: isEditingUser ? `Save changes for ${newUser.name}?` : `Are you sure you want to create a new ${newUser.role} account for ${newUser.name}?`,
      onConfirm: () => {
        if (isEditingUser) {
          setUsersList(usersList.map(u => u.id === newUser.id ? { ...newUser, features: u.features } : u));
          addLog(`Updated user: ${newUser.name}`, 'users');
        } else {
          setUsersList([...usersList, { ...newUser, id: `u-${Date.now()}`, features: defaultFeaturesByRole(newUser.role) }]);
          addLog(`Created new user: ${newUser.name} (${newUser.role})`, 'users');
        }
        setNewUser({ name: '', email: '', phone: '', role: 'Patient', password: '' });
        setPasswordEdited(false);
        setIsEditingUser(false);
        setConfirmModal(null);
        setShowAddUserForm(false);
      }
    });
  };

  const handleDeleteUser = (userId) => {
    const user = usersList.find(u => u.id === userId);
    if (!user) return;

    setConfirmModal({
      title: 'Delete User',
      message: `Are you sure you want to permanently delete ${user.name}? This action cannot be undone.`,
      onConfirm: () => {
        setUsersList(usersList.filter(u => u.id !== userId));
        addLog(`Deleted user: ${user.name}`, 'users');
        setConfirmModal(null);
      }
    });
  };

  // Reminders State
  const [newReminder, setNewReminder] = useState({ userId: usersList[0]?.id || '', text: '' });
  
  const handleCreateReminder = (e) => {
    e.preventDefault();
    if (!newReminder.text) return;

    const u = usersList.find(u => u.id === newReminder.userId);
    setConfirmModal({
      title: 'Send Reminder',
      message: `Send this reminder to ${u ? u.name : 'User'}?`,
      onConfirm: () => {
        setReminders([...(reminders || []), { id: Date.now(), userId: newReminder.userId, text: newReminder.text }]);
        addLog(`Sent reminder to ${u ? u.name : 'User'}: "${newReminder.text.slice(0, 20)}..."`, 'reminders');
        setNewReminder({ ...newReminder, text: '' });
        setConfirmModal(null);
      }
    });
  };
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMed, setNewMed] = useState({
    patientId: patients[0]?.id || '',
    name: '',
    time: '8:00 AM',
    pill_description: '',
    special_instructions: '',
    image_url: '',
    pills_remaining: 30
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newMed.name || !newMed.pill_description) return;
    
    setConfirmModal({
      title: 'Add Medication',
      message: `Are you sure you want to add ${newMed.name} to this schedule?`,
      onConfirm: () => {
        onAddMedication(newMed.patientId, {
          name: newMed.name,
          time: newMed.time,
          pill_description: newMed.pill_description,
          special_instructions: newMed.special_instructions,
          image_url: newMed.image_url,
          pills_remaining: parseInt(newMed.pills_remaining) || 30
        });
        
        setNewMed({ ...newMed, name: '', pill_description: '', special_instructions: '', image_url: '', pills_remaining: 30 });
        setShowAddForm(false);
        setConfirmModal(null);
      }
    });
  };

  const renderDashboard = () => (
    <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-500">
      {/* 1. Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700/50">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Family Overview</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Real-time medication tracking for your family.</p>
        </div>
        <button 
          onClick={() => setShowAddForm(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-2xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all flex items-center justify-center gap-2"
        >
          + Add Medication
        </button>
      </div>

      {/* 2. Patients Progress Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {patients.map(patient => {
          const takenCount = patient.medications.filter(m => m.isTaken).length;
          const totalCount = patient.medications.length;
          const progress = totalCount > 0 ? (takenCount / totalCount) * 100 : 0;
          
          return (
            <div key={patient.id} className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700/50 hover:shadow-lg transition-all duration-300">
              <div className="flex items-start justify-between mb-8">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 bg-linear-to-br from-indigo-100 to-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center text-3xl font-black shadow-inner">
                    {patient.name[0]}
                  </div>
                  <div>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{patient.name}</h3>
                    <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold uppercase tracking-wider mt-1 hidden sm:block">Daily Adherence</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="text-right">
                    <span className="text-3xl sm:text-4xl font-black text-indigo-600 tracking-tight">{takenCount}<span className="text-xl sm:text-2xl text-slate-400 dark:text-slate-500">/{totalCount}</span></span>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">Meds Taken</p>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-3">
                <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/80 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700/50/50">
                  <div 
                    className="h-full bg-linear-to-r from-indigo-500 to-indigo-600 transition-all duration-1000 relative overflow-hidden"
                    style={{ width: `${progress}%` }}
                  >
                    <div className="absolute inset-0 bg-white dark:bg-slate-800/95 dark:backdrop-blur-md/20 w-full h-full transform -skew-x-12 translate-x-full animate-[shimmer_2s_infinite]"></div>
                  </div>
                </div>
                <div className="flex justify-between text-sm font-bold">
                  <span className={progress === 100 ? "text-emerald-500" : "text-slate-400 dark:text-slate-500"}>
                    {progress === 100 ? '✅ Completed' : '⏳ In Progress'}
                  </span>
                  <span className="text-slate-900 dark:text-white">{Math.round(progress)}%</span>
                </div>
              </div>

              {/* Quick List */}
              <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-700/50 space-y-4">
                {patient.medications.map(med => (
                  <div key={med.id} className="flex flex-col sm:flex-row sm:items-center justify-between group p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900 transition-colors gap-4">
                    <div className="flex items-center gap-4">
                      <span className={`h-3 w-3 rounded-full shrink-0 shadow-sm ${med.isTaken ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'}`} />
                      <div className="flex flex-col">
                        <span className={`text-lg sm:text-xl font-bold ${med.isTaken ? 'text-slate-400 dark:text-slate-500 line-through' : 'text-slate-800 dark:text-slate-100'}`}>
                          {med.name}
                        </span>
                        {med.pills_remaining !== undefined && (
                          <span className={`text-sm font-bold ${med.pills_remaining < 5 ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}>
                            Pills Remaining: {med.pills_remaining}
                          </span>
                        )}
                      </div>
                    </div>
                    <button 
                        onClick={() => {
                          const medId = med.id;
                          const patientId = patient.id;
                          setConfirmModal({
                            title: med.isTaken ? 'Undo Medication' : 'Mark as Taken',
                            message: med.isTaken ? `Are you sure you want to undo ${med.name}?` : `Mark ${med.name} as taken for ${patient.name}?`,
                            onConfirm: () => {
                              onToggleMedication(patientId, medId);
                              setConfirmModal(null);
                            }
                          });
                        }}
                        className={`py-2 px-5 rounded-xl font-bold transition-all ${med.isTaken ? 'bg-slate-100 text-slate-400 hover:bg-slate-200 shadow-sm shadow-slate-200 dark:shadow-none' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-200 dark:shadow-none'}`}
                      >
                      {med.isTaken ? 'Undo' : 'Mark Taken'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Medication Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-50 flex items-center justify-center p-4 transition-all">
          <div className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-8 md:p-10 rounded-4xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto no-scrollbar animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-10 border-b border-slate-100 dark:border-slate-700/50 pb-6">
              <h3 className="text-2xl font-black flex items-center gap-3 text-slate-900 dark:text-white tracking-tight">
                <span className="text-3xl bg-indigo-100 w-12 h-12 flex items-center justify-center rounded-2xl">📝</span> 
                New Medication Form
              </h3>
              <button 
                onClick={() => setShowAddForm(false)} 
                className="h-12 w-12 flex items-center justify-center rounded-full bg-slate-50 dark:bg-slate-900 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 dark:bg-slate-800/80 hover:text-slate-700 dark:text-slate-300 transition-colors text-xl font-bold border border-slate-200 dark:border-slate-700/50"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-base sm:text-xl">
                
                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">👤 Patient</label>
                  <CustomSelect 
                    value={newMed.patientId}
                    onChange={(val) => setNewMed({...newMed, patientId: val})}
                    options={patients.map(p => ({ value: p.id, label: p.name }))}
                    placeholder="-- Select a Patient --"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">⏰ Time</label>
                  <CustomSelect 
                    value={newMed.time}
                    onChange={(val) => setNewMed({...newMed, time: val})}
                    options={['8:00 AM', '9:00 AM', '10:00 AM', '12:00 PM', '3:00 PM', '5:00 PM', '8:00 PM'].map(t => ({ value: t, label: t }))}
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">💊 Med Name</label>
                  <input 
                    type="text"
                    placeholder="e.g. Lisinopril"
                    value={newMed.name}
                    onChange={(e) => setNewMed({...newMed, name: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 rounded-2xl px-5 py-4 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all text-slate-900 dark:text-white font-medium placeholder-slate-300"
                    required
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">📦 Pills to Add</label>
                  <input 
                    type="number"
                    min="1"
                    value={newMed.pills_remaining}
                    onChange={(e) => setNewMed({...newMed, pills_remaining: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 rounded-2xl px-5 py-4 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all text-slate-900 dark:text-white font-medium"
                    required
                  />
                </div>

                <div className="space-y-3 md:col-span-2">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">📝 Description</label>
                  <input 
                    type="text"
                    placeholder="e.g. Small white pill"
                    value={newMed.pill_description}
                    onChange={(e) => setNewMed({...newMed, pill_description: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 rounded-2xl px-5 py-4 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all text-slate-900 dark:text-white font-medium placeholder-slate-300"
                    required
                  />
                </div>

                <div className="space-y-3 md:col-span-2">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">💡 Special Instructions</label>
                  <textarea 
                    placeholder="e.g. Take with food, after breakfast..."
                    value={newMed.special_instructions}
                    onChange={(e) => setNewMed({...newMed, special_instructions: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 rounded-2xl px-5 py-4 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all min-h-[120px] resize-none text-slate-900 dark:text-white font-medium placeholder-slate-300"
                  />
                </div>

                <div className="space-y-3 md:col-span-2">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">🖼️ Image URL (Optional)</label>
                  <input 
                    type="url"
                    placeholder="https://example.com/pill-image.jpg"
                    value={newMed.image_url}
                    onChange={(e) => setNewMed({...newMed, image_url: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 rounded-2xl px-5 py-4 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all text-slate-900 dark:text-white font-medium placeholder-slate-300"
                  />
                </div>
                
              </div>
              <div className="pt-8 border-t border-slate-100 dark:border-slate-700/50 flex justify-end">
                <button type="submit" className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 px-12 rounded-2xl transition-all shadow-xl shadow-indigo-200 dark:shadow-none text-xl hover:-translate-y-1">
                  SAVE MEDICATION
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  const renderUserManagement = () => (
    <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700/50">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">User Management</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Add or manage access for Patients and Caregivers.</p>
        </div>
        <button 
          onClick={() => {
            setNewUser({ name: '', email: '', phone: '', role: 'Patient', password: '' });
            setIsEditingUser(false);
            setShowAddUserForm(true);
          }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-2xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all flex items-center justify-center gap-2"
        >
          + Add User
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700/50 overflow-hidden">
        <div className="p-8 border-b border-slate-100 dark:border-slate-700/50">
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center">👥</div>
            User Directory
          </h3>
        </div>
        <div className="overflow-x-auto p-4">
          <table className="w-full text-left font-medium border-collapse">
            <thead>
              <tr className="text-slate-500 dark:text-slate-400 text-sm uppercase tracking-wider border-b border-slate-100 dark:border-slate-700/50">
                <th className="p-4 pl-8 font-bold text-[10px] sm:text-sm">Name</th>
                <th className="p-4 font-bold text-[10px] sm:text-sm hidden md:table-cell">Email</th>
                <th className="p-4 font-bold text-[10px] sm:text-sm hidden lg:table-cell">Phone</th>
                <th className="p-4 font-bold text-[10px] sm:text-sm">Role</th>
                <th className="p-4 font-bold text-center text-[10px] sm:text-sm">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {usersList.map((user) => (
                  <tr 
                  key={user.id} 
                  className="hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-800/80 transition-colors cursor-pointer"
                  onClick={() => { 
                    setUserDetailUser({ ...user }); 
                  }}
                >
                  <td className="p-4 pl-8 text-slate-900 dark:text-white font-bold flex items-center gap-2 sm:gap-3 text-sm sm:text-base">
                    <span className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-indigo-50 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-[10px] sm:text-xs font-black shrink-0">{user.name[0]}</span>
                    <span className="truncate max-w-[80px] sm:max-w-none">{user.name}</span>
                  </td>
                  <td className="p-4 text-slate-600 dark:text-slate-400 font-medium text-sm hidden md:table-cell">{user.email}</td>
                  <td className="p-4 text-slate-600 dark:text-slate-400 font-medium text-sm hidden lg:table-cell">{user.phone || 'N/A'}</td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 sm:px-3 sm:py-1 text-[9px] sm:text-xs font-bold uppercase tracking-wider rounded-lg ${
                      user.role === 'Superadmin' ? 'bg-indigo-100 text-indigo-700' :
                      user.role === 'Caregiver' ? 'bg-emerald-100 text-emerald-700' :
                      'bg-slate-100 dark:bg-indigo-500/10 text-slate-600 dark:text-indigo-300'
                    }`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-2">
                      <button 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          setNewUser({ ...user }); 
                          setIsEditingUser(true); 
                          setShowAddUserForm(true); 
                        }} 
                        className="p-2.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-600" 
                        title="Edit User"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                      </button>
                      <button 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          setPermissionsModalUser({...user}); 
                        }} 
                        className="bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-100 text-[10px] sm:text-xs font-bold px-2 py-1.5 sm:px-4 sm:py-2 rounded-xl transition-all flex items-center gap-1 sm:gap-2"
                      >
                        <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path></svg>
                        <span className="hidden sm:inline">Features</span>
                        <span className="sm:hidden">Set</span>
                      </button>
                        {user.role !== 'Superadmin' && (
                          <button 
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              handleDeleteUser(user.id);
                            }} 
                            className="p-2.5 text-slate-400 dark:text-slate-500 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 rounded-xl transition-all border border-transparent hover:border-red-100 dark:hover:border-red-900/50" 
                            title="Delete User"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {permissionsModalUser && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-50 flex items-center justify-center p-4 transition-all">
          <div className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-8 md:p-10 rounded-4xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto no-scrollbar animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-10 border-b border-slate-100 dark:border-slate-700/50 pb-6">
              <h3 className="text-2xl font-black flex items-center gap-3 text-slate-900 dark:text-white tracking-tight">
                <span className="text-3xl bg-indigo-100 w-12 h-12 flex items-center justify-center rounded-2xl">🛡️</span> 
                {permissionsModalUser.name}'s Features
              </h3>
              <button 
                onClick={() => setPermissionsModalUser(null)} 
                className="h-12 w-12 flex items-center justify-center rounded-full bg-slate-50 dark:bg-slate-900 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 dark:bg-slate-800/80 hover:text-slate-700 dark:text-slate-300 transition-colors text-xl font-bold border border-slate-200 dark:border-slate-700/50"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-4">
              {[
                { key: 'dashboard', label: 'Dashboard Access', desc: 'Can view the family overview and history.' },
                { key: 'addMedication', label: 'Add Medication', desc: 'Can add new meds to schedules.' },
                { key: 'manageUsers', label: 'Manage Users', desc: 'Can add, edit, or remove users.' },
                { key: 'globalReminders', label: 'Global Reminders', desc: 'Can send reminders to anyone.' }
              ].map(feat => (
                <div key={feat.key} className="flex items-start justify-between p-4 border border-slate-100 dark:border-slate-700/50 rounded-2xl bg-slate-50 dark:bg-slate-900 hover:bg-white dark:bg-slate-800/95 dark:backdrop-blur-md transition-colors cursor-pointer" onClick={(e) => {
                  e.stopPropagation();
                  const updatedUser = { ...permissionsModalUser, features: { ...permissionsModalUser.features, [feat.key]: !permissionsModalUser.features?.[feat.key] } };
                  setPermissionsModalUser(updatedUser);
                }}>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white">{feat.label}</h4>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1 pr-4">{feat.desc}</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer mt-1 pointer-events-none">
                    <input type="checkbox" className="sr-only peer" checked={permissionsModalUser.features?.[feat.key] || false} readOnly />
                    <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:bg-slate-800/95 dark:backdrop-blur-md after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>
              ))}
            </div>

            <div className="pt-8 mt-6 border-t border-slate-100 dark:border-slate-700/50 flex justify-end">
              <button 
                onClick={() => {
                  setConfirmModal({
                    title: 'Confirm Feature Changes',
                    message: `Save updated feature permissions for ${permissionsModalUser.name}?`,
                    onConfirm: () => {
                      setUsersList(usersList.map(u => u.id === permissionsModalUser.id ? permissionsModalUser : u));
                      addLog(`Updated feature permissions for ${permissionsModalUser.name}`);
                      setPermissionsModalUser(null);
                      setConfirmModal(null);
                    }
                  });
                }} 
                className="w-full bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-bold py-4 px-12 rounded-2xl transition-colors shadow-sm text-lg block"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddUserForm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-50 flex items-center justify-center p-4 transition-all">
          <div className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-8 md:p-10 rounded-4xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto no-scrollbar animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-10 border-b border-slate-100 dark:border-slate-700/50 pb-6">
              <h3 className="text-2xl font-black flex items-center gap-3 text-slate-900 dark:text-white tracking-tight">
                <span className="text-3xl bg-indigo-100 w-12 h-12 flex items-center justify-center rounded-2xl">{isEditingUser ? '✏️' : '➕'}</span> 
                {isEditingUser ? 'Edit User Details' : 'Create New User'}
              </h3>
              <button 
                onClick={() => {
                  setShowAddUserForm(false);
                  setIsEditingUser(false);
                }} 
                className="h-12 w-12 flex items-center justify-center rounded-full bg-slate-50 dark:bg-slate-900 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 dark:bg-slate-800/80 hover:text-slate-700 dark:text-slate-300 transition-colors text-xl font-bold border border-slate-200 dark:border-slate-700/50"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleCreateUser} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-base sm:text-xl">
                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">Name</label>
                  <input 
                    type="text" value={newUser.name} onChange={e => handleUserChange('name', e.target.value)} required
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-500/10 outline-none text-slate-900 dark:text-white font-medium" 
                    placeholder="e.g. John" 
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">Email</label>
                  <input 
                    type="email" value={newUser.email} onChange={e => handleUserChange('email', e.target.value)} required
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-500/10 outline-none text-slate-900 dark:text-white font-medium" 
                    placeholder="e.g. john@example.com" 
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">Phone</label>
                  <input 
                    type="tel" value={newUser.phone} onChange={e => handleUserChange('phone', e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-500/10 outline-none text-slate-900 dark:text-white font-medium" 
                    placeholder="e.g. 555-0100" 
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">Role</label>
                  <CustomSelect 
                    value={newUser.role} 
                    onChange={val => handleUserChange('role', val)}
                    options={[
                      {value: 'Patient', label: 'Patient'},
                      {value: 'Caregiver', label: 'Caregiver'},
                      {value: 'Superadmin', label: 'Superadmin'}
                    ]}
                  />
                </div>
                <div className="space-y-3 md:col-span-2 relative">
                  <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">Auto-Password</label>
                  <div className="relative">
                    <input 
                      type={showUserPassword ? "text" : "password"} 
                      value={newUser.password} onChange={e => { handleUserChange('password', e.target.value); setPasswordEdited(true); }}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-500/10 outline-none text-slate-900 dark:text-white font-bold pr-14" 
                    />
                    <button 
                      type="button"
                      onClick={() => setShowUserPassword(!showUserPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:text-slate-400 focus:outline-none text-xl p-2"
                    >
                      {showUserPassword ? "👁️" : "🙈"}
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 font-medium italic">Adjust the auto-generated password if needed.</p>
                </div>
              </div>
              <div className="pt-8 border-t border-slate-100 dark:border-slate-700/50 flex justify-end">
                <button type="submit" className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 px-12 rounded-2xl transition-all shadow-xl shadow-indigo-200 dark:shadow-none text-xl hover:-translate-y-1">SAVE USER</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* User Detail Modal */}
      {userDetailUser && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-50 flex items-center justify-center p-4 transition-all">
          <div className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-0 rounded-4xl shadow-2xl w-full max-w-xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-linear-to-br from-indigo-600 to-indigo-800 p-8 text-white relative">
              <button 
                onClick={() => setUserDetailUser(null)} 
                className="absolute top-6 right-6 h-10 w-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors text-xl font-bold"
              >
                ✕
              </button>
              <div className="flex items-center gap-6 mt-4">
                <div className="h-24 w-24 rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center text-4xl font-black border border-white/30 shadow-2xl">
                  {userDetailUser.name[0]}
                </div>
                <div>
                  <h3 className="text-3xl font-black tracking-tight">{userDetailUser.name}</h3>
                  <div className="flex items-center gap-2 mt-2">
                     <span className="px-3 py-0.5 bg-white/20 rounded-md text-xs font-black uppercase tracking-widest">{userDetailUser.role}</span>
                     <span className="text-white/60 text-sm font-bold">Member since 2026</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-4 sm:p-10 space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div className="space-y-1">
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Email Address</p>
                  <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{userDetailUser.email}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Phone Number</p>
                  <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{userDetailUser.phone || 'Not provided'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Account Type</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{userDetailUser.role}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Unique ID</p>
                  <p className="text-lg font-bold text-indigo-500 font-mono">{userDetailUser.id}</p>
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Active Permissions</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(userDetailUser.features || {}).map(([key, value]) => value && (
                    <span key={key} className="px-4 py-2 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 rounded-xl text-sm font-bold border border-slate-100 dark:border-slate-700/50 flex items-center gap-2">
                      <span className="text-green-500 text-lg">✓</span> {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                    </span>
                  ))}
                  {(!userDetailUser.features || !Object.values(userDetailUser.features).some(v => v)) && (
                    <p className="text-sm font-bold text-slate-400 italic">No features enabled.</p>
                  )}
                </div>
              </div>

              <div className="pt-8 border-t border-slate-100 dark:border-slate-700/50 flex gap-4">
                <button 
                  onClick={() => {
                    setNewUser({ ...userDetailUser });
                    setIsEditingUser(true);
                    setShowAddUserForm(true);
                    setUserDetailUser(null);
                  }}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl transition-all shadow-lg hover:-translate-y-1"
                >
                  Edit Profile
                </button>
                {userDetailUser.role !== 'Superadmin' ? (
                  <button 
                    onClick={() => {
                      const idToDelete = userDetailUser.id;
                      handleDeleteUser(idToDelete);
                      setUserDetailUser(null);
                    }}
                    className="flex-1 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 text-red-600 dark:text-red-400 font-black py-4 rounded-2xl transition-all border border-red-100 dark:border-red-900/50"
                  >
                    Delete User
                  </button>
                ) : (
                  <button 
                    onClick={() => setUserDetailUser(null)}
                    className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-100 font-black py-4 rounded-2xl transition-all"
                  >
                    Close Detail
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderReminders = () => (
    <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-500">
      <div className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700/50">
        <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center">🔔</div>
          Create Global Reminder
        </h3>
        <form onSubmit={handleCreateReminder} className="space-y-6 max-w-2xl">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Send To</label>
            <CustomSelect 
              value={newReminder.userId} 
              onChange={val => setNewReminder({...newReminder, userId: val})}
              options={usersList.map(u => ({ value: u.id, label: `${u.name} (${u.role})` }))}
              placeholder="-- Select a User --"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Reminder Message</label>
            <textarea 
              value={newReminder.text} onChange={e => setNewReminder({...newReminder, text: e.target.value})}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-500/10 outline-none text-slate-900 dark:text-white font-medium min-h-[120px] resize-none" 
              placeholder="e.g. Doctor Appointment at 4 PM" required
            />
          </div>
          <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl shadow-md transition-all">Send Reminder</button>
        </form>
      </div>

      <div className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700/50">
        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 rounded-xl flex items-center justify-center">📋</div>
          Active Reminders List
        </h3>
        {(!reminders || reminders.length === 0) ? (
          <p className="text-slate-500 dark:text-slate-400 text-xl font-medium p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700/50">No active reminders.</p>
        ) : (
          <ul className="space-y-4">
            {reminders.map(r => {
              const u = usersList.find(user => user.id === r.userId);
              return (
                <li key={r.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-xs">
                  <div>
                    <span className="text-xs font-bold text-amber-600 uppercase tracking-widest bg-amber-100 px-3 py-1 rounded-md mb-2 inline-block">To: {u ? u.name : 'Unknown User'}</span>
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{r.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  const renderAppLog = () => (
    <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700/50">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">App Log</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Global history of all actions within KinTime.</p>
        </div>
      </div>
      <div className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700/50">
        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 rounded-xl flex items-center justify-center">🕒</div>
          Activity History
        </h3>
        {(!actionLog || actionLog.length === 0) ? (
          <p className="text-slate-500 dark:text-slate-400 text-xl font-medium p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700/50">No recent activity.</p>
        ) : (
          <ul className="space-y-3">
            {actionLog.map((log, i) => (
              <li 
                key={log.id || i} 
                onClick={() => log.targetTab && setActiveTab(log.targetTab)}
                className="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 p-4 rounded-xl text-base sm:text-xl flex items-center gap-3 border border-slate-100 dark:border-slate-700/50 font-medium hover:bg-white dark:hover:bg-slate-800 hover:border-indigo-200 dark:hover:border-indigo-900/50 hover:shadow-md transition-all cursor-pointer group"
              >
                <span className="w-2 h-2 sm:w-3 sm:h-3 bg-indigo-500 rounded-full shadow-sm shrink-0 group-hover:scale-125 transition-transform"></span>
                <span className="leading-tight flex-1">{log.text}</span>
                {log.targetTab && (
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
                    Go to {log.targetTab} →
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-800/80 flex flex-col md:flex-row font-sans text-slate-800 dark:text-slate-100">
      
      {/* Mobile Header */}
      <div className="md:hidden bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-5 flex justify-between items-center z-20 shadow-sm border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-xl font-black tracking-tight flex items-center gap-3">
          <span className="w-8 h-8 rounded-lg bg-indigo-500 flex justify-center items-center text-sm shadow-sm text-white">K</span>
          KinTime Admin
        </h1>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-2xl hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors">
          {sidebarOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-30 md:hidden backdrop-blur-sm transition-opacity" onClick={() => setSidebarOpen(false)}></div>
      )}

      {/* Sidebar */}
      <aside className={`fixed md:sticky top-0 left-0 h-dvh w-[280px] bg-white dark:bg-slate-900 p-6 z-40 transform transition-transform duration-300 md:translate-x-0 flex flex-col border-r border-slate-200 dark:border-slate-800 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-4 mb-12 px-2 mt-2">
          <div className="h-10 w-10 bg-linear-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center font-black text-xl shadow-lg shadow-indigo-500/20 text-white border border-indigo-400/50">K</div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">KinTime</h2>
        </div>

        <nav className="space-y-2 flex-1 relative">
          <button 
            onClick={() => { setActiveTab('dashboard'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3.5 rounded-2xl font-bold flex items-center gap-4 transition-all duration-200 text-[1.05rem] group ${activeTab === 'dashboard' ? 'bg-indigo-600 border border-indigo-500 text-white shadow-lg shadow-indigo-900/50' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'}`}
          >
            <svg className={`w-5 h-5 transition-colors ${activeTab === 'dashboard' ? 'text-indigo-200' : 'text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path></svg>
            Dashboard
          </button>
          <button 
            onClick={() => { setActiveTab('users'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3.5 rounded-2xl font-bold flex items-center gap-4 transition-all duration-200 text-[1.05rem] group ${activeTab === 'users' ? 'bg-indigo-600 border border-indigo-500 text-white shadow-lg shadow-indigo-900/50' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'}`}
          >
            <svg className={`w-5 h-5 transition-colors ${activeTab === 'users' ? 'text-indigo-200' : 'text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
            Users
          </button>
          <button 
            onClick={() => { setActiveTab('reminders'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3.5 rounded-2xl font-bold flex items-center gap-4 transition-all duration-200 text-[1.05rem] group ${activeTab === 'reminders' ? 'bg-indigo-600 border border-indigo-500 text-white shadow-lg shadow-indigo-900/50' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'}`}
          >
            <svg className={`w-5 h-5 transition-colors ${activeTab === 'reminders' ? 'text-indigo-200' : 'text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>
            Reminders
          </button>
          <button 
            onClick={() => { setActiveTab('applog'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3.5 rounded-2xl font-bold flex items-center gap-4 transition-all duration-200 text-[1.05rem] group ${activeTab === 'applog' ? 'bg-indigo-600 border border-indigo-500 text-white shadow-lg shadow-indigo-900/50' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'}`}
          >
            <svg className={`w-5 h-5 transition-colors ${activeTab === 'applog' ? 'text-indigo-200' : 'text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            App Log
          </button>
        </nav>

        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 mt-auto">
          <button 
            onClick={() => {
              setConfirmModal({
                title: 'Sign Out',
                message: 'Are you sure you want to sign out of KinTime?',
                onConfirm: () => {
                  setConfirmModal(null);
                  onLogout();
                }
              });
            }}
            className="w-full text-left px-4 py-3.5 rounded-2xl font-bold flex items-center gap-4 text-slate-600 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-slate-800/80 hover:text-red-600 dark:hover:text-red-400 transition-all text-[1.05rem] group border border-transparent"
          >
            <svg className="w-5 h-5 text-slate-400 dark:text-slate-500 group-hover:text-red-500 dark:group-hover:text-red-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 max-h-screen overflow-hidden bg-slate-50 dark:bg-slate-900">
        
        {/* Top Header */}
        <header className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md px-8 md:px-12 py-6 border-b border-slate-200 dark:border-slate-700/50 flex justify-between items-center z-10 shadow-xs shrink-0">
          <h2 className="text-3xl font-black text-slate-800 dark:text-slate-100 capitalize tracking-tight hidden md:block">
            {activeTab.replace('-', ' ')}
          </h2>
          <div className="flex items-center gap-5 ml-auto">
            <PWAInstall />
            <DarkModeToggle />
            <div className="text-right hidden sm:block">
              <p className="text-lg font-bold text-slate-800 dark:text-slate-100 tracking-tight">{currentUser?.name || 'Admin'}</p>
              <p className="text-xs font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-md inline-block mt-0.5">Superadmin</p>
            </div>
            <div className="h-12 w-12 bg-linear-to-br from-indigo-500 to-purple-600 text-white rounded-full flex items-center justify-center text-xl font-black shadow-lg border-2 border-white dark:border-slate-700 ring-2 ring-slate-100 dark:ring-slate-800">
              {currentUser?.name?.[0] || 'A'}
            </div>
          </div>
        </header>

        {/* Content Body */}
        <div className="p-6 md:p-10 flex-1 overflow-y-auto w-full">
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'users' && renderUserManagement()}
          {activeTab === 'reminders' && renderReminders()}
          {activeTab === 'applog' && renderAppLog()}
        </div>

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
                  className="flex-1 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-bold py-3 px-6 rounded-xl transition-colors"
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
      </main>

    </div>
  );
}
