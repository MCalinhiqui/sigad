/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { repository } from '../data/repository';
import { Turma, Docente, Disciplina, Atribuicao, BlocoHorario, Sala, Tempo } from '../types/dominio';
import { exportToPDF, PDFColumn } from '../utils/pdfGenerator';
import { Calendar, Users, Home, AlertCircle, CheckCircle, Plus, Trash2, Printer, Layers } from 'lucide-react';

export default function ScheduleView() {
  const [db, setDb] = useState(repository.getState());
  const [selectedTurmaId, setSelectedTurmaId] = useState('');
  const [selectedViewType, setSelectedViewType] = useState<'TURMA' | 'DOCENTE' | 'SALA'>('TURMA');
  
  // Alternatives viewing states
  const [selectedDocenteId, setSelectedDocenteId] = useState('');
  const [selectedSalaId, setSelectedSalaId] = useState('');

  // Editing state for new/editing schedules
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalDay, setModalDay] = useState<number>(1);
  const [modalStartTempo, setModalStartTempo] = useState<number>(1);
  const [modalEndTempo, setModalEndTempo] = useState<number>(2);
  const [modalDisciplinaId, setModalDisciplinaId] = useState('');
  const [modalDocenteId, setModalDocenteId] = useState('');
  const [modalSalaId, setModalSalaId] = useState('');

  // Validation alerts and checks
  const [validationAlerts, setValidationAlerts] = useState<string[]>([]);

  // State for custom delete confirmation modal
  const [blockToDelete, setBlockToDelete] = useState<{ blockId: string; tempoId: string } | null>(null);

  // Update DB state
  const refreshDb = () => {
    setDb({ ...repository.getState() });
  };

  useEffect(() => {
    if (db.turmas.length > 0 && !selectedTurmaId) {
      setSelectedTurmaId(db.turmas[0].id);
    }
  }, [db]);

  // Run validators whenever selected class or schedules change
  useEffect(() => {
    runScheduleValidations();
  }, [selectedTurmaId, db.blocosHorarios]);

  const runScheduleValidations = () => {
    if (!selectedTurmaId) return;
    const alerts: string[] = [];
    const classBlocks = db.blocosHorarios.filter(b => {
      const atrib = db.atribuicoes.find(a => a.id === b.atribuicaoId);
      return atrib && atrib.turmaId === selectedTurmaId;
    });

    const currentClass = db.turmas.find(t => t.id === selectedTurmaId);
    if (!currentClass) return;

    // Validate 1: Discipline weekly loads vs schedule hours
    // Sum total assigned tempos per discipline in this class
    const disciplineTemposSum: { [key: string]: number } = {};
    classBlocks.forEach(b => {
      const atrib = db.atribuicoes.find(a => a.id === b.atribuicaoId)!;
      disciplineTemposSum[atrib.disciplinaId] = (disciplineTemposSum[atrib.disciplinaId] || 0) + b.tempoIds.length;
    });

    // Check all disciplines assigned to this course/year
    const classDisciplines = db.disciplinas.filter(d => d.anoCurricular === currentClass.anoCurricular && d.activo);
    classDisciplines.forEach(d => {
      const assigned = disciplineTemposSum[d.id] || 0;
      if (assigned !== d.cargaSemanalTempos) {
        alerts.push(`Carga Divergente: A disciplina «${d.nome}» tem ${assigned} tempos atribuídos no horário semanal, mas a carga declarada na ficha é de ${d.cargaSemanalTempos} tempos.`);
      }
    });

    // Validate 2: Double-booking of Docente
    classBlocks.forEach(b1 => {
      const atrib1 = db.atribuicoes.find(a => a.id === b1.atribuicaoId)!;
      if (!atrib1.docenteId) return;

      // Find other blocks on the same day with overlapping tempos
      db.blocosHorarios.forEach(b2 => {
        if (b1.id === b2.id) return;
        const atrib2 = db.atribuicoes.find(a => a.id === b2.atribuicaoId)!;
        if (atrib2.docenteId !== atrib1.docenteId) return;

        if (b1.diaSemana === b2.diaSemana) {
          const overlap = b1.tempoIds.some(t => b2.tempoIds.includes(t));
          if (overlap) {
            const doc = db.docentes.find(d => d.id === atrib1.docenteId);
            const t2 = db.turmas.find(t => t.id === atrib2.turmaId);
            alerts.push(`Conflito de Docente: O docente ${doc?.nomeCompleto} está atribuído em simultâneo no dia ${getDayName(b1.diaSemana)} à Turma ${currentClass.designacao} e à Turma ${t2?.designacao || 'Outra'}.`);
          }
        }
      });
    });

    // Validate 3: Double-booking of Room (Sala)
    classBlocks.forEach(b1 => {
      db.blocosHorarios.forEach(b2 => {
        if (b1.id === b2.id) return;
        if (b1.salaId !== b2.salaId) return;
        if (b1.diaSemana === b2.diaSemana) {
          const overlap = b1.tempoIds.some(t => b2.tempoIds.includes(t));
          if (overlap) {
            const sala = db.salas.find(s => s.id === b1.salaId);
            const atrib2 = db.atribuicoes.find(a => a.id === b2.atribuicaoId);
            const t2 = db.turmas.find(t => t.id === atrib2?.turmaId);
            alerts.push(`Conflito de Sala: A sala ${sala?.nome} está sobreposta no dia ${getDayName(b1.diaSemana)} com a Turma ${t2?.designacao || 'Outra'}.`);
          }
        }
      });
    });

    setValidationAlerts([...new Set(alerts)]);
  };

  const getDayName = (d: number) => {
    const names = ['', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'];
    return names[d] || '';
  };

  // Grid renderer matrix
  const days = [1, 2, 3, 4, 5];
  const tempos = [1, 2, 3, 4, 5, 6];

  // Helper to fetch Cell data
  const getCellData = (day: number, tempoIndex: number) => {
    // Current class filters
    if (selectedViewType === 'TURMA') {
      if (!selectedTurmaId) return null;
      const t = db.turmas.find(tu => tu.id === selectedTurmaId)!;
      const tempoPrefix = t.turno === 'Manhã' ? 't-m' : (t.turno === 'Tarde' ? 't-t' : 't-n');
      const targetTempoId = `${tempoPrefix}${tempoIndex}`;

      const block = db.blocosHorarios.find(b => {
        if (b.diaSemana !== day) return false;
        const atrib = db.atribuicoes.find(a => a.id === b.atribuicaoId);
        return atrib && atrib.turmaId === selectedTurmaId && b.tempoIds.includes(targetTempoId);
      });

      if (!block) return null;
      const atrib = db.atribuicoes.find(a => a.id === block.atribuicaoId)!;
      const disc = db.disciplinas.find(d => d.id === atrib.disciplinaId)!;
      const doc = db.docentes.find(d => d.id === atrib.docenteId);

      return {
        blockId: block.id,
        disc,
        doc,
        tempoId: targetTempoId,
        sala: db.salas.find(s => s.id === block.salaId)
      };
    } else if (selectedViewType === 'DOCENTE') {
      if (!selectedDocenteId) return null;
      // We look across all classes
      // We need to resolve the matching shift dynamically
      const block = db.blocosHorarios.find(b => {
        if (b.diaSemana !== day) return false;
        const atrib = db.atribuicoes.find(a => a.id === b.atribuicaoId);
        if (!atrib || atrib.docenteId !== selectedDocenteId) return false;
        
        // Match specific tempo order
        const turma = db.turmas.find(tu => tu.id === atrib.turmaId)!;
        const tempoPrefix = turma.turno === 'Manhã' ? 't-m' : (turma.turno === 'Tarde' ? 't-t' : 't-n');
        return b.tempoIds.includes(`${tempoPrefix}${tempoIndex}`);
      });

      if (!block) return null;
      const atrib = db.atribuicoes.find(a => a.id === block.atribuicaoId)!;
      const disc = db.disciplinas.find(d => d.id === atrib.disciplinaId)!;
      const turma = db.turmas.find(tu => tu.id === atrib.turmaId)!;
      const tempoPrefix = turma.turno === 'Manhã' ? 't-m' : (turma.turno === 'Tarde' ? 't-t' : 't-n');
      const targetTempoId = `${tempoPrefix}${tempoIndex}`;

      return {
        blockId: block.id,
        disc,
        turma,
        tempoId: targetTempoId,
        sala: db.salas.find(s => s.id === block.salaId)
      };
    } else {
      // VIEW BY SALA
      if (!selectedSalaId) return null;
      const block = db.blocosHorarios.find(b => {
        if (b.diaSemana !== day || b.salaId !== selectedSalaId) return false;
        const atrib = db.atribuicoes.find(a => a.id === b.atribuicaoId);
        if (!atrib) return false;
        const turma = db.turmas.find(tu => tu.id === atrib.turmaId)!;
        const tempoPrefix = turma.turno === 'Manhã' ? 't-m' : (turma.turno === 'Tarde' ? 't-t' : 't-n');
        return b.tempoIds.includes(`${tempoPrefix}${tempoIndex}`);
      });

      if (!block) return null;
      const atrib = db.atribuicoes.find(a => a.id === block.atribuicaoId)!;
      const disc = db.disciplinas.find(d => d.id === atrib.disciplinaId)!;
      const doc = db.docentes.find(d => d.id === atrib.docenteId);
      const turma = db.turmas.find(tu => tu.id === atrib.turmaId)!;
      const tempoPrefix = turma.turno === 'Manhã' ? 't-m' : (turma.turno === 'Tarde' ? 't-t' : 't-n');
      const targetTempoId = `${tempoPrefix}${tempoIndex}`;

      return {
        blockId: block.id,
        disc,
        doc,
        turma,
        tempoId: targetTempoId
      };
    }
  };

  const handleRemoveBlock = (blockId: string, tempoId: string) => {
    setBlockToDelete({ blockId, tempoId });
  };

  const handleConfirmDelete = () => {
    if (blockToDelete) {
      const { blockId, tempoId } = blockToDelete;
      const block = db.blocosHorarios.find(b => b.id === blockId);
      if (block) {
        const remainingTempoIds = block.tempoIds.filter(id => id !== tempoId);
        if (remainingTempoIds.length === 0) {
          repository.delete('blocosHorarios', blockId);
        } else {
          repository.save('blocosHorarios', {
            ...block,
            tempoIds: remainingTempoIds
          });
        }
      }
      setBlockToDelete(null);
      refreshDb();
    }
  };

  const handleAddScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!modalDisciplinaId || !modalSalaId) {
      alert('Por favor, seleccione uma disciplina e uma sala.');
      return;
    }

    if (modalStartTempo > modalEndTempo) {
      alert('O tempo de início deve ser anterior ou igual ao tempo de fim.');
      return;
    }

    const duration = modalEndTempo - modalStartTempo + 1;
    if (duration < 2 || duration > 6) {
      alert('As regras da UÓR exigem que os blocos de aulas tenham entre 2 e 6 tempos lectivos consecutivos.');
      return;
    }

    // Resolve tempo IDs based on shift
    const t = db.turmas.find(tu => tu.id === selectedTurmaId)!;
    const tempoPrefix = t.turno === 'Manhã' ? 't-m' : (t.turno === 'Tarde' ? 't-t' : 't-n');
    const tempoIds: string[] = [];
    for (let i = modalStartTempo; i <= modalEndTempo; i++) {
      tempoIds.push(`${tempoPrefix}${i}`);
    }

    // Check if assignments exist, otherwise create
    let atrib = db.atribuicoes.find(a => a.turmaId === selectedTurmaId && a.disciplinaId === modalDisciplinaId && a.docenteId === (modalDocenteId || null));
    if (!atrib) {
      atrib = repository.save('atribuicoes', {
        docenteId: modalDocenteId || null,
        disciplinaId: modalDisciplinaId,
        turmaId: selectedTurmaId,
        tipo: 'TP',
        anoLectivo: '2025-2026',
        semestre: 'II',
        activo: true
      });
    }

    // Create the schedule block
    repository.save('blocosHorarios', {
      atribuicaoId: atrib.id,
      diaSemana: modalDay,
      tempoIds,
      salaId: modalSalaId,
      activo: true
    });

    setShowAddModal(false);
    // Clear modal fields
    setModalDisciplinaId('');
    setModalDocenteId('');
    setModalSalaId('');
    refreshDb();
  };

  // PDF timetable exporter
  const handleExportPDF = () => {
    if (!selectedTurmaId) return;
    const currentClass = db.turmas.find(t => t.id === selectedTurmaId)!;
    const course = db.cursos.find(c => c.id === currentClass.cursoId);
    
    // Construct columns and rows
    const cols: PDFColumn[] = [
      { header: 'Tempo', dataKey: 'tempo' },
      { header: 'Segunda', dataKey: 'seg' },
      { header: 'Terça', dataKey: 'ter' },
      { header: 'Quarta', dataKey: 'qua' },
      { header: 'Quinta', dataKey: 'qui' },
      { header: 'Sexta', dataKey: 'sex' }
    ];

    const rows = tempos.map(ord => {
      const getVal = (day: number) => {
        const d = getCellData(day, ord);
        if (!d) return '—';
        return `${d.disc.nome}\n${d.doc ? d.doc.nomeCompleto : 'Por atribuir'}\n[${d.sala ? d.sala.nome : 'S/Sala'}]`;
      };

      // Resolve time window label
      const prefix = currentClass.turno === 'Manhã' ? 't-m' : (currentClass.turno === 'Tarde' ? 't-t' : 't-n');
      const tempRef = db.tempos.find(x => x.id === `${prefix}${ord}`);
      const timeWindow = tempRef ? `\n(${tempRef.horaInicio}–${tempRef.horaFim})` : '';

      return {
        tempo: `${ord}º Tempo${timeWindow}`,
        seg: getVal(1),
        ter: getVal(2),
        qua: getVal(3),
        qui: getVal(4),
        sex: getVal(5)
      };
    });

    const title = `Horário Oficial - Ano Curricular ${currentClass.anoCurricular} · Turma ${currentClass.designacao} · Turno ${currentClass.turno}`;
    const metaFilters = [
      { label: 'Curso', value: course?.nome || 'EIC' },
      { label: 'Ano Académico', value: currentClass.anoLectivo },
      { label: 'Semestre', value: currentClass.semestre },
      { label: 'Sala de Aulas', value: db.salas.find(s => s.id === currentClass.salaId)?.nome || 'Sala' }
    ];

    exportToPDF(title, cols, rows, metaFilters, 'l');
  };

  return (
    <div id="schedule-constructor-view" className="p-4 md:p-6 space-y-6 bg-[#0a0a0a] min-h-screen text-gray-300 transition-colors duration-200">
      
      {/* HEADER CONTROLS */}
      <div id="schedule-header" className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/5 p-5 rounded-2xl border border-white/10 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-tr from-amber-500 to-orange-600 text-white rounded-xl shadow-lg shadow-amber-500/10">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">PLANEAMENTO</span>
            <h1 className="text-lg font-light text-white tracking-tight leading-tight">Construtor de <span className="font-semibold">Horários Académicos</span></h1>
            <p className="text-xs text-gray-400 font-light mt-0.5">Desenho e controlo de grades horárias com verificação de sobreposições em tempo real.</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch md:self-auto">
          <button
            id="view-type-turma-btn"
            onClick={() => setSelectedViewType('TURMA')}
            className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl border transition-all ${
              selectedViewType === 'TURMA'
                ? 'bg-gradient-to-tr from-amber-500 to-orange-600 text-white border-transparent shadow'
                : 'bg-white/5 text-gray-400 border-white/10 hover:text-white hover:bg-white/10'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Turma
          </button>
          
          <button
            id="view-type-docente-btn"
            onClick={() => setSelectedViewType('DOCENTE')}
            className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl border transition-all ${
              selectedViewType === 'DOCENTE'
                ? 'bg-gradient-to-tr from-amber-500 to-orange-600 text-white border-transparent shadow'
                : 'bg-white/5 text-gray-400 border-white/10 hover:text-white hover:bg-white/10'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Docente
          </button>

          <button
            id="view-type-sala-btn"
            onClick={() => setSelectedViewType('SALA')}
            className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl border transition-all ${
              selectedViewType === 'SALA'
                ? 'bg-gradient-to-tr from-amber-500 to-orange-600 text-white border-transparent shadow'
                : 'bg-white/5 text-gray-400 border-white/10 hover:text-white hover:bg-white/10'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            Sala
          </button>
        </div>
      </div>

      {/* FILTER CONTROLLERS ROW */}
      <div id="filter-selectors-row" className="bg-white/5 p-5 rounded-2xl border border-white/10 flex flex-wrap gap-4 items-center">
        
        {selectedViewType === 'TURMA' && (
          <div className="flex flex-1 min-w-[200px] items-center gap-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">TURMA ACTIVA:</span>
            <select
              id="active-turma-select"
              value={selectedTurmaId}
              onChange={(e) => setSelectedTurmaId(e.target.value)}
              className="flex-1 text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              {db.turmas.map(t => (
                <option key={t.id} value={t.id} className="bg-[#0a0a0a]">
                  {t.anoCurricular}º Ano · Turma {t.designacao} · {t.turno} ({db.salas.find(s => s.id === t.salaId)?.nome})
                </option>
              ))}
            </select>
          </div>
        )}

        {selectedViewType === 'DOCENTE' && (
          <div className="flex flex-1 min-w-[200px] items-center gap-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">DOCENTE:</span>
            <select
              id="active-docente-select"
              value={selectedDocenteId}
              onChange={(e) => setSelectedDocenteId(e.target.value)}
              className="flex-1 text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="" className="bg-[#0a0a0a]">-- Escolha um Docente --</option>
              {db.docentes.map(d => (
                <option key={d.id} value={d.id} className="bg-[#0a0a0a]">{d.nomeCompleto}</option>
              ))}
            </select>
          </div>
        )}

        {selectedViewType === 'SALA' && (
          <div className="flex flex-1 min-w-[200px] items-center gap-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">SALA DE AULAS:</span>
            <select
              id="active-sala-select"
              value={selectedSalaId}
              onChange={(e) => setSelectedSalaId(e.target.value)}
              className="flex-1 text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="" className="bg-[#0a0a0a]">-- Escolha uma Sala --</option>
              {db.salas.map(s => (
                <option key={s.id} value={s.id} className="bg-[#0a0a0a]">{s.nome} ({s.edificio || 'Geral'})</option>
              ))}
            </select>
          </div>
        )}

        {selectedViewType === 'TURMA' && (
          <div className="flex gap-2">
            <button
              type="button"
              id="add-class-schedule-btn"
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-gradient-to-tr from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/10 flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Atribuir Bloco
            </button>

            <button
              type="button"
              id="export-pdf-timetable-btn"
              onClick={handleExportPDF}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-xs font-bold uppercase tracking-wider rounded-xl border border-white/10 flex items-center gap-1.5 transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir PDF
            </button>
          </div>
        )}

      </div>

      {/* VALIDATION ALERTS PANEL */}
      {selectedViewType === 'TURMA' && validationAlerts.length > 0 && (
        <div id="schedule-validation-board" className="bg-red-950/20 border border-red-900/40 p-4 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-red-400 uppercase tracking-wider">
            <AlertCircle className="w-4.5 h-4.5 text-red-500" />
            <span>Alertas de Conflito de Horários ({validationAlerts.length})</span>
          </div>
          <ul className="list-disc pl-5 text-[11px] text-red-400 space-y-1">
            {validationAlerts.map((alert, idx) => (
              <li key={idx} className="leading-relaxed">{alert}</li>
            ))}
          </ul>
        </div>
      )}

      {selectedViewType === 'TURMA' && validationAlerts.length === 0 && (
        <div id="schedule-clean-board" className="bg-green-950/20 border border-green-900/40 p-3.5 rounded-xl flex items-center gap-2 text-xs text-green-400">
          <CheckCircle className="w-4.5 h-4.5 text-emerald-500" />
          <span>Este horário cumpre todas as regras de alocação de docentes, conflitos de salas e carga horária semanal.</span>
        </div>
      )}

      {/* THE MAIN HORÁRIO GRID MATRIX */}
      <div id="timetable-matrix-card" className="bg-white/5 p-6 rounded-2xl border border-white/10 overflow-x-auto shadow-lg">
        <table className="w-full border-collapse text-left min-w-[700px]">
          <thead>
            <tr className="border-b border-white/10 text-[10px] uppercase font-bold text-gray-400 tracking-widest">
              <th className="py-3 px-4 w-[120px]">Tempos</th>
              <th className="py-3 px-4">Segunda-feira</th>
              <th className="py-3 px-4">Terça-feira</th>
              <th className="py-3 px-4">Quarta-feira</th>
              <th className="py-3 px-4">Quinta-feira</th>
              <th className="py-3 px-4">Sexta-feira</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {tempos.map(ord => {
              // Get current time window for label
              let timeLabel = '';
              if (selectedViewType === 'TURMA' && selectedTurmaId) {
                const t = db.turmas.find(tu => tu.id === selectedTurmaId)!;
                const prefix = t.turno === 'Manhã' ? 't-m' : (t.turno === 'Tarde' ? 't-t' : 't-n');
                const temp = db.tempos.find(x => x.id === `${prefix}${ord}`);
                if (temp) {
                  timeLabel = `${temp.horaInicio} - ${temp.horaFim}`;
                }
              }

              return (
                <tr key={ord} className="hover:bg-white/[0.01]">
                  <td className="py-4 px-4 font-mono">
                    <div className="text-xs font-extrabold text-white">{ord}º Tempo</div>
                    <div className="text-[10px] text-gray-500 mt-0.5">{timeLabel}</div>
                  </td>
                  {days.map(day => {
                    const data = getCellData(day, ord);
                    return (
                      <td key={day} className="py-3 px-2">
                        {data ? (
                          <div className="group relative p-3.5 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/15 hover:bg-white/5 transition-all text-xs space-y-1.5">
                            <div className="font-semibold text-white line-clamp-1">
                              {data.disc.nome}
                            </div>
                            
                            {/* Subtitle labels depending on filter mode */}
                            {selectedViewType === 'TURMA' && (
                              <div className="text-[10px] text-gray-400 font-medium">
                                {data.doc ? data.doc.nomeCompleto : 'Por atribuir'}
                              </div>
                            )}

                            {selectedViewType === 'DOCENTE' && (
                              <div className="text-[10px] text-amber-500 font-semibold uppercase">
                                Turma {(data as any).turma?.designacao}
                              </div>
                            )}

                            {selectedViewType === 'SALA' && (
                              <div className="text-[10px] text-gray-400 font-medium">
                                {(data as any).doc ? (data as any).doc.nomeCompleto : 'Por atribuir'} · Turma {(data as any).turma?.designacao}
                              </div>
                            )}

                            <div className="flex items-center justify-between text-[10px] text-gray-500">
                              <span>
                                {selectedViewType === 'SALA'
                                  ? (db.salas.find(s => s.id === selectedSalaId)?.nome || 'Sem sala')
                                  : (data.sala ? data.sala.nome : 'Sem sala')}
                              </span>
                              
                              <button
                                type="button"
                                onClick={() => handleRemoveBlock(data.blockId, data.tempoId)}
                                className="opacity-60 hover:opacity-100 p-1 hover:bg-red-950/50 text-red-400 hover:text-red-300 rounded transition-all ml-2 shrink-0"
                                title="Remover tempo do horário"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="py-6 text-center text-[10px] text-gray-600 border border-dashed border-white/5 rounded-xl">
                            Livre
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* HORÁRIO BUILDER MODAL */}
      {showAddModal && (
        <div id="add-block-modal" className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-[#0e0e0e] w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-white/10 animate-slideUp">
            
            <div className="border-b border-white/10 p-5 flex justify-between items-center bg-white/[0.02]">
              <div>
                <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">ALOCAÇÃO</span>
                <h3 className="text-sm font-semibold text-white tracking-tight">Atribuir Bloco Horário</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-white transition-colors text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddScheduleSubmit} className="p-5 space-y-4">
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="modal-day-select" className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    DIA DA SEMANA
                  </label>
                  <select
                    id="modal-day-select"
                    value={modalDay}
                    onChange={(e) => setModalDay(Number(e.target.value))}
                    className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    <option value={1} className="bg-[#0a0a0a]">Segunda-feira</option>
                    <option value={2} className="bg-[#0a0a0a]">Terça-feira</option>
                    <option value={3} className="bg-[#0a0a0a]">Quarta-feira</option>
                    <option value={4} className="bg-[#0a0a0a]">Quinta-feira</option>
                    <option value={5} className="bg-[#0a0a0a]">Sexta-feira</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="modal-sala-select" className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    SALA DE AULAS
                  </label>
                  <select
                    id="modal-sala-select"
                    value={modalSalaId}
                    onChange={(e) => setModalSalaId(e.target.value)}
                    className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    <option value="" className="bg-[#0a0a0a]">-- Escolher Sala --</option>
                    {db.salas.map(s => (
                      <option key={s.id} value={s.id} className="bg-[#0a0a0a]">{s.nome}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="modal-start-tempo" className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    TEMPO DE INÍCIO
                  </label>
                  <select
                    id="modal-start-tempo"
                    value={modalStartTempo}
                    onChange={(e) => setModalStartTempo(Number(e.target.value))}
                    className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    {[1, 2, 3, 4, 5, 6].map(o => (
                      <option key={o} value={o} className="bg-[#0a0a0a]">{o}º Tempo</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="modal-end-tempo" className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    TEMPO DE FIM
                  </label>
                  <select
                    id="modal-end-tempo"
                    value={modalEndTempo}
                    onChange={(e) => setModalEndTempo(Number(e.target.value))}
                    className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    {[1, 2, 3, 4, 5, 6].map(o => (
                      <option key={o} value={o} className="bg-[#0a0a0a]">{o}º Tempo</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="modal-disciplina-select" className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  DISCIPLINA
                </label>
                <select
                  id="modal-disciplina-select"
                  value={modalDisciplinaId}
                  onChange={(e) => setModalDisciplinaId(e.target.value)}
                  className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value="" className="bg-[#0a0a0a]">-- Escolher Disciplina --</option>
                  {db.disciplinas.map(d => (
                    <option key={d.id} value={d.id} className="bg-[#0a0a0a]">
                      {d.codigo} · {d.nome} (Ano {d.anoCurricular})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="modal-docente-select" className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  CORPO DOCENTE
                </label>
                <select
                  id="modal-docente-select"
                  value={modalDocenteId}
                  onChange={(e) => setModalDocenteId(e.target.value)}
                  className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value="" className="bg-[#0a0a0a]">-- Por Atribuir (Docente Nulo) --</option>
                  {db.docentes.map(d => (
                    <option key={d.id} value={d.id} className="bg-[#0a0a0a]">
                      {d.nomeCompleto}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-white/10 flex justify-end gap-2 bg-transparent">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  id="submit-modal-block-btn"
                  className="px-4 py-2 bg-gradient-to-tr from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/10 transition-all"
                >
                  Confirmar e Alocar
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* CUSTOM CONFIRMATION MODAL FOR BLOCK DELETION */}
      {blockToDelete && (
        <div id="delete-confirm-modal" className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-[#111111] border border-white/10 rounded-2xl max-w-sm w-full shadow-2xl overflow-hidden animate-slideUp">
            
            {/* Header */}
            <div className="p-5 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-500" />
                <div>
                  <h3 className="text-sm font-semibold text-white tracking-tight">Remover Bloco Horário</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBlockToDelete(null)}
                className="text-gray-400 hover:text-white transition-colors text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              <p className="text-xs text-gray-300 leading-relaxed">
                Tem a certeza que deseja remover este bloco horário do cronograma semanal? Esta ação não poderá ser desfeita.
              </p>

              <div className="pt-2 border-t border-white/5 flex justify-end gap-2.5 bg-transparent">
                <button
                  type="button"
                  onClick={() => setBlockToDelete(null)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg shadow-red-500/10 transition-all"
                >
                  Sim, Remover
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
