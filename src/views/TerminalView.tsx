/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { repository } from '../data/repository';
import { Docente, RegistoAssiduidade } from '../types/dominio';
import { Fingerprint, Clock, Calendar, CheckCircle, AlertCircle, XCircle, ArrowRightLeft, ShieldAlert } from 'lucide-react';

export default function TerminalView() {
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Simulation variables
  const [useVirtualTime, setUseVirtualTime] = useState(false);
  const [virtualDate, setVirtualDate] = useState('2026-05-04');
  const [virtualTime, setVirtualTime] = useState('08:05');

  // Input code and selected teacher
  const [inputCode, setInputCode] = useState('');
  const [selectedDocenteId, setSelectedDocenteId] = useState('');

  // Scanning simulation state
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any | null>(null);
  const [scanError, setScanError] = useState('');

  // Feed logs
  const [punchLogs, setPunchLogs] = useState<any[]>([]);

  // Update real-time clock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch recent punches
  const loadRecentPunches = () => {
    const state = repository.getState();
    const punchEvents: any[] = [];

    for (const reg of state.registosAssiduidade) {
      const doc = state.docentes.find(d => d.id === reg.docenteId);
      const sessao = state.sessoesAulas.find(s => s.id === reg.sessaoId);
      let discNome = 'Aula Geral';
      let salaNome = 'Sala S/N';
      if (sessao) {
        const bloco = state.blocosHorarios.find(b => b.id === sessao.blocoHorarioId);
        if (bloco) {
          const atrib = state.atribuicoes.find(a => a.id === bloco.atribuicaoId);
          if (atrib) {
            discNome = state.disciplinas.find(d => d.id === atrib.disciplinaId)?.nome || 'Aula';
          }
          salaNome = state.salas.find(s => s.id === bloco.salaId)?.nome || 'Sala S/N';
        }
      }

      if (reg.entradaEm) {
        punchEvents.push({
          id: `${reg.id}-in`,
          timestamp: reg.entradaEm,
          docenteNome: doc ? doc.nomeCompleto : 'Docente',
          disciplina: discNome,
          sala: salaNome,
          hora: `Entrada às ${new Date(reg.entradaEm).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}`,
          estado: reg.estado,
          tipo: 'ENTRADA'
        });
      }

      if (reg.saidaEm) {
        punchEvents.push({
          id: `${reg.id}-out`,
          timestamp: reg.saidaEm,
          docenteNome: doc ? doc.nomeCompleto : 'Docente',
          disciplina: discNome,
          sala: salaNome,
          hora: `Saída às ${new Date(reg.saidaEm).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}`,
          estado: reg.estado,
          tipo: 'SAIDA'
        });
      }
    }

    punchEvents.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    setPunchLogs(punchEvents.slice(0, 15));
  };

  useEffect(() => {
    loadRecentPunches();
  }, []);

  // Get active teachers list
  const docentes = repository.getList('docentes').filter(d => d.activo);

  const handleDocenteSelect = (id: string) => {
    setSelectedDocenteId(id);
    const doc = docentes.find(d => d.id === id);
    if (doc) {
      setInputCode(doc.idBiometrico);
    } else {
      setInputCode('');
    }
  };

  const triggerScan = () => {
    setScanError('');
    setScanResult(null);

    if (!inputCode || inputCode.length !== 6) {
      setScanError('Por favor, introduza um Código Biométrico de 6 dígitos válido.');
      return;
    }

    setIsScanning(true);

    // Simulate a 1.8 second fingerprint scan
    setTimeout(() => {
      setIsScanning(false);
      
      let virtualDateTimeStr: string | undefined = undefined;
      if (useVirtualTime) {
        virtualDateTimeStr = `${virtualDate}T${virtualTime}:00`;
      }

      const res = repository.registerBiometricPunch(inputCode, virtualDateTimeStr);

      if (res.success) {
        setScanResult(res.data);
        setInputCode('');
        setSelectedDocenteId('');
        loadRecentPunches();
      } else {
        setScanError(res.message);
      }
    }, 1800);
  };

  // Helper styles for verdict badges
  const getVerdictStyles = (estado: string, tipo: string) => {
    if (tipo === 'SAIDA') {
      return {
        bg: 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900',
        text: 'text-blue-700 dark:text-blue-400',
        icon: <ArrowRightLeft className="w-12 h-12 text-blue-500" />
      };
    }
    switch (estado) {
      case 'PRESENTE':
        return {
          bg: 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-900',
          text: 'text-green-700 dark:text-green-400',
          icon: <CheckCircle className="w-12 h-12 text-green-500" />
        };
      case 'ATRASO':
        return {
          bg: 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900',
          text: 'text-amber-700 dark:text-amber-400',
          icon: <AlertCircle className="w-12 h-12 text-amber-500" />
        };
      case 'FALTA':
      default:
        return {
          bg: 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900',
          text: 'text-red-700 dark:text-red-400',
          icon: <XCircle className="w-12 h-12 text-red-500" />
        };
    }
  };

  return (
    <div id="terminal-kiosk" className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 bg-slate-100 dark:bg-slate-950 min-h-[calc(100vh-4rem)] transition-colors duration-200">
      
      {/* LEFT & CENTER PANEL: BIOMETRIC SCANNER KIOSK */}
      <div id="scanner-panel-wrapper" className="lg:col-span-2 flex flex-col gap-6">
        
        {/* TIME BANNER */}
        <div id="time-banner" className="bg-[#0E4C92] text-white p-6 rounded-2xl shadow-lg flex flex-col md:flex-row justify-between items-center gap-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#C8A227] opacity-15 rounded-full blur-xl transform translate-x-1/3 -translate-y-1/3"></div>
          
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/10 rounded-xl">
              <Clock className="w-8 h-8 text-[#C8A227]" />
            </div>
            <div>
              <span className="block text-xs uppercase tracking-widest text-blue-200 font-bold">Relógio do Quiosque</span>
              <span className="text-3xl font-extrabold tracking-tight">
                {useVirtualTime 
                  ? `${virtualTime} (Simulado)`
                  : currentTime.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                }
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-right">
            <div className="md:border-l border-white/20 md:pl-6">
              <span className="block text-xs uppercase tracking-widest text-blue-200 font-bold">Data de Operação</span>
              <span className="text-sm font-semibold text-slate-100 block">
                {useVirtualTime
                  ? new Date(virtualDate).toLocaleDateString('pt-PT', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
                  : currentTime.toLocaleDateString('pt-PT', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
                }
              </span>
            </div>
          </div>
        </div>

        {/* TERMINAL BODY */}
        <div id="terminal-interactive-box" className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-2xl shadow-md border border-slate-200/50 dark:border-slate-800 flex flex-col justify-center items-center gap-6 flex-1 min-h-[400px]">
          
          {isScanning ? (
            /* SCANNING ANIMATION SCREEN */
            <div id="scanning-screen" className="flex flex-col items-center justify-center space-y-4 animate-pulse">
              <div className="relative w-40 h-40 flex items-center justify-center">
                {/* Golden Radar Ripple */}
                <div className="absolute inset-0 border-4 border-dashed border-[#C8A227] rounded-full animate-spin"></div>
                <div className="absolute w-28 h-28 bg-blue-50 dark:bg-blue-950/30 rounded-full flex items-center justify-center animate-ping opacity-70"></div>
                <Fingerprint className="w-20 h-20 text-[#0E4C92] dark:text-blue-400 relative z-10" />
              </div>
              <h3 className="text-lg font-bold text-[#0E4C92] dark:text-blue-400">A Ler Impressão Digital...</h3>
              <p className="text-xs text-slate-400">Mantenha o dedo firme no sensor</p>
            </div>
          ) : scanResult ? (
            /* VERDICT FEEDBACK SCREEN */
            <div id="verdict-screen" className="w-full max-w-lg space-y-6">
              
              <div className={`p-6 border-2 rounded-2xl ${getVerdictStyles(scanResult.estado, scanResult.tipo).bg} flex items-start gap-4 transition-all duration-300`}>
                <div className="p-2 bg-white dark:bg-slate-900 rounded-xl shadow shrink-0">
                  {getVerdictStyles(scanResult.estado, scanResult.tipo).icon}
                </div>
                <div className="space-y-1">
                  <span className="text-xs uppercase font-extrabold tracking-widest text-slate-400 block">
                    {scanResult.tipo === 'ENTRADA' ? 'Entrada Registada' : 'Saída Registada'}
                  </span>
                  <h4 className="text-xl font-bold text-slate-900 dark:text-white leading-tight">
                    {scanResult.docenteNome}
                  </h4>
                  <p className="text-sm font-semibold uppercase tracking-wider text-[#0E4C92] dark:text-blue-400">
                    {scanResult.mensagemVeredicto}
                  </p>
                </div>
              </div>

              {/* Session Context Cards */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Disciplina / Turma</span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block leading-tight mt-1">
                    {scanResult.disciplinaNome}
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 mt-1 block">
                    Turma {scanResult.turmaNome} · {scanResult.salaNome}
                  </span>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Horário Registado</span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block leading-tight mt-1">
                    {scanResult.horaRegistada}
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 mt-1 block">
                    Hora Oficial Prevista: {scanResult.horaPrevista}
                  </span>
                </div>
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  id="reset-scan-btn"
                  onClick={() => setScanResult(null)}
                  className="px-6 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition-all"
                >
                  Confirmar e Voltar
                </button>
              </div>

            </div>
          ) : (
            /* DEFAULT INPUT FORM SCREEN */
            <div id="default-scanner-screen" className="w-full max-w-sm flex flex-col items-center gap-6">
              
              <div className="w-24 h-24 bg-blue-50 dark:bg-blue-950/30 rounded-full flex items-center justify-center border border-blue-100 dark:border-blue-900/50">
                <Fingerprint className="w-12 h-12 text-[#0E4C92] dark:text-blue-400" />
              </div>

              <div className="text-center space-y-1">
                <h3 className="text-lg font-bold text-slate-800 dark:text-white">Leitura Biométrica</h3>
                <p className="text-xs text-slate-400 max-w-xs">
                  Introduza o Código de 6 Dígitos ou seleccione um docente da lista rápida para simular a sua impressão digital.
                </p>
              </div>

              {scanError && (
                <div id="scan-error-alert" className="w-full p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-lg flex items-start gap-2 text-xs text-red-600 dark:text-red-400">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{scanError}</span>
                </div>
              )}

              <div className="w-full space-y-3">
                
                <div className="space-y-1">
                  <label htmlFor="bio-code-input" className="block text-xs font-semibold text-slate-500">
                    CÓDIGO BIOMÉTRICO DO DOCENTE
                  </label>
                  <input
                    id="bio-code-input"
                    type="text"
                    maxLength={6}
                    placeholder="Introduza 6 dígitos (ex. 100001)"
                    value={inputCode}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setInputCode(val);
                      // Autolink dropdown selection if exists
                      const matchedDoc = docentes.find(d => d.idBiometrico === val);
                      setSelectedDocenteId(matchedDoc ? matchedDoc.id : '');
                    }}
                    className="w-full text-center tracking-widest font-mono font-bold text-lg py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0E4C92] focus:border-transparent transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="teacher-quick-select" className="block text-xs font-semibold text-slate-500">
                    SELECÇÃO RÁPIDA (DOCENTE)
                  </label>
                  <select
                    id="teacher-quick-select"
                    value={selectedDocenteId}
                    onChange={(e) => handleDocenteSelect(e.target.value)}
                    className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0E4C92]"
                  >
                    <option value="">-- Escolher Docente --</option>
                    {docentes.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.nomeCompleto} ({d.idBiometrico})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  id="simulate-punch-btn"
                  onClick={triggerScan}
                  className="w-full mt-2 py-3 bg-[#0E4C92] hover:bg-blue-800 text-white font-bold text-sm rounded-xl shadow hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <Fingerprint className="w-5 h-5 text-[#C8A227]" />
                  SIMULAR LEITURA BIOMÉTRICA
                </button>

              </div>

            </div>
          )}

        </div>

        {/* TIME SIMULATOR CONTROLLER (Section 5.3) */}
        <div id="virtual-time-controller" className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-md border border-slate-200/50 dark:border-slate-800 space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#C8A227]" />
              Painel de Simulação Temporal
            </h4>
            
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                id="virtual-time-toggle"
                checked={useVirtualTime} 
                onChange={(e) => setUseVirtualTime(e.target.checked)} 
                className="sr-only peer" 
              />
              <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#0E4C92]"></div>
              <span className="ml-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Activar</span>
            </label>
          </div>

          {useVirtualTime && (
            <div id="simulator-fields" className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fadeIn">
              <div className="space-y-1">
                <label htmlFor="sim-date-input" className="block text-[10px] font-bold text-slate-400">
                  Data de Teste (Curricular II Semestre 2026)
                </label>
                <input
                  id="sim-date-input"
                  type="date"
                  value={virtualDate}
                  onChange={(e) => setVirtualDate(e.target.value)}
                  className="w-full text-xs py-1.5 px-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="sim-time-input" className="block text-[10px] font-bold text-slate-400">
                  Hora de Leitura
                </label>
                <input
                  id="sim-time-input"
                  type="time"
                  value={virtualTime}
                  onChange={(e) => setVirtualTime(e.target.value)}
                  className="w-full text-xs py-1.5 px-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="sm:col-span-2 p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-150 rounded-lg text-[10px] text-amber-700 dark:text-amber-400 leading-relaxed">
                💡 <strong>Dica de Demonstração:</strong> Escolha as segundas-feiras no calendário (ex. <strong>04/05/2026</strong>) para interagir com o horário do 1.º Ano Turma A Manhã. Defina <strong>08:05</strong> para simular <em>Atraso</em>, <strong>08:30</strong> para <em>Falta</em>, ou <strong>12:45</strong> para simular <em>Saída</em> oficial.
              </div>
            </div>
          )}
        </div>

      </div>

      {/* RIGHT PANEL: RECENT FEED ACTIVITY FEED */}
      <div id="punch-feed-panel" className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-md border border-slate-200/50 dark:border-slate-800 flex flex-col gap-4">
        
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#C8A227]" />
            Leituras Recentes de Hoje
          </h4>
        </div>

        <div id="logs-list-wrapper" className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[500px] lg:max-h-none">
          {punchLogs.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs font-light">
              Nenhuma leitura biométrica registada até ao momento.
            </div>
          ) : (
            punchLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-xs flex justify-between items-center hover:shadow-sm transition-all"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-800 dark:text-slate-200">{log.docenteNome}</div>
                  <div className="text-[10px] text-slate-400">
                    {log.disciplina} · {log.sala}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">{log.hora}</div>
                </div>

                <span className={`text-[9px] px-2 py-0.5 font-bold rounded uppercase tracking-wider ${
                  log.tipo === 'SAIDA'
                    ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
                    : log.estado === 'PRESENTE'
                    ? 'bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400'
                    : log.estado === 'ATRASO'
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                    : 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400'
                }`}>
                  {log.tipo === 'SAIDA' ? 'SAÍDA' : log.estado}
                </span>
              </div>
            ))
          )}
        </div>

      </div>

    </div>
  );
}
