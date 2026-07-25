/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { repository } from '../data/repository';
import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, LineChart, Line, AreaChart, Area
} from 'recharts';
import {
  Users, Calendar, Clock, Award, ShieldAlert, CheckCircle, ChevronDown, Filter, RefreshCw,
  X, AlertTriangle, Check, FileText, Send
} from 'lucide-react';

export default function DashboardView() {
  const [db, setDb] = useState(repository.getState());
  const [filterDept, setFilterDept] = useState('all');
  const [filterTurno, setFilterTurno] = useState('all');

  const refreshState = () => {
    setDb({ ...repository.getState() });
  };

  const resetFiltersAndRefresh = () => {
    setFilterDept('all');
    setFilterTurno('all');
    setDb({ ...repository.getState() });
  };

  // 1. STATS ENGINE (KPI Cards)
  const stats = useMemo(() => {
    const totalDocentes = db.docentes.filter(d => d.activo).length;

    // Filtered registos
    const registos = db.registosAssiduidade.filter(r => {
      if (filterDept !== 'all') {
        const doc = db.docentes.find(d => d.id === r.docenteId);
        if (!doc || !doc.departamentoIds.includes(filterDept)) return false;
      }
      if (filterTurno !== 'all') {
        const sessao = db.sessoesAulas.find(s => s.id === r.sessaoId);
        if (!sessao) return false;
        const bloco = db.blocosHorarios.find(b => b.id === sessao.blocoHorarioId);
        if (!bloco) return false;
        const atrib = db.atribuicoes.find(a => a.id === bloco.atribuicaoId);
        if (!atrib) return false;
        const turma = db.turmas.find(t => t.id === atrib.turmaId);
        if (!turma || turma.turno !== filterTurno) return false;
      }
      return true;
    });

    const totalRegistos = registos.length;
    const presentes = registos.filter(r => r.estado === 'PRESENTE').length;
    const atrasos = registos.filter(r => r.estado === 'ATRASO').length;
    const faltas = registos.filter(r => r.estado === 'FALTA' || r.estado === 'FALTA_POR_ACUMULACAO').length;
    const justificadas = registos.filter(r => r.estado === 'FALTA_JUSTIFICADA').length;

    const presencaRate = totalRegistos > 0 
      ? Math.round(((presentes + atrasos) / (totalRegistos - justificadas)) * 100) 
      : 100;

    // Horas planeadas vs leccionadas
    let totalPlaneadasMin = 0;
    let totalLeccionadasMin = 0;

    db.sessoesAulas.forEach(s => {
      // Apply filters
      const bloco = db.blocosHorarios.find(b => b.id === s.blocoHorarioId);
      if (!bloco) return;
      const atrib = db.atribuicoes.find(a => a.id === bloco.atribuicaoId);
      if (!atrib || !atrib.docenteId) return;

      if (filterDept !== 'all') {
        const doc = db.docentes.find(d => d.id === atrib.docenteId);
        if (!doc || !doc.departamentoIds.includes(filterDept)) return;
      }
      if (filterTurno !== 'all') {
        const turma = db.turmas.find(t => t.id === atrib.turmaId);
        if (!turma || turma.turno !== filterTurno) return;
      }

      totalPlaneadasMin += s.duracaoMinutos;

      const reg = db.registosAssiduidade.find(r => r.sessaoId === s.id && r.docenteId === atrib.docenteId);
      if (reg) {
        totalLeccionadasMin += reg.minutosLeccionados;
      }
    });

    // Alert: Docentes with high absences (>= 3 absences)
    const teachersAbsences: { [key: string]: number } = {};
    registos.forEach(r => {
      if (r.estado === 'FALTA' || r.estado === 'FALTA_POR_ACUMULACAO') {
        teachersAbsences[r.docenteId] = (teachersAbsences[r.docenteId] || 0) + 1;
      }
    });
    const docentesEmRisco = Object.values(teachersAbsences).filter(count => count >= 3).length;

    return {
      totalDocentes,
      presencaRate,
      presentes,
      atrasos,
      faltas,
      justificadas,
      totalRegistos,
      horasPlaneadas: Math.round(totalPlaneadasMin / 60),
      horasLeccionadas: Math.round(totalLeccionadasMin / 60),
      docentesEmRisco
    };
  }, [db, filterDept, filterTurno]);

  // 2. CHART 1: ABSENCES PER TEACHER (Top 15 - Requisito R1)
  const absencesChartData = useMemo(() => {
    const counts: { [key: string]: { id: string; nome: string; faltas: number; justificadas: number } } = {};
    
    db.docentes.forEach(d => {
      counts[d.id] = { id: d.id, nome: d.nomeCompleto.replace(/^(lic\.|m\.sc\.|phd\.)\s+/, ''), faltas: 0, justificadas: 0 };
    });

    db.registosAssiduidade.forEach(r => {
      if (counts[r.docenteId]) {
        if (r.estado === 'FALTA' || r.estado === 'FALTA_POR_ACUMULACAO') {
          counts[r.docenteId].faltas += 1;
        } else if (r.estado === 'FALTA_JUSTIFICADA') {
          counts[r.docenteId].justificadas += 1;
        }
      }
    });

    // Apply department filter
    let list = Object.values(counts);
    if (filterDept !== 'all') {
      list = list.filter(item => {
        const d = db.docentes.find(doc => doc.id === item.id);
        return d && d.departamentoIds.includes(filterDept);
      });
    }

    // Sort by absolute absences descending
    return list
      .sort((a, b) => b.faltas - a.faltas)
      .slice(0, 15);
  }, [db, filterDept]);

  // 3. CHART 2: PLANNED VS WORKED HOURS (Requisito R2)
  const hoursComparisonChartData = useMemo(() => {
    const metrics: { [key: string]: { nome: string; planeadas: number; leccionadas: number } } = {};

    db.sessoesAulas.forEach(s => {
      const bloco = db.blocosHorarios.find(b => b.id === s.blocoHorarioId);
      if (!bloco) return;
      const atrib = db.atribuicoes.find(a => a.id === bloco.atribuicaoId);
      if (!atrib || !atrib.docenteId) return;

      const doc = db.docentes.find(d => d.id === atrib.docenteId);
      if (!doc) return;

      // Filter
      if (filterDept !== 'all' && !doc.departamentoIds.includes(filterDept)) return;

      const key = doc.id;
      if (!metrics[key]) {
        metrics[key] = {
          nome: doc.nomeCompleto.replace(/^(lic\.|m\.sc\.|phd\.)\s+/, ''),
          planeadas: 0,
          leccionadas: 0
        };
      }

      metrics[key].planeadas += s.duracaoMinutos;
      
      const reg = db.registosAssiduidade.find(r => r.sessaoId === s.id && r.docenteId === doc.id);
      if (reg) {
        metrics[key].leccionadas += reg.minutosLeccionados;
      }
    });

    return Object.values(metrics)
      .map(item => ({
        nome: item.nome,
        'Horas Planeadas': parseFloat((item.planeadas / 60).toFixed(1)),
        'Horas Leccionadas': parseFloat((item.leccionadas / 60).toFixed(1)),
        cumprimento: item.planeadas > 0 ? Math.round((item.leccionadas / item.planeadas) * 100) : 100
      }))
      .sort((a, b) => b['Horas Planeadas'] - a['Horas Planeadas'])
      .slice(0, 10);
  }, [db, filterDept]);

  // 4. CHART 3: STATUS DISTRIBUTION PIE
  const statusDistributionData = useMemo(() => {
    return [
      { name: 'Presente (Pontual)', value: stats.presentes, color: '#16A34A' },
      { name: 'Atraso Autorizado', value: stats.atrasos, color: '#F59E0B' },
      { name: 'Faltas Directas/Acumulação', value: stats.faltas, color: '#DC2626' },
      { name: 'Faltas Justificadas', value: stats.justificadas, color: '#6366F1' }
    ].filter(x => x.value > 0);
  }, [stats]);

  // 5. CHART 4: PERFORMANCE BY DEPARTMENT
  const deptPerformanceData = useMemo(() => {
    return db.departamentos.map(dept => {
      const deRegistos = db.registosAssiduidade.filter(r => {
        const doc = db.docentes.find(d => d.id === r.docenteId);
        return doc && doc.departamentoIds.includes(dept.id);
      });

      const total = deRegistos.length;
      const pres = deRegistos.filter(r => r.estado === 'PRESENTE' || r.estado === 'ATRASO').length;
      const rate = total > 0 ? Math.round((pres / total) * 100) : 100;

      return {
        name: dept.sigla,
        'Taxa de Assiduidade (%)': rate
      };
    });
  }, [db]);

  // 6. ALERTS & NOTIFICATIONS LOGIC (Section 5.4 Warning list)
  const alerts = useMemo(() => {
    const list: { id: string; tipo: 'PAGAMENTO' | 'ATRASO' | 'AUSENCIA'; docente: string; descricao: string; meta?: any }[] = [];

    // Check docentes close to 3 weekly lates
    const currentWeekLates: { [key: string]: { [weekKey: string]: string[] } } = {};
    db.registosAssiduidade.forEach(r => {
      if (r.estado === 'ATRASO' && !r.atrasoConsumido) {
        const sessao = db.sessoesAulas.find(s => s.id === r.sessaoId);
        if (sessao) {
          const { week, year } = repository.getISOWeekAndYear(sessao.data);
          const weekKey = `${year}-W${week}`;
          if (!currentWeekLates[r.docenteId]) {
            currentWeekLates[r.docenteId] = {};
          }
          if (!currentWeekLates[r.docenteId][weekKey]) {
            currentWeekLates[r.docenteId][weekKey] = [];
          }
          currentWeekLates[r.docenteId][weekKey].push(r.id);
        }
      }
    });

    Object.entries(currentWeekLates).forEach(([docId, weeks]) => {
      Object.entries(weeks).forEach(([weekKey, listIds]) => {
        if (listIds.length === 2) {
          const doc = db.docentes.find(d => d.id === docId);
          list.push({
            id: `alert-late-${docId}-${weekKey}`,
            tipo: 'ATRASO',
            docente: doc ? doc.nomeCompleto : 'Docente',
            descricao: `Acumulou 2 atrasos na semana ${weekKey}. O próximo gerará automaticamente uma Falta Administrativa.`,
            meta: { docId, weekKey, registosIds: listIds }
          });
        }
      });
    });

    // Check missing exit punches
    db.registosAssiduidade.forEach(r => {
      if (r.entradaEm && !r.saidaEm) {
        const doc = db.docentes.find(d => d.id === r.docenteId);
        const sessao = db.sessoesAulas.find(s => s.id === r.sessaoId);
        if (doc && sessao) {
          list.push({
            id: `alert-exit-${r.id}`,
            tipo: 'PAGAMENTO',
            docente: doc.nomeCompleto,
            descricao: `Entrou às ${new Date(r.entradaEm).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })} no dia ${sessao.data} mas não registou saída.`,
            meta: { registoId: r.id, entradaEm: r.entradaEm, data: sessao.data, duracaoMinutos: sessao.duracaoMinutos }
          });
        }
      }
    });

    // Pending justifications
    const pendentes = db.justificacoes.filter(j => j.estado === 'PENDENTE');
    pendentes.forEach(j => {
      const doc = db.docentes.find(d => d.id === j.docenteId);
      list.push({
        id: `alert-just-${j.id}`,
        tipo: 'AUSENCIA',
        docente: doc ? doc.nomeCompleto : 'Docente',
        descricao: `Submeteu justificação de falta por "${j.motivo}" aguardando revisão oficial.`,
        meta: { justificacaoId: j.id, motivo: j.motivo, desc: j.descricaoDetetalhada }
      });
    });

    return list.slice(0, 10);
  }, [db]);

  return (
    <div id="dashboard-view-wrapper" className="p-4 md:p-6 space-y-6 bg-[#0a0a0a] min-h-screen transition-colors duration-200">
      
      {/* HEADER CONTROL BAR */}
      <div id="dashboard-header" className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/5 p-5 rounded-2xl border border-white/10 shadow-lg">
        <div>
          <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">Visão Integrada</span>
          <h1 className="text-xl font-light text-white tracking-tight flex items-center gap-2">
            SIGAD <span className="font-semibold">Dashboard</span>
            <span className="text-[9px] px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full font-bold uppercase tracking-wider">UÓR · FCT</span>
          </h1>
          <p className="text-xs text-gray-400">Indicadores de Assiduidade e Taxa de Cumprimento de Carga Lectiva do Semestre Activo.</p>
        </div>

        {/* Global Dashboard Filters */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          
          <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 py-1.5 px-3 rounded-xl text-xs text-gray-400">
            <Filter className="w-3.5 h-3.5" />
            <span className="font-medium">Filtrar:</span>
          </div>

          <select
            id="filter-dept-dashboard"
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="text-xs py-1.5 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-amber-500"
          >
            <option value="all" className="bg-[#0a0a0a]">Todos Departamentos</option>
            {db.departamentos.map(d => (
              <option key={d.id} value={d.id} className="bg-[#0a0a0a]">{d.sigla}</option>
            ))}
          </select>

          <select
            id="filter-turno-dashboard"
            value={filterTurno}
            onChange={(e) => setFilterTurno(e.target.value)}
            className="text-xs py-1.5 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-amber-500"
          >
            <option value="all" className="bg-[#0a0a0a]">Todos Turnos</option>
            <option value="Manhã" className="bg-[#0a0a0a]">Manhã</option>
            <option value="Tarde" className="bg-[#0a0a0a]">Tarde</option>
            <option value="Noite" className="bg-[#0a0a0a]">Noite</option>
          </select>

          <button
            type="button"
            id="refresh-dashboard-btn"
            onClick={resetFiltersAndRefresh}
            className="p-2 bg-white/5 border border-white/10 text-gray-300 hover:text-white rounded-xl hover:bg-white/10 transition-all"
            title="Repor filtros e actualizar"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

        </div>
      </div>

      {/* KPI GRID */}
      <div id="kpi-grid" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1: Active Teachers */}
        <div className="bg-white/5 p-5 rounded-2xl border border-white/10 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block">Docentes Activos</span>
            <span className="block text-3xl font-light text-white">{stats.totalDocentes}</span>
          </div>
          <div className="p-3.5 bg-white/5 border border-white/10 rounded-xl text-white">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Attendance Ratio */}
        <div className="bg-white/5 p-5 rounded-2xl border border-white/10 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block">Média de Assiduidade</span>
            <span className="block text-3xl font-light text-emerald-400">{stats.presencaRate}%</span>
          </div>
          <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
            <Award className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3: Fulfilled Hours */}
        <div className="bg-white/5 p-5 rounded-2xl border border-white/10 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block">Horas Efectivas (Mês)</span>
            <span className="block text-3xl font-light text-white">
              {stats.horasLeccionadas} <span className="text-xs text-gray-500">/ {stats.horasPlaneadas}h</span>
            </span>
          </div>
          <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4: Teachers at Payroll Risk */}
        <div className="bg-white/5 p-5 rounded-2xl border border-white/10 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block">Docentes em Risco</span>
            <span className="block text-3xl font-light text-red-400">{stats.docentesEmRisco}</span>
          </div>
          <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* DETAILED RECHARTS CHARTS SECTION */}
      <div id="charts-layouts-grid" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CHART 1: ABSENCES BY TEACHER (Top 15 - Requisito R1) */}
        <div id="chart-absences-card" className="bg-white/5 p-6 rounded-2xl border border-white/10 space-y-4 shadow-lg">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">Indicador R1</span>
            <h3 className="text-base font-semibold text-white tracking-tight">Total de Faltas por Docente</h3>
            <p className="text-xs text-gray-400 font-light mt-1">Soma de faltas administrativas diretas e por acumulação na escala do semestre.</p>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={absencesChartData}
                margin={{ top: 5, right: 20, left: 30, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255, 255, 255, 0.05)" />
                <XAxis type="number" stroke="#64748b" fontSize={9} />
                <YAxis dataKey="nome" type="category" stroke="#64748b" fontSize={9} width={90} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0a0a0a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                  itemStyle={{ color: '#ccc' }}
                />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 9 }} />
                <Bar name="Faltas Acumuladas" dataKey="faltas" fill="#ef4444" radius={[0, 4, 4, 0]} />
                <Bar name="Faltas Justificadas" dataKey="justificadas" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 2: PLANNED VS WORKED HOURS (Top 10 - Requisito R2) */}
        <div id="chart-hours-card" className="bg-white/5 p-6 rounded-2xl border border-white/10 space-y-4 shadow-lg">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">Indicador R2</span>
            <h3 className="text-base font-semibold text-white tracking-tight">Horas Planeadas vs. Efectivas</h3>
            <p className="text-xs text-gray-400 font-light mt-1">Comparação de tempos programados com leccionados efetivos por docente (HH:MM).</p>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={hoursComparisonChartData}
                margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.05)" />
                <XAxis dataKey="nome" stroke="#64748b" fontSize={8} interval={0} angle={-20} textAnchor="end" height={45} />
                <YAxis stroke="#64748b" fontSize={9} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0a0a0a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  labelStyle={{ color: '#fff' }}
                />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 9 }} />
                <Bar name="H. Planeadas" dataKey="Horas Planeadas" fill="rgba(255, 255, 255, 0.15)" radius={[4, 4, 0, 0]} />
                <Bar name="H. Leccionadas" dataKey="Horas Leccionadas" fill="#eab308" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 3: STATUS PIE CHART */}
        <div id="chart-pie-card" className="bg-white/5 p-6 rounded-2xl border border-white/10 space-y-4 shadow-lg">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">Semântica de Presença</span>
            <h3 className="text-base font-semibold text-white tracking-tight">Distribuição de Estados</h3>
            <p className="text-xs text-gray-400 font-light mt-1">Veredicto geral das marcações de presença registadas pelo leitor biométrico.</p>
          </div>
          <div className="h-64 flex justify-center items-center">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            <div className="w-1/2 space-y-2.5 pl-6 border-l border-white/10">
              {statusDistributionData.map((entry, index) => (
                <div key={index} className="flex items-start gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full mt-0.5" style={{ backgroundColor: entry.color }}></div>
                  <div>
                    <span className="block font-bold text-white">{entry.value}</span>
                    <span className="text-[10px] text-gray-400 font-light leading-tight">{entry.name}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CHART 4: DEPARTMENT PERFORMANCE STACKS */}
        <div id="chart-depts-card" className="bg-white/5 p-6 rounded-2xl border border-white/10 space-y-4 shadow-lg">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">Desempenho por Núcleo</span>
            <h3 className="text-base font-semibold text-white tracking-tight">Assiduidade por Departamento</h3>
            <p className="text-xs text-gray-400 font-light mt-1">Taxa de presença consolidada (Pontuais + Atrasos) por departamento da FCT.</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={deptPerformanceData}
                margin={{ top: 20, right: 10, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.05)" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={9} />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={9} />
                <Tooltip />
                <Bar dataKey="Taxa de Assiduidade (%)" fill="#eab308" radius={[6, 6, 0, 0]} maxBarSize={50} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* WARNING BOARD / ALERTS TABLE PANEL (Section 5.4 Warm list) */}
      <div id="urgent-alerts-panel" className="bg-white/5 p-6 rounded-2xl border border-white/10 space-y-4 shadow-lg">
        <div className="border-b border-white/10 pb-3 flex justify-between items-center">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">Painel de Alarmes</span>
            <h3 className="text-base font-semibold text-white tracking-tight">Alertas de Risco de Payroll e Assiduidade</h3>
            <p className="text-xs text-gray-400 mt-1 font-light">Pendências críticas, saídas não-registadas e limites de atraso acumulados por docentes.</p>
          </div>
          <span className="text-[10px] px-2.5 py-0.5 bg-red-500/10 text-red-400 font-bold border border-red-500/20 rounded-lg uppercase tracking-wider">
            {alerts.length} Urgentes
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-gray-400 uppercase font-extrabold tracking-widest text-[9px]">
                <th className="py-3 px-4">Docente</th>
                <th className="py-3 px-4">Natureza</th>
                <th className="py-3 px-4">Mensagem de Risco</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {alerts.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-gray-500 font-light text-xs">
                    Nenhum alerta crítico ativo na escala de controlo.
                  </td>
                </tr>
              ) : (
                alerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 px-4 font-semibold text-white whitespace-nowrap">{alert.docente}</td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className={`text-[9px] px-2.5 py-1 font-bold rounded uppercase tracking-wider ${
                        alert.tipo === 'ATRASO'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : alert.tipo === 'PAGAMENTO'
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                        {alert.tipo === 'ATRASO' ? 'Limite Atrasos' : alert.tipo === 'PAGAMENTO' ? 'S. Não Registada' : 'Falta Justificada'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-gray-300 leading-relaxed text-xs font-medium break-words">
                      {alert.descricao}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
