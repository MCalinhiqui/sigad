/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { repository } from '../data/repository';
import { exportToExcel, ExcelColumn } from '../utils/excelGenerator';
import { exportToPDF, PDFColumn } from '../utils/pdfGenerator';
import {
  FileSpreadsheet, FileText, Search, Printer, Filter, Calendar, Users, Home, TrendingUp, Award, Layers
} from 'lucide-react';

type ReportType = 'DIARIO' | 'MENSAL' | 'DEPARTAMENTO' | 'DISCIPLINA' | 'FALTAS' | 'INDIVIDUAL' | 'PAYROLL';

export default function ReportsView() {
  const [db, setDb] = useState(repository.getState());
  const [activeReport, setActiveReport] = useState<ReportType>('MENSAL');

  // Filters
  const [filterDate, setFilterDate] = useState('2026-05-04'); // default demo date
  const [filterDocenteId, setFilterDocenteId] = useState('');
  const [filterDeptId, setFilterDeptId] = useState('');
  const [filterTurmaId, setFilterTurmaId] = useState('');

  const refreshState = () => {
    setDb({ ...repository.getState() });
  };

  // 1. DATA ENGINE: Compile the report based on active tab and filters
  const reportData = useMemo(() => {
    switch (activeReport) {
      case 'DIARIO': {
        // Daily Log book for selected date
        const sessoes = db.sessoesAulas.filter(s => s.data === filterDate);
        return sessoes.map(s => {
          const bloco = db.blocosHorarios.find(b => b.id === s.blocoHorarioId);
          const atrib = bloco ? db.atribuicoes.find(a => a.id === bloco.atribuicaoId) : null;
          const doc = atrib ? db.docentes.find(d => d.id === atrib.docenteId) : null;
          const disc = atrib ? db.disciplinas.find(d => d.id === atrib.disciplinaId) : null;
          const turma = atrib ? db.turmas.find(t => t.id === atrib.turmaId) : null;
          const reg = db.registosAssiduidade.find(r => r.sessaoId === s.id);

          return {
            id: s.id,
            hora: `${s.horaInicioPrevista} - ${s.horaFimPrevista}`,
            docente: doc ? doc.nomeCompleto : 'Sem docente',
            disciplina: disc ? disc.nome : '—',
            turma: turma ? `${turma.anoCurricular}º Ano - ${turma.designacao}` : '—',
            entrada: reg?.entradaEm ? new Date(reg.entradaEm).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : '—',
            saida: reg?.saidaEm ? new Date(reg.saidaEm).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : '—',
            estado: reg ? reg.estado : 'AGENDADA',
            observacao: reg?.observacao || '—'
          };
        });
      }

      case 'MENSAL': {
        // Monthly grid consolidated for all active teachers
        return db.docentes.map(doc => {
          const regs = db.registosAssiduidade.filter(r => r.docenteId === doc.id);
          const presentes = regs.filter(r => r.estado === 'PRESENTE').length;
          const atrasos = regs.filter(r => r.estado === 'ATRASO').length;
          const faltasAdmin = regs.filter(r => r.estado === 'FALTA').length;
          const faltasAcum = regs.filter(r => r.estado === 'FALTA_POR_ACUMULACAO').length;
          const justificadas = regs.filter(r => r.estado === 'FALTA_JUSTIFICADA').length;

          const totalSessoes = regs.length;
          const totalFaltas = faltasAdmin + faltasAcum;

          // Compute hours leccionadas vs planeadas
          let planeadasMin = 0;
          let leccionadasMin = 0;

          db.sessoesAulas.forEach(s => {
            const bloco = db.blocosHorarios.find(b => b.id === s.blocoHorarioId);
            if (!bloco) return;
            const atrib = db.atribuicoes.find(a => a.id === bloco.atribuicaoId);
            if (atrib && atrib.docenteId === doc.id) {
              planeadasMin += s.duracaoMinutos;
              const reg = db.registosAssiduidade.find(r => r.sessaoId === s.id && r.docenteId === doc.id);
              if (reg) {
                leccionadasMin += reg.minutosLeccionados;
              }
            }
          });

          const rate = totalSessoes > 0 ? Math.round(((presentes + atrasos) / (totalSessoes - justificadas)) * 100) : 100;

          return {
            id: doc.id,
            numero: doc.numeroMecanografico,
            nome: doc.nomeCompleto,
            presentes,
            atrasos,
            faltas: totalFaltas,
            justificadas,
            planeadas: (planeadasMin / 60).toFixed(1) + 'h',
            leccionadas: (leccionadasMin / 60).toFixed(1) + 'h',
            cumprimento: rate + '%'
          };
        });
      }

      case 'DEPARTAMENTO': {
        // Aggregated stats per FCT department
        return db.departamentos.map(dept => {
          const docs = db.docentes.filter(d => d.departamentoIds.includes(dept.id));
          let totalSessoes = 0;
          let presentes = 0;
          let atrasos = 0;
          let faltas = 0;

          docs.forEach(doc => {
            const regs = db.registosAssiduidade.filter(r => r.docenteId === doc.id);
            totalSessoes += regs.length;
            presentes += regs.filter(r => r.estado === 'PRESENTE').length;
            atrasos += regs.filter(r => r.estado === 'ATRASO').length;
            faltas += regs.filter(r => r.estado === 'FALTA' || r.estado === 'FALTA_POR_ACUMULACAO').length;
          });

          const rate = totalSessoes > 0 ? Math.round(((presentes + atrasos) / totalSessoes) * 100) : 100;

          return {
            id: dept.id,
            nome: dept.nome,
            sigla: dept.sigla,
            docentesCount: docs.length,
            aulasPrevistas: totalSessoes,
            faltasRegistadas: faltas,
            taxaAssiduidade: rate + '%'
          };
        });
      }

      case 'DISCIPLINA': {
        // Logs grouped by class / discipline
        const filteredSessoes = db.sessoesAulas.filter(s => {
          if (filterTurmaId) {
            const bloco = db.blocosHorarios.find(b => b.id === s.blocoHorarioId);
            const atrib = bloco ? db.atribuicoes.find(a => a.id === bloco.atribuicaoId) : null;
            return atrib && atrib.turmaId === filterTurmaId;
          }
          return true;
        });

        return filteredSessoes.map(s => {
          const bloco = db.blocosHorarios.find(b => b.id === s.blocoHorarioId)!;
          const atrib = db.atribuicoes.find(a => a.id === bloco.atribuicaoId)!;
          const disc = db.disciplinas.find(d => d.id === atrib.disciplinaId)!;
          const doc = db.docentes.find(d => d.id === atrib.docenteId);
          const turma = db.turmas.find(t => t.id === atrib.turmaId)!;
          const reg = db.registosAssiduidade.find(r => r.sessaoId === s.id);

          return {
            id: s.id,
            data: s.data,
            turma: `Ano ${turma.anoCurricular} - ${turma.designacao}`,
            disciplina: disc.nome,
            docente: doc ? doc.nomeCompleto : 'Por atribuir',
            duracao: s.duracaoMinutos + ' min',
            leccionados: (reg?.minutosLeccionados || 0) + ' min',
            estado: reg ? reg.estado : 'AGENDADA'
          };
        });
      }

      case 'FALTAS': {
        // Detailed absence log displaying lateness accumulation conversions
        const faltasRegs = db.registosAssiduidade.filter(r => r.estado === 'FALTA' || r.estado === 'FALTA_POR_ACUMULACAO' || r.estado === 'FALTA_JUSTIFICADA');
        return faltasRegs.map(r => {
          const doc = db.docentes.find(d => d.id === r.docenteId);
          const s = db.sessoesAulas.find(sess => sess.id === r.sessaoId);
          let dataFalta = s ? s.data : 'Falta Acumulada';
          let aula = '—';
          if (s) {
            const bloco = db.blocosHorarios.find(b => b.id === s.blocoHorarioId);
            const atrib = bloco ? db.atribuicoes.find(a => a.id === bloco.atribuicaoId) : null;
            const disc = atrib ? db.disciplinas.find(d => d.id === atrib.disciplinaId) : null;
            aula = disc ? disc.nome : '—';
          }

          return {
            id: r.id,
            data: dataFalta,
            docente: doc ? doc.nomeCompleto : 'Docente',
            disciplina: aula,
            tipoFalta: r.estado,
            origem: r.observacao || 'Ausência total na aula'
          };
        });
      }

      case 'INDIVIDUAL': {
        // Individual teacher card log (rh extract)
        if (!filterDocenteId) return [];
        const doc = db.docentes.find(d => d.id === filterDocenteId);
        if (!doc) return [];

        const regs = db.registosAssiduidade.filter(r => r.docenteId === doc.id);
        return regs.map(r => {
          const s = db.sessoesAulas.find(sess => sess.id === r.sessaoId);
          let discNome = 'Aula Geral';
          if (s) {
            const bloco = db.blocosHorarios.find(b => b.id === s.blocoHorarioId);
            const atrib = bloco ? db.atribuicoes.find(a => a.id === bloco.atribuicaoId) : null;
            discNome = atrib ? db.disciplinas.find(d => d.id === atrib.disciplinaId)?.nome || 'Aula' : 'Aula';
          }

          return {
            id: r.id,
            data: s ? s.data : 'Falta por Acumulação',
            disciplina: discNome,
            entrada: r.entradaEm ? new Date(r.entradaEm).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : '—',
            saida: r.saidaEm ? new Date(r.saidaEm).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : '—',
            leccionados: r.minutosLeccionados + ' min',
            estado: r.estado
          };
        });
      }

      case 'PAYROLL': {
        // Worked hours ledger for payroll
        return db.docentes.map(doc => {
          let planeadasMin = 0;
          let leccionadasMin = 0;

          db.sessoesAulas.forEach(s => {
            const bloco = db.blocosHorarios.find(b => b.id === s.blocoHorarioId);
            if (!bloco) return;
            const atrib = db.atribuicoes.find(a => a.id === bloco.atribuicaoId);
            if (atrib && atrib.docenteId === doc.id) {
              planeadasMin += s.duracaoMinutos;
              const reg = db.registosAssiduidade.find(r => r.sessaoId === s.id && r.docenteId === doc.id);
              if (reg) {
                leccionadasMin += reg.minutosLeccionados;
              }
            }
          });

          const planeadasH = parseFloat((planeadasMin / 60).toFixed(2));
          const leccionadasH = parseFloat((leccionadasMin / 60).toFixed(2));
          const deficitH = Math.max(0, parseFloat((planeadasH - leccionadasH).toFixed(2)));

          return {
            id: doc.id,
            numero: doc.numeroMecanografico,
            nome: doc.nomeCompleto,
            categoria: doc.categoria === 'TI' ? 'Tempo Integral' : 'Tempo Parcial',
            planeadasDec: planeadasH,
            leccionadasDec: leccionadasH,
            deficitDec: deficitH,
            taxaCumprimento: planeadasH > 0 ? Math.round((leccionadasH / planeadasH) * 100) + '%' : '100%'
          };
        });
      }

      default:
        return [];
    }
  }, [activeReport, db, filterDate, filterDocenteId, filterDeptId, filterTurmaId]);

  // 2. EXCEL DOWNLOADS ROUTER
  const handleExportExcel = () => {
    let sheetTitle = 'Relatorio_SIGAD';
    let cols: ExcelColumn[] = [];

    switch (activeReport) {
      case 'DIARIO':
        sheetTitle = `Ponto_Diario_${filterDate}`;
        cols = [
          { header: 'Janela Horária', key: 'hora' },
          { header: 'Docente', key: 'docente' },
          { header: 'Disciplina', key: 'disciplina' },
          { header: 'Turma', key: 'turma' },
          { header: 'Entrada', key: 'entrada' },
          { header: 'Saída', key: 'saida' },
          { header: 'Estado', key: 'estado' },
          { header: 'Observação', key: 'observacao' }
        ];
        break;
      case 'MENSAL':
        sheetTitle = 'Mapa_Mensal_Assiduidade';
        cols = [
          { header: 'N.º Mecanográfico', key: 'numero' },
          { header: 'Nome do Docente', key: 'nome' },
          { header: 'Presenças', key: 'presentes' },
          { header: 'Atrasos', key: 'atrasos' },
          { header: 'Faltas', key: 'faltas' },
          { header: 'H. Planeadas', key: 'planeadas' },
          { header: 'H. Leccionadas', key: 'leccionadas' },
          { header: 'Cumprimento (%)', key: 'cumprimento' }
        ];
        break;
      case 'DEPARTAMENTO':
        sheetTitle = 'Relatorio_Departamental';
        cols = [
          { header: 'Departamento', key: 'nome' },
          { header: 'Sigla', key: 'sigla' },
          { header: 'N.º Docentes', key: 'docentesCount' },
          { header: 'Aulas Previstas', key: 'aulasPrevistas' },
          { header: 'Faltas Registadas', key: 'faltasRegistadas' },
          { header: 'Média Assiduidade', key: 'taxaAssiduidade' }
        ];
        break;
      case 'DISCIPLINA':
        sheetTitle = 'Horarios_Leccionados';
        cols = [
          { header: 'Data', key: 'data' },
          { header: 'Turma', key: 'turma' },
          { header: 'Disciplina', key: 'disciplina' },
          { header: 'Docente', key: 'docente' },
          { header: 'Duração Planeada', key: 'duracao' },
          { header: 'Efetivo Leccionado', key: 'leccionados' },
          { header: 'Veredicto', key: 'estado' }
        ];
        break;
      case 'FALTAS':
        sheetTitle = 'Historico_Faltas';
        cols = [
          { header: 'Data', key: 'data' },
          { header: 'Docente', key: 'docente' },
          { header: 'Disciplina', key: 'disciplina' },
          { header: 'Veredicto', key: 'tipoFalta' },
          { header: 'Origem/Trace', key: 'origem' }
        ];
        break;
      case 'INDIVIDUAL':
        sheetTitle = 'Extrato_Docente';
        cols = [
          { header: 'Data', key: 'data' },
          { header: 'Disciplina', key: 'disciplina' },
          { header: 'Entrada', key: 'entrada' },
          { header: 'Saída', key: 'saida' },
          { header: 'Horas Efetivas', key: 'leccionados' },
          { header: 'Veredicto', key: 'estado' }
        ];
        break;
      case 'PAYROLL':
        sheetTitle = 'Lancamento_Salarial_Payroll';
        cols = [
          { header: 'N.º Mecanográfico', key: 'numero' },
          { header: 'Nome Completo', key: 'nome' },
          { header: 'Categoria', key: 'categoria' },
          { header: 'H. Planeadas (Dec)', key: 'planeadasDec' },
          { header: 'H. Leccionadas (Dec)', key: 'leccionadasDec' },
          { header: 'H. Défice (Dec)', key: 'deficitDec' },
          { header: 'Taxa Cumprimento (%)', key: 'taxaCumprimento' }
        ];
        break;
    }

    exportToExcel(sheetTitle, 'SIGAD_Export', cols, reportData);
  };

  // 3. PDF DOWNLOADS ROUTER
  const handleExportPDF = () => {
    let pdfTitle = 'SIGAD';
    let cols: PDFColumn[] = [];
    let orient: 'p' | 'l' = 'p';

    switch (activeReport) {
      case 'DIARIO':
        pdfTitle = `Livro de Ponto Diário - ${filterDate}`;
        cols = [
          { header: 'Janela', dataKey: 'hora' },
          { header: 'Docente', dataKey: 'docente' },
          { header: 'Disciplina', dataKey: 'disciplina' },
          { header: 'Turma', dataKey: 'turma' },
          { header: 'Entrada', dataKey: 'entrada' },
          { header: 'Saída', dataKey: 'saida' },
          { header: 'Estado', dataKey: 'estado' }
        ];
        break;
      case 'MENSAL':
        pdfTitle = 'Mapa Mensal de Assiduidade Geral';
        cols = [
          { header: 'Mecanográfico', dataKey: 'numero' },
          { header: 'Nome do Docente', dataKey: 'nome' },
          { header: 'Pres.', dataKey: 'presentes' },
          { header: 'Atr.', dataKey: 'atrasos' },
          { header: 'Faltas', dataKey: 'faltas' },
          { header: 'H. Plan', dataKey: 'planeadas' },
          { header: 'H. Lecc', dataKey: 'leccionadas' },
          { header: 'Cump (%)', dataKey: 'cumprimento' }
        ];
        orient = 'l';
        break;
      case 'DEPARTAMENTO':
        pdfTitle = 'Relatório de Desempenho por Departamento';
        cols = [
          { header: 'Departamento', dataKey: 'nome' },
          { header: 'Sigla', dataKey: 'sigla' },
          { header: 'Docentes', dataKey: 'docentesCount' },
          { header: 'Aulas Prev.', dataKey: 'aulasPrevistas' },
          { header: 'Faltas', dataKey: 'faltasRegistadas' },
          { header: 'Média Assiduidade', dataKey: 'taxaAssiduidade' }
        ];
        break;
      case 'DISCIPLINA':
        pdfTitle = 'Registo de Horas Leccionadas por Disciplina';
        cols = [
          { header: 'Data', dataKey: 'data' },
          { header: 'Turma', dataKey: 'turma' },
          { header: 'Disciplina', dataKey: 'disciplina' },
          { header: 'Docente', dataKey: 'docente' },
          { header: 'Duração', dataKey: 'duracao' },
          { header: 'Leccionado', dataKey: 'leccionados' },
          { header: 'Veredicto', dataKey: 'estado' }
        ];
        orient = 'l';
        break;
      case 'FALTAS':
        pdfTitle = 'Relatório Detalhado de Faltas e Conversões';
        cols = [
          { header: 'Data', dataKey: 'data' },
          { header: 'Docente', dataKey: 'docente' },
          { header: 'Disciplina', dataKey: 'disciplina' },
          { header: 'Veredicto', dataKey: 'tipoFalta' },
          { header: 'Origem do Alerta', dataKey: 'origem' }
        ];
        orient = 'l';
        break;
      case 'INDIVIDUAL':
        const doc = db.docentes.find(d => d.id === filterDocenteId);
        pdfTitle = `Extrato de Assiduidade - ${doc ? doc.nomeCompleto : 'Docente'}`;
        cols = [
          { header: 'Data', dataKey: 'data' },
          { header: 'Disciplina', dataKey: 'disciplina' },
          { header: 'Entrada', dataKey: 'entrada' },
          { header: 'Saída', dataKey: 'saida' },
          { header: 'H. Efetivas', dataKey: 'leccionados' },
          { header: 'Veredicto', dataKey: 'estado' }
        ];
        break;
      case 'PAYROLL':
        pdfTitle = 'Extrato Consolidado para Processamento Salarial (Payroll)';
        cols = [
          { header: 'Mecanográfico', dataKey: 'numero' },
          { header: 'Nome Completo', dataKey: 'nome' },
          { header: 'Categoria', dataKey: 'categoria' },
          { header: 'H. Planeadas (Dec)', dataKey: 'planeadasDec' },
          { header: 'H. Leccionadas (Dec)', dataKey: 'leccionadasDec' },
          { header: 'H. Défice (Dec)', dataKey: 'deficitDec' },
          { header: 'Taxa Cump', dataKey: 'taxaCumprimento' }
        ];
        orient = 'l';
        break;
    }

    exportToPDF(pdfTitle, cols, reportData, [], orient);
  };

  return (
    <div id="reports-module-view" className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 bg-[#0a0a0a] min-h-screen text-gray-300 transition-colors duration-200">
      
      {/* SIDEBAR TABS PANEL */}
      <div id="reports-sidebar" className="bg-white/5 p-5 rounded-2xl border border-white/10 shadow-lg flex flex-col gap-3 h-fit">
        <h2 className="text-xs font-semibold text-white border-b border-white/10 pb-3">
          Relatórios Oficiais
        </h2>

        <nav className="flex flex-col gap-1.5">
          {[
            { key: 'DIARIO', label: '1. Livro de Ponto Diário' },
            { key: 'MENSAL', label: '2. Mapa Mensal de Assiduidade' },
            { key: 'DEPARTAMENTO', label: '3. Mapa por Departamento' },
            { key: 'DISCIPLINA', label: '4. Relatório por Disciplina' },
            { key: 'FALTAS', label: '5. Relatório Geral de Faltas' },
            { key: 'INDIVIDUAL', label: '6. Extrato de Docente (RH)' },
            { key: 'PAYROLL', label: '7. Mapa de Payroll (Finanças)' }
          ].map(tab => (
            <button
              key={tab.key}
              id={`report-tab-btn-${tab.key}`}
              type="button"
              onClick={() => {
                setActiveReport(tab.key as ReportType);
              }}
              className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl text-left transition-all ${
                activeReport === tab.key
                  ? 'bg-gradient-to-tr from-amber-500/10 to-orange-600/10 border border-amber-500/30 text-amber-500 font-bold'
                  : 'hover:bg-white/[0.02] border border-transparent text-gray-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* CONTENT & TABULAR PREVIEW */}
      <div id="reports-content-panel" className="lg:col-span-3 bg-white/5 p-6 rounded-2xl border border-white/10 shadow-lg flex flex-col gap-4">
        
        {/* REPORT SUB HEADER WITH EXPORT ACTIONS */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">EXTRAÇÃO DE DADOS</span>
            <h1 className="text-base font-bold text-white uppercase tracking-tight">
              {activeReport === 'DIARIO' && 'Livro de Ponto Diário'}
              {activeReport === 'MENSAL' && 'Mapa Mensal de Assiduidade'}
              {activeReport === 'DEPARTAMENTO' && 'Assiduidade por Departamento'}
              {activeReport === 'DISCIPLINA' && 'Logs de Disciplina e Turma'}
              {activeReport === 'FALTAS' && 'Histórico e Conversão de Faltas'}
              {activeReport === 'INDIVIDUAL' && 'Extrato Individual de Docente'}
              {activeReport === 'PAYROLL' && 'Mapa para Lançamento de Salários (Payroll)'}
            </h1>
            <p className="text-xs text-gray-400">Visualize em tempo real antes de extrair os ficheiros assinados.</p>
          </div>

          <div className="flex items-center gap-2 self-stretch sm:self-auto">
            <button
              type="button"
              id="export-excel-btn"
              onClick={handleExportExcel}
              className="flex-1 sm:flex-initial px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-600/10 flex items-center justify-center gap-1 transition-all"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel (.xlsx)
            </button>

            <button
              type="button"
              id="export-pdf-report-btn"
              onClick={handleExportPDF}
              className="flex-1 sm:flex-initial px-3.5 py-1.5 bg-gradient-to-tr from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-amber-500/10 flex items-center justify-center gap-1 transition-all"
            >
              <FileText className="w-4 h-4" />
              PDF (.pdf)
            </button>
          </div>
        </div>

        {/* REPORT FILTER SELECTORS */}
        <div id="reports-filter-panel" className="bg-[#0a0a0a] p-4 rounded-xl border border-white/10 flex flex-wrap gap-4 items-center">
          
          <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-lg border border-white/10 text-xs text-amber-500 font-bold uppercase">
            <Filter className="w-3.5 h-3.5 text-amber-500" />
            <span>Filtro</span>
          </div>

          {activeReport === 'DIARIO' && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">DATA:</span>
              <input
                id="report-date-filter"
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="text-xs py-1 px-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
          )}

          {activeReport === 'INDIVIDUAL' && (
            <div className="flex items-center gap-2 flex-1">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">DOCENTE:</span>
              <select
                id="report-docente-filter"
                value={filterDocenteId}
                onChange={(e) => setFilterDocenteId(e.target.value)}
                className="flex-1 text-xs py-1 px-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                <option value="" className="bg-[#0a0a0a]">-- Seleccione um Docente --</option>
                {db.docentes.map(d => (
                  <option key={d.id} value={d.id} className="bg-[#0a0a0a]">{d.nomeCompleto}</option>
                ))}
              </select>
            </div>
          )}

          {activeReport === 'DISCIPLINA' && (
            <div className="flex items-center gap-2 flex-1">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">TURMA:</span>
              <select
                id="report-turma-filter"
                value={filterTurmaId}
                onChange={(e) => setFilterTurmaId(e.target.value)}
                className="flex-1 text-xs py-1 px-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                <option value="" className="bg-[#0a0a0a]">-- Todas as Turmas --</option>
                {db.turmas.map(t => (
                  <option key={t.id} value={t.id} className="bg-[#0a0a0a]">{t.anoCurricular}º Ano - Turma {t.designacao} · {t.turno}</option>
                ))}
              </select>
            </div>
          )}

          <div className="text-[10px] text-gray-400 font-medium ml-auto">
            Período Activo: II Semestre 2025-2026
          </div>
        </div>

        {/* PREVIEW CONTAINER GRID */}
        <div id="report-preview-grid" className="overflow-x-auto border border-white/10 bg-[#0a0a0a] rounded-xl flex-1 max-h-[500px]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#0e0e0e] border-b border-white/10 text-gray-400 uppercase font-bold text-[10px] tracking-widest sticky top-0">
                {activeReport === 'DIARIO' && (
                  <>
                    <th className="py-2.5 px-3">Janela Horária</th>
                    <th className="py-2.5 px-3">Docente</th>
                    <th className="py-2.5 px-3">Disciplina</th>
                    <th className="py-2.5 px-3">Turma</th>
                    <th className="py-2.5 px-3">Entrada</th>
                    <th className="py-2.5 px-3">Saída</th>
                    <th className="py-2.5 px-3">Estado</th>
                  </>
                )}
                {activeReport === 'MENSAL' && (
                  <>
                    <th className="py-2.5 px-3">N.º Mec.</th>
                    <th className="py-2.5 px-3">Nome Completo</th>
                    <th className="py-2.5 px-3">Presenças</th>
                    <th className="py-2.5 px-3">Atrasos</th>
                    <th className="py-2.5 px-3">Faltas</th>
                    <th className="py-2.5 px-3">H. Planeadas</th>
                    <th className="py-2.5 px-3">H. Leccionadas</th>
                    <th className="py-2.5 px-3 text-right">Cumprimento (%)</th>
                  </>
                )}
                {activeReport === 'DEPARTAMENTO' && (
                  <>
                    <th className="py-2.5 px-3">Departamento</th>
                    <th className="py-2.5 px-3">Sigla</th>
                    <th className="py-2.5 px-3">N.º Docentes</th>
                    <th className="py-2.5 px-3">Aulas Agendadas</th>
                    <th className="py-2.5 px-3">Faltas Registadas</th>
                    <th className="py-2.5 px-3 text-right">Taxa Assiduidade</th>
                  </>
                )}
                {activeReport === 'DISCIPLINA' && (
                  <>
                    <th className="py-2.5 px-3">Data</th>
                    <th className="py-2.5 px-3">Turma</th>
                    <th className="py-2.5 px-3">Disciplina</th>
                    <th className="py-2.5 px-3">Docente</th>
                    <th className="py-2.5 px-3">Duração</th>
                    <th className="py-2.5 px-3">Leccionado</th>
                    <th className="py-2.5 px-3 text-right">Estado</th>
                  </>
                )}
                {activeReport === 'FALTAS' && (
                  <>
                    <th className="py-2.5 px-3">Data</th>
                    <th className="py-2.5 px-3">Docente</th>
                    <th className="py-2.5 px-3">Disciplina</th>
                    <th className="py-2.5 px-3">Veredicto</th>
                    <th className="py-2.5 px-3">Trace/Origem da Alocação</th>
                  </>
                )}
                {activeReport === 'INDIVIDUAL' && (
                  <>
                    <th className="py-2.5 px-3">Data</th>
                    <th className="py-2.5 px-3">Disciplina</th>
                    <th className="py-2.5 px-3">Entrada</th>
                    <th className="py-2.5 px-3">Saída</th>
                    <th className="py-2.5 px-3">Min. Leccionados</th>
                    <th className="py-2.5 px-3 text-right">Veredicto</th>
                  </>
                )}
                {activeReport === 'PAYROLL' && (
                  <>
                    <th className="py-2.5 px-3">N.º Mec.</th>
                    <th className="py-2.5 px-3">Docente</th>
                    <th className="py-2.5 px-3">Categoria</th>
                    <th className="py-2.5 px-3">H. Planeadas</th>
                    <th className="py-2.5 px-3">H. Leccionadas</th>
                    <th className="py-2.5 px-3">H. Défice</th>
                    <th className="py-2.5 px-3 text-right">Taxa Cumprimento</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {reportData.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-gray-500 font-light text-xs">
                    Nenhum registo de assiduidade correspondente aos filtros activos.
                  </td>
                </tr>
              ) : (
                reportData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.01] transition-colors">
                    {activeReport === 'DIARIO' && (
                      <>
                        <td className="py-3 px-3 font-mono font-semibold text-gray-300">{row.hora}</td>
                        <td className="py-3 px-3 font-bold text-white">{row.docente}</td>
                        <td className="py-3 px-3 text-gray-300">{row.disciplina}</td>
                        <td className="py-3 px-3 font-medium text-gray-400">{row.turma}</td>
                        <td className="py-3 px-3 font-mono text-gray-400">{row.entrada}</td>
                        <td className="py-3 px-3 font-mono text-gray-400">{row.saida}</td>
                        <td className="py-3 px-3">
                          <span className={`text-[10px] px-2 py-0.5 rounded-lg font-bold uppercase border ${
                            row.estado === 'PRESENTE' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : (row.estado === 'ATRASO' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20')
                          }`}>
                            {row.estado}
                          </span>
                        </td>
                      </>
                    )}
                    {activeReport === 'MENSAL' && (
                      <>
                        <td className="py-3 px-3 font-mono font-bold text-gray-400">{row.numero}</td>
                        <td className="py-3 px-3 font-bold text-white">{row.nome}</td>
                        <td className="py-3 px-3 font-semibold text-emerald-400">{row.presentes}</td>
                        <td className="py-3 px-3 font-semibold text-amber-400">{row.atrasos}</td>
                        <td className="py-3 px-3 font-semibold text-red-400">{row.faltas}</td>
                        <td className="py-3 px-3 font-mono text-gray-300">{row.planeadas}</td>
                        <td className="py-3 px-3 font-mono text-gray-300">{row.leccionadas}</td>
                        <td className="py-3 px-3 text-right font-black text-amber-500">{row.cumprimento}</td>
                      </>
                    )}
                    {activeReport === 'DEPARTAMENTO' && (
                      <>
                        <td className="py-3 px-3 font-bold text-white">{row.nome}</td>
                        <td className="py-3 px-3 font-mono text-amber-500 font-bold">{row.sigla}</td>
                        <td className="py-3 px-3 font-semibold text-gray-300">{row.docentesCount}</td>
                        <td className="py-3 px-3 font-medium text-gray-400">{row.aulasPrevistas}</td>
                        <td className="py-3 px-3 text-red-400 font-semibold">{row.faltasRegistadas}</td>
                        <td className="py-3 px-3 text-right font-bold text-emerald-400">{row.taxaAssiduidade}</td>
                      </>
                    )}
                    {activeReport === 'DISCIPLINA' && (
                      <>
                        <td className="py-3 px-3 font-mono font-semibold text-gray-300">{row.data}</td>
                        <td className="py-3 px-3 text-gray-300">{row.turma}</td>
                        <td className="py-3 px-3 font-bold text-white">{row.disciplina}</td>
                        <td className="py-3 px-3 font-semibold text-gray-300">{row.docente}</td>
                        <td className="py-3 px-3 font-mono text-gray-450">{row.duracao}</td>
                        <td className="py-3 px-3 font-mono text-emerald-400">{row.leccionados}</td>
                        <td className="py-3 px-3 text-right">
                          <span className={`text-[10px] px-2 py-0.5 rounded-lg font-bold uppercase border ${
                            row.estado === 'PRESENTE' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'
                          }`}>
                            {row.estado}
                          </span>
                        </td>
                      </>
                    )}
                    {activeReport === 'FALTAS' && (
                      <>
                        <td className="py-3 px-3 font-mono font-semibold text-gray-300">{row.data}</td>
                        <td className="py-3 px-3 font-bold text-white">{row.docente}</td>
                        <td className="py-3 px-3 font-semibold text-gray-300">{row.disciplina}</td>
                        <td className="py-3 px-3">
                          <span className={`text-[10px] px-2 py-0.5 rounded-lg font-bold uppercase border ${
                            row.tipoFalta === 'FALTA_POR_ACUMULACAO'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : row.tipoFalta === 'FALTA_JUSTIFICADA'
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                              : 'bg-red-500/10 text-red-400 border-red-500/20'
                          }`}>
                            {row.tipoFalta}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-gray-400 leading-relaxed font-light">{row.origem}</td>
                      </>
                    )}
                    {activeReport === 'INDIVIDUAL' && (
                      <>
                        <td className="py-3 px-3 font-mono font-semibold text-gray-300">{row.data}</td>
                        <td className="py-3 px-3 font-bold text-white">{row.disciplina}</td>
                        <td className="py-3 px-3 font-mono text-gray-400">{row.entrada}</td>
                        <td className="py-3 px-3 font-mono text-gray-400">{row.saida}</td>
                        <td className="py-3 px-3 font-mono text-gray-400">{row.leccionados}</td>
                        <td className="py-3 px-3 text-right">
                          <span className={`text-[10px] px-2 py-0.5 rounded-lg font-bold uppercase border ${
                            row.estado === 'PRESENTE' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'
                          }`}>
                            {row.estado}
                          </span>
                        </td>
                      </>
                    )}
                    {activeReport === 'PAYROLL' && (
                      <>
                        <td className="py-3 px-3 font-mono font-bold text-gray-400">{row.numero}</td>
                        <td className="py-3 px-3 font-bold text-white">{row.nome}</td>
                        <td className="py-3 px-3">
                          <span className="text-[10px] font-semibold text-gray-450 uppercase">{row.categoria}</span>
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-gray-300">{row.planeadasDec} h</td>
                        <td className="py-3 px-3 font-mono text-emerald-400 font-semibold">{row.leccionadasDec} h</td>
                        <td className="py-3 px-3 font-mono text-red-400 font-semibold">{row.deficitDec} h</td>
                        <td className="py-3 px-3 text-right font-black text-amber-500">{row.taxaCumprimento}</td>
                      </>
                    )}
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
