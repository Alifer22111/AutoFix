import React, { useState } from 'react';
import { Wrench, Shield, User, Lock, Mail, ArrowRight, CheckCircle2, Car, Sparkles } from 'lucide-react';
import { UserAccount } from '../types';
import { DEMO_USERS } from '../data/initialData';

interface AuthScreenProps {
  onLogin: (user: UserAccount) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('carlos@autofix.com.br');
  const [password, setPassword] = useState('******');
  const [name, setName] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [role, setRole] = useState<'admin' | 'mechanic' | 'receptionist'>('admin');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      const user: UserAccount = {
        id: `u-${Date.now()}`,
        name: isRegister ? (name || 'Mecânico AutoFix') : (DEMO_USERS.find(u => u.email === email)?.name || 'Carlos Mendes'),
        email: email || 'usuario@autofix.com.br',
        role: role,
      };
      onLogin(user);
    }, 400);
  };

  const handleQuickLogin = (demoUser: UserAccount) => {
    setEmail(demoUser.email);
    setRole(demoUser.role);
    onLogin(demoUser);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center px-4 py-8 relative">
      <div className="w-full max-w-md z-10">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-blue-600 text-white shadow-sm mb-3">
            <Wrench className="w-6 h-6" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            AutoFix <span className="text-blue-600">Pro</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Gestão de Ordens de Serviço & Oficina Mecânica
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <div className="flex border-b border-slate-200 mb-5">
            <button
              type="button"
              onClick={() => setIsRegister(false)}
              className={`flex-1 pb-2.5 text-xs font-bold transition-colors relative cursor-pointer ${
                !isRegister ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Acessar Sistema
              {!isRegister && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setIsRegister(true)}
              className={`flex-1 pb-2.5 text-xs font-bold transition-colors relative cursor-pointer ${
                isRegister ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Nova Conta / Oficina
              {isRegister && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />
              )}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Seu Nome ou Razão Social
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Carlos Mecânico / Auto Center Silva"
                    className="w-full bg-slate-50 border border-slate-200 rounded pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                E-mail de Acesso
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="oficina@exemplo.com.br"
                  className="w-full bg-slate-50 border border-slate-200 rounded pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Senha
                </label>
                {!isRegister && (
                  <span className="text-[11px] text-blue-600 hover:underline cursor-pointer">
                    Esqueceu?
                  </span>
                )}
              </div>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border border-slate-200 rounded pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Perfil de Operação
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`py-1.5 px-2 text-xs font-semibold rounded border text-center transition-all cursor-pointer ${
                      role === 'admin'
                        ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Admin / Dono
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('mechanic')}
                    className={`py-1.5 px-2 text-xs font-semibold rounded border text-center transition-all cursor-pointer ${
                      role === 'mechanic'
                        ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Mecânico
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('receptionist')}
                    className={`py-1.5 px-2 text-xs font-semibold rounded border text-center transition-all cursor-pointer ${
                      role === 'receptionist'
                        ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Recepção
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs text-slate-600">Lembrar nesta máquina</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded shadow-xs flex items-center justify-center gap-1.5 text-xs transition-all cursor-pointer active:scale-95"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>{isRegister ? 'Criar Oficina & Entrar' : 'Entrar no Painel'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          {/* Quick 1-Click Access for Demo */}
          <div className="mt-5 pt-4 border-t border-slate-200">
            <div className="flex items-center gap-1 mb-2 text-xs font-semibold text-slate-600">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Acesso Rápido de Demonstração (1 clique):</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {DEMO_USERS.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleQuickLogin(user)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-50 border border-slate-200 hover:border-slate-300 hover:bg-slate-100 text-left transition-all text-xs cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[11px]">
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 leading-tight">{user.name}</p>
                      <p className="text-[10px] text-slate-500">{user.email}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200">
                    {user.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Feature badges */}
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] text-slate-600">
          <div className="p-2 rounded bg-white border border-slate-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-0.5" />
            <span>Salvamento Auto</span>
          </div>
          <div className="p-2 rounded bg-white border border-slate-200">
            <Car className="w-3.5 h-3.5 text-blue-600 mx-auto mb-0.5" />
            <span>WhatsApp</span>
          </div>
          <div className="p-2 rounded bg-white border border-slate-200">
            <Shield className="w-3.5 h-3.5 text-slate-700 mx-auto mb-0.5" />
            <span>PDF & Excel</span>
          </div>
        </div>
      </div>
    </div>
  );
};
