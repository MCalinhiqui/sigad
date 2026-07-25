/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Utilizador } from '../types/dominio';
import { repository } from '../data/repository';
import { KeyRound, Mail, Eye, EyeOff, AlertTriangle, ShieldCheck, Fingerprint } from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: (user: Utilizador) => void;
  onGoToTerminal?: () => void;
}

export default function LoginView({ onLoginSuccess, onGoToTerminal }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  
  // Lockout tracking state
  const [attempts, setAttempts] = useState<{ [key: string]: number }>({});
  const [lockedOut, setLockedOut] = useState<{ [key: string]: boolean }>({});

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Por favor preencha todos os campos.');
      return;
    }

    const lowerEmail = email.toLowerCase().trim();

    if (lowerEmail !== 'admin@uor.ao') {
      setError('Acesso restrito. Apenas a conta de Administrador Geral está activa e utilizável neste portal.');
      return;
    }

    // Check if locked out
    if (lockedOut[lowerEmail]) {
      setError('Esta conta está temporariamente bloqueada devido a 5 tentativas falhadas. Contacte o administrador.');
      return;
    }

    const state = repository.getState();
    const user = state.utilizadores.find(u => u.email.toLowerCase() === lowerEmail && u.activo);

    if (!user) {
      setError('Credenciais inválidas. Tente novamente.');
      return;
    }

    if (user.hashSenha !== password) {
      const currentAttempts = (attempts[lowerEmail] || 0) + 1;
      const updatedAttempts = { ...attempts, [lowerEmail]: currentAttempts };
      setAttempts(updatedAttempts);

      if (currentAttempts >= 5) {
        setLockedOut({ ...lockedOut, [lowerEmail]: true });
        setError('Esta conta foi bloqueada devido a 5 tentativas de login falhadas.');
      } else {
        setError(`Palavra-passe incorrecta. Tem mais ${5 - currentAttempts} tentativas.`);
      }
      return;
    }

    // Success
    // Reset attempts
    setAttempts({ ...attempts, [lowerEmail]: 0 });
    
    // Log audit
    repository.logAuditoria(user.id, 'LOGIN', 'Utilizador', user.id, `Utilizador ${user.nome} autenticado com sucesso.`);
    
    // Save last access
    user.ultimoAcesso = new Date().toISOString();
    repository.save('utilizadores', user);

    onLoginSuccess(user);
  };

  const handleQuickLogin = (demoEmail: string, pass: string) => {
    setEmail(demoEmail);
    setPassword(pass);
    setError('');
  };

  return (
    <div id="login-container" className="min-h-screen flex flex-col md:flex-row bg-[#0a0a0a] text-gray-300 transition-colors duration-200 relative">
      
      {/* Floating Biometric Terminal Simulator button in the top-right corner */}
      {onGoToTerminal && (
        <button
          type="button"
          id="floating-biometric-terminal-btn"
          onClick={onGoToTerminal}
          className="absolute top-6 right-6 z-50 px-4 py-2.5 bg-gradient-to-tr from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-amber-500/10 hover:shadow-amber-500/25 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-95 border border-white/10 uppercase tracking-wider"
        >
          <Fingerprint className="w-4 h-4 text-white animate-pulse" />
          <span>Quiosque Biométrico</span>
        </button>
      )}

      {/* Brand panel */}
      <div id="brand-panel" className="md:w-1/2 bg-[#0a0a0a] text-white flex flex-col justify-between p-8 md:p-12 relative overflow-hidden border-b md:border-b-0 md:border-r border-white/10">
        {/* Decorative gold/amber vector element */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-tr from-amber-500 to-orange-600 opacity-10 rounded-full blur-2xl transform translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-amber-500 opacity-5 rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3"></div>

        <div id="uor-banner" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-amber-500 to-orange-600 text-white rounded-xl flex items-center justify-center font-black text-base shadow-lg shadow-amber-500/10">
            UÓR
          </div>
          <div>
            <span className="font-bold block tracking-widest text-[10px] uppercase text-gray-400">UNIVERSIDADE ÓSCAR RIBAS</span>
            <span className="text-[9px] text-amber-500 font-bold tracking-widest uppercase">Portal de Assiduidade Geral</span>
          </div>
        </div>

        <div id="sigad-intro" className="my-auto py-12">
          <p className="text-amber-500 text-xs font-bold uppercase tracking-[0.2em] mb-3">SISTEMA INTEGRADO</p>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-light leading-none tracking-tight text-white">
            Assiduidade <br />
            <span className="font-semibold italic text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">sob controlo.</span>
          </h1>
          <p className="mt-5 text-gray-400 text-xs md:text-sm max-w-sm font-light leading-relaxed">
            O **SIGAD** é o portal integrado para controlo, consulta e gestão de assiduidade académica geral da UÓR.
          </p>
        </div>

        <div id="brand-footer" className="text-[10px] text-gray-500 uppercase tracking-widest font-medium">
          © {new Date().getFullYear()} SIGAD · Universidade Óscar Ribas · Luanda, Angola
        </div>
      </div>

      {/* Login Form Panel */}
      <div id="form-panel" className="md:w-1/2 flex items-center justify-center p-6 md:p-12 bg-[#0a0a0a]">
        <div className="w-full max-w-md space-y-8">
          
          <div id="form-header">
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-1">AUTENTICAÇÃO</span>
            <h2 className="text-3xl font-light text-white tracking-tight">
              Aceder ao <span className="font-bold">SIGAD</span>
            </h2>
            <p className="mt-2 text-xs text-gray-400">
              Introduza as suas credenciais para aceder ao sistema de gestão.
            </p>
          </div>

          {error && (
            <div id="login-error-alert" className="p-3.5 bg-red-950/20 border border-red-900/50 rounded-xl flex items-start gap-3 text-xs text-red-400">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            
            <div className="space-y-1">
              <label htmlFor="email-input" className="block text-[10px] uppercase tracking-wider font-bold text-gray-400">
                Endereço de Email
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  id="email-input"
                  type="email"
                  required
                  placeholder="utilizador@uor.ao"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label htmlFor="password-input" className="block text-[10px] uppercase tracking-wider font-bold text-gray-400">
                  Palavra-passe
                </label>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                  <KeyRound className="w-4 h-4" />
                </span>
                <input
                  id="password-input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 transition-all"
                />
                <button
                  type="button"
                  id="toggle-password-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              id="submit-login-btn"
              className="w-full mt-2 py-2.5 bg-gradient-to-tr from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold text-xs uppercase tracking-widest rounded-xl shadow-lg shadow-amber-500/10 hover:shadow-amber-500/20 hover:scale-[1.01] transition-all"
            >
              Iniciar Sessão
            </button>
          </form>

          {/* Demo Accounts Quick-Picker */}
          <div id="demo-accounts-picker" className="pt-6 border-t border-white/10">
            <div className="flex items-center gap-2 text-[10px] font-bold text-amber-500/80 uppercase tracking-widest mb-3">
              <ShieldCheck className="w-4 h-4 text-amber-500" />
              <span>Contas de Demonstração (UÓR)</span>
            </div>
            
            <div className="grid grid-cols-1 gap-2.5">
              
              <button
                type="button"
                id="demo-admin-btn"
                onClick={() => handleQuickLogin('admin@uor.ao', 'Admin@2026')}
                className="flex items-center justify-between p-2.5 rounded-xl border border-white/5 bg-white/[0.03] hover:bg-white/5 hover:border-white/10 text-left transition-all"
              >
                <div>
                  <div className="text-xs font-semibold text-white">Administrador Geral</div>
                  <div className="text-[10px] text-gray-500">admin@uor.ao · Admin@2026</div>
                </div>
                <span className="text-[9px] px-2 py-0.5 bg-amber-500/10 text-amber-400 font-bold tracking-wider rounded uppercase">
                  ADMIN
                </span>
              </button>

            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
