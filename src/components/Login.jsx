import { useState } from 'react';

export function Login({ onLogin, patients, superadmin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    // Mock Authentication Logic
    if (email === 'admin@kintime.com' && password === 'admin123') {
      onLogin(superadmin);
    } else if (email === 'father@kintime.com' && password === 'pass123') {
      const father = patients.find(p => p.name === 'Father');
      if (father) onLogin(father);
      else setError('User not found.');
    } else if (email === 'mother@kintime.com' && password === 'pass123') {
      const mother = patients.find(p => p.name === 'Mother');
      if (mother) onLogin(mother);
      else setError('User not found.');
    } else {
      setError('Invalid email or password.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-6 relative overflow-hidden font-sans">
      <div className="absolute inset-0 bg-slate-900/2 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] bg-size-[16px_16px]"></div>

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-white dark:bg-slate-800/95 dark:backdrop-blur-md border border-slate-200 dark:border-slate-700/50 p-10 rounded-4xl shadow-2xl shadow-slate-200/50">
          <div className="text-center mb-10">
            <div className="flex justify-center mb-6">
              <div className="h-16 w-16 bg-linear-to-br from-indigo-500 to-indigo-700 rounded-2xl flex items-center justify-center font-black text-3xl shadow-lg border-2 border-white ring-4 ring-indigo-50 text-white">K</div>
            </div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
              KinTime
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-lg font-medium">Professional Care Management</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-slate-700 dark:text-slate-300 text-sm font-bold uppercase tracking-wider ml-1">Email</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kintime.com"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 text-slate-900 dark:text-white placeholder-slate-400 rounded-2xl px-5 py-4 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-lg"
                required
              />
            </div>

            <div className="space-y-2 relative">
              <label className="text-slate-700 dark:text-slate-300 text-sm font-bold uppercase tracking-wider ml-1">Password</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 text-slate-900 dark:text-white placeholder-slate-400 rounded-2xl px-5 py-4 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-lg pr-14"
                  required
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:text-slate-400 focus:outline-none text-xl transition-colors p-2"
                >
                  {showPassword ? "👁️" : "🙈"}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-2xl text-center font-bold animate-in slide-in-from-top-2">
                {error}
              </div>
            )}

            <button 
              type="submit"
              className="w-full bg-indigo-600 text-white font-black text-xl py-5 rounded-2xl shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 transition-all hover:-translate-y-1 mt-6"
            >
              Sign In to Dashboard
            </button>
          </form>

          <div className="mt-10 text-center text-slate-400 dark:text-slate-500 text-sm font-bold bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50">
            <p>Admin: admin@kintime.com / admin123</p>
            <p className="mt-1 text-slate-500 dark:text-slate-400">Patient: father@kintime.com / pass123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
