import { useState } from 'react';

const API_BASE = 'http://localhost:3001/api';

export default function AuthPage({ onAuthSuccess, onGuest }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = isLogin ? '/auth/login' : '/auth/register';

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isLogin ? { email, password } : { name, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      localStorage.setItem('investiq_token', data.token);
      localStorage.setItem('investiq_user', JSON.stringify(data.user));
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#111318] flex items-center justify-center p-4">
      <div className="bg-[#161B22] border border-[#3a4a43] rounded-xl p-6 w-full max-w-md shadow-2xl relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#00e1ab]/5 rounded-bl-full blur-3xl pointer-events-none"></div>

        <div className="text-center mb-6 relative z-10">
          <div className="w-10 h-10 rounded-full bg-[#333539] border border-[#3a4a43] flex items-center justify-center mx-auto mb-3">
            <span className="material-symbols-outlined text-[#00e1ab] text-[20px]">troubleshoot</span>
          </div>
          <h1 className="font-headline-lg text-[#e2e2e8] text-2xl font-bold mb-1">InvestIQ</h1>
          <p className="font-data-mono text-[#b9cbc1] text-xs">AI INVESTMENT RESEARCH</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
          {!isLogin && (
            <div>
              <label className="block font-label-caps text-[10px] text-[#b9cbc1] mb-2 uppercase tracking-widest">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required={!isLogin}
                className="w-full bg-[#1e2024] border border-[#3a4a43] text-[#e2e2e8] font-body-sm py-3 px-4 rounded focus:outline-none focus:border-[#00e1ab] focus:ring-1 focus:ring-[#00e1ab] transition-colors"
                placeholder="Agent Name"
              />
            </div>
          )}

          <div>
            <label className="block font-label-caps text-[10px] text-[#b9cbc1] mb-2 uppercase tracking-widest">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-[#1e2024] border border-[#3a4a43] text-[#e2e2e8] font-body-sm py-3 px-4 rounded focus:outline-none focus:border-[#00e1ab] focus:ring-1 focus:ring-[#00e1ab] transition-colors"
              placeholder="agent@investiq.com"
            />
          </div>

          <div>
            <label className="block font-label-caps text-[10px] text-[#b9cbc1] mb-2 uppercase tracking-widest">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={isLogin ? "current-password" : "new-password"}
              className="w-full bg-[#1e2024] border border-[#3a4a43] text-[#e2e2e8] font-body-sm py-3 px-4 rounded focus:outline-none focus:border-[#00e1ab] focus:ring-1 focus:ring-[#00e1ab] transition-colors"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="bg-[#EF4444]/10 border border-[#EF4444]/30 rounded p-3 flex items-start gap-2">
              <span className="material-symbols-outlined text-[#EF4444] text-[16px] shrink-0">error</span>
              <p className="text-[#EF4444] text-xs font-body-sm">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#00e1ab] text-black font-label-caps text-label-caps rounded hover:bg-[#36ffc4] transition-colors font-bold disabled:opacity-50 flex justify-center items-center gap-2 mt-2"
          >
            {loading ? (
              <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span>
            ) : (
              isLogin ? 'LOGIN' : 'REGISTER'
            )}
          </button>
        </form>

        <div className="mt-5 text-center border-t border-[#3a4a43] pt-5 relative z-10">
          <p className="font-body-sm text-[#b9cbc1] text-xs mb-4">
            {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="text-[#00e1ab] hover:underline"
            >
              {isLogin ? 'Register here' : 'Login here'}
            </button>
          </p>

          <button
            onClick={onGuest}
            className="text-[#b9cbc1] hover:text-[#e2e2e8] text-xs font-label-caps uppercase tracking-widest transition-colors flex items-center justify-center gap-1 mx-auto"
          >
            <span className="material-symbols-outlined text-[14px]">public</span>
            Continue as Guest
          </button>
        </div>
      </div>
    </div>
  );
}
