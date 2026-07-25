/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { repository } from '../data/repository';
import { Docente, Justificacao } from '../types/dominio';
import {
  FileText, CheckCircle, XCircle, Clock, AlertCircle, Plus, Upload, Trash2, ShieldAlert
} from 'lucide-react';

export default function JustificationsView() {
  const [db, setDb] = useState(repository.getState());
  const [currentUser, setCurrentUser] = useState(() => repository.getCurrentUser());

  // Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [formDocenteId, setFormDocenteId] = useState(() => {
    if (currentUser && currentUser.papel === 'DOCENTE') {
      const matched = repository.getDocenteForUser(currentUser.id);
      return matched ? matched.id : '';
    }
    return '';
  });
  const [formFaltaRegistoId, setFormFaltaRegistoId] = useState('');
  const [formMotivo, setFormMotivo] = useState('Doença');
  const [formObs, setFormObs] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Trigger state refresh
  const refreshState = () => {
    setDb({ ...repository.getState() });
  };

  // Find absences of selected teacher that do not have a justification yet
  const eligibleAbsences = useMemo(() => {
    if (!formDocenteId) return [];
    
    // Get all registos corresponding to this teacher with FALTA or FALTA_POR_ACUMULACAO
    const absences = db.registosAssiduidade.filter(r => {
      if (r.docenteId !== formDocenteId) return false;
      if (r.estado !== 'FALTA' && r.estado !== 'FALTA_POR_ACUMULACAO') return false;
      
      // Check if already has a justification
      const exists = db.justificacoes.some(j => j.registoAssiduidadeId === r.id);
      return !exists;
    });

    return absences.map(r => {
      const sessao = db.sessoesAulas.find(s => s.id === r.sessaoId);
      let desc = sessao ? `Aula no dia ${sessao.data} às ${sessao.horaInicioPrevista}` : `Falta por Acumulação (${r.id.slice(0, 6)})`;
      if (sessao) {
        const bloco = db.blocosHorarios.find(b => b.id === sessao.blocoHorarioId);
        const atrib = bloco ? db.atribuicoes.find(a => a.id === bloco.atribuicaoId) : null;
        const disc = atrib ? db.disciplinas.find(d => d.id === atrib.disciplinaId) : null;
        if (disc) {
          desc += ` · ${disc.nome}`;
        }
      }
      return { id: r.id, descricao: desc };
    });
  }, [db, formDocenteId]);

  // Handle file drop / drag
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setUploadedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadedFile(e.target.files[0]);
    }
  };

  // Submit Justification
  const handleSubmitJustification = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formDocenteId || !formFaltaRegistoId) {
      alert('Por favor, seleccione o docente e o registo de falta correspondente.');
      return;
    }

    // Save
    repository.save('justificacoes', {
      docenteId: formDocenteId,
      registoAssiduidadeId: formFaltaRegistoId,
      dataSubmissao: new Date().toISOString().split('T')[0],
      motivo: formMotivo,
      descricaoDetetalhada: formObs,
      anexoUrl: uploadedFile ? `/anexos/${uploadedFile.name}` : null,
      estado: 'PENDENTE',
      auditTrail: [
        {
          dataHora: new Date().toISOString(),
          utilizador: currentUser?.nome || 'Utilizador',
          acao: 'SUBMETIDA',
          comentario: 'Submissão inicial do pedido de justificação pelo docente.'
        }
      ]
    });

    // Reset states
    setShowAddForm(false);
    setFormFaltaRegistoId('');
    setFormObs('');
    setUploadedFile(null);
    refreshState();
  };

  // Approve / Decline justification (Chefe do Departamento or Admin)
  const handleUpdateStatus = (justId: string, status: 'APROVADO' | 'REJEITADO', comment: string) => {
    const just = db.justificacoes.find(j => j.id === justId);
    if (!just) return;

    const updatedTrail = [
      ...just.auditTrail,
      {
        dataHora: new Date().toISOString(),
        utilizador: currentUser?.nome || 'Gestor',
        acao: status === 'APROVADO' ? 'APROVADA' : 'REJEITADA',
        comentario: comment || (status === 'APROVADO' ? 'Justificação considerada válida e deferida.' : 'Justificação indeferida.')
      }
    ];

    // Update Justification status
    const savedJust = repository.save('justificacoes', {
      ...just,
      estado: status,
      auditTrail: updatedTrail
    });

    // If APPROVED, we must flag the original registoAssiduidade to FALTA_JUSTIFICADA
    if (status === 'APROVADO') {
      const reg = db.registosAssiduidade.find(r => r.id === just.registoAssiduidadeId);
      if (reg) {
        repository.save('registosAssiduidade', {
          ...reg,
          estado: 'FALTA_JUSTIFICADA',
          observacao: `Falta Justificada por: ${just.motivo} (Aprovado por ${currentUser?.nome})`
        });
      }
    }

    refreshState();
  };

  const getStatusLabel = (st: string) => {
    switch (st) {
      case 'PENDENTE':
        return <span className="text-[10px] px-2.5 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full font-bold uppercase tracking-wider">Pendente</span>;
      case 'APROVADO':
        return <span className="text-[10px] px-2.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full font-bold uppercase tracking-wider">Aprovado</span>;
      case 'REJEITADO':
        return <span className="text-[10px] px-2.5 py-0.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full font-bold uppercase tracking-wider">Rejeitado</span>;
      default:
        return null;
    }
  };

  // Filter list depending on roles
  const justificationsList = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.papel === 'DOCENTE') {
      const matched = repository.getDocenteForUser(currentUser.id);
      if (!matched) return [];
      return db.justificacoes.filter(j => j.docenteId === matched.id);
    }
    return db.justificacoes;
  }, [db, currentUser]);

  return (
    <div id="justifications-module-view" className="p-4 md:p-6 space-y-6 bg-[#0a0a0a] min-h-screen text-gray-300 transition-colors duration-200">
      
      {/* HEADER CONTROL BAR */}
      <div id="justifications-header" className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/5 p-5 rounded-2xl border border-white/10 shadow-lg">
        <div>
          <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">ADMINISTRAÇÃO</span>
          <h1 className="text-lg font-light text-white tracking-tight flex items-center gap-2">
            Justificações de <span className="font-semibold">Ausências e Faltas</span>
          </h1>
          <p className="text-xs text-gray-400 font-light mt-0.5">Processo formal de justificação com upload de documentos comprovativos e fluxo de aprovação.</p>
        </div>

        <button
          type="button"
          id="new-justification-trigger"
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-gradient-to-tr from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/10 transition-all flex items-center gap-1.5 self-stretch sm:self-auto justify-center"
        >
          <Plus className="w-4 h-4" />
          Submeter Justificação
        </button>
      </div>

      {/* THREE PANELS LAYOUT */}
      <div id="justifications-grid-layout" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* SUBMISSION FORM SHEET */}
        {showAddForm && (
          <div id="justification-form-card" className="bg-white/5 p-6 rounded-2xl border border-white/10 shadow-lg space-y-4 lg:col-span-1 animate-slideUp h-fit">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">SUBMISSÃO</span>
                <h3 className="text-sm font-semibold text-white tracking-tight">Novo Pedido</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="text-gray-400 hover:text-white text-xs font-bold"
              >
                Cancelar
              </button>
            </div>

            <form onSubmit={handleSubmitJustification} className="space-y-4">
              
              {currentUser?.papel !== 'DOCENTE' && (
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">SELECCIONE O DOCENTE</label>
                  <select
                    id="form-docente-select"
                    value={formDocenteId}
                    onChange={(e) => {
                      setFormDocenteId(e.target.value);
                      setFormFaltaRegistoId('');
                    }}
                    required
                    className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    <option value="" className="bg-[#0a0a0a]">-- Escolher Docente --</option>
                    {db.docentes.map(d => (
                      <option key={d.id} value={d.id} className="bg-[#0a0a0a]">{d.grau} {d.nomeCompleto}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">REGISTO DE FALTA COMPATÍVEL</label>
                <select
                  id="form-absence-select"
                  value={formFaltaRegistoId}
                  onChange={(e) => setFormFaltaRegistoId(e.target.value)}
                  required
                  className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value="" className="bg-[#0a0a0a]">-- Escolher Falta Activa --</option>
                  {eligibleAbsences.map(abs => (
                    <option key={abs.id} value={abs.id} className="bg-[#0a0a0a]">{abs.descricao}</option>
                  ))}
                </select>
                {formDocenteId && eligibleAbsences.length === 0 && (
                  <p className="text-[10px] text-green-400 mt-1">Este docente não possui faltas em aberto para justificação.</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">MOTIVO REGULAMENTAR</label>
                <select
                  id="form-reason-select"
                  value={formMotivo}
                  onChange={(e) => setFormMotivo(e.target.value)}
                  className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value="Doença" className="bg-[#0a0a0a]">Doença Comprovada</option>
                  <option value="Nojo" className="bg-[#0a0a0a]">Nojo (Falecimento de familiar)</option>
                  <option value="Serviço" className="bg-[#0a0a0a]">Serviço Oficial (UÓR)</option>
                  <option value="Gala" className="bg-[#0a0a0a]">Gala / Académico Externo</option>
                  <option value="Força Maior" className="bg-[#0a0a0a]">Caso de Força Maior</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">DESCRIÇÃO DETALHADA</label>
                <textarea
                  id="form-desc-textarea"
                  value={formObs}
                  onChange={(e) => setFormObs(e.target.value)}
                  placeholder="Justifique as razões da falta..."
                  required
                  rows={3}
                  className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                ></textarea>
              </div>

              {/* DRAG AND DROP ZONE */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">ANEXO COMPROVATIVO (PDF / JPG)</label>
                <div
                  id="dropzone-area"
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`border border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                    isDragging
                      ? 'border-amber-500 bg-amber-500/10'
                      : uploadedFile
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-white/10 hover:border-white/20 hover:bg-white/[0.01]'
                  }`}
                >
                  <input
                    type="file"
                    id="file-upload-input"
                    className="hidden"
                    onChange={handleFileChange}
                    accept=".pdf,.jpg,.jpeg,.png"
                  />
                  <label htmlFor="file-upload-input" className="cursor-pointer space-y-1.5 block">
                    <Upload className="w-5 h-5 mx-auto text-gray-500" />
                    <div className="text-xs font-bold text-gray-300">
                      {uploadedFile ? uploadedFile.name : 'Clique para carregar ou arraste comprovativo'}
                    </div>
                    <div className="text-[10px] text-gray-500">Suporta PDFs ou imagens até 5MB</div>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                id="submit-justification-btn"
                className="w-full py-2 bg-gradient-to-tr from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/10 transition-all"
              >
                Submeter Pedido Oficial
              </button>

            </form>
          </div>
        )}

        {/* LIST OF JUSTIFICATIONS */}
        <div className={`bg-white/5 p-6 rounded-2xl border border-white/10 shadow-lg ${showAddForm ? 'lg:col-span-2' : 'lg:col-span-3'} flex flex-col gap-4`}>
          <div className="border-b border-white/10 pb-3">
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">REGISTOS</span>
            <h3 className="text-sm font-semibold text-white tracking-tight">Histórico de Pedidos de Justificação</h3>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px]">
            {justificationsList.length === 0 ? (
              <div className="py-12 text-center text-gray-500 text-xs font-light">
                Não existem pedidos de justificação registados no sistema.
              </div>
            ) : (
              justificationsList.map(j => {
                const doc = db.docentes.find(d => d.id === j.docenteId);
                const reg = db.registosAssiduidade.find(r => r.id === j.registoAssiduidadeId);
                const sessao = reg ? db.sessoesAulas.find(s => s.id === reg.sessaoId) : null;

                return (
                  <div key={j.id} className="p-4 bg-white/[0.02] rounded-xl border border-white/5 space-y-3.5 hover:border-white/10 transition-all">
                    
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="text-[10px] text-gray-500 font-mono">ID: {j.id.slice(0, 8)} · Submetido em {j.dataSubmissao}</span>
                        <h4 className="text-xs font-semibold text-white mt-0.5">
                          {doc ? `${doc.grau} ${doc.nomeCompleto}` : 'Docente'}
                        </h4>
                        <div className="text-[10px] text-gray-400 mt-1 font-medium leading-normal">
                          Falta: {sessao ? `Aula no dia ${sessao.data}` : 'Falta Acumulada'} · Motivo: <span className="text-amber-500 font-bold">{j.motivo}</span>
                        </div>
                      </div>
                      {getStatusLabel(j.estado)}
                    </div>

                    <div className="text-xs text-gray-300 bg-[#0a0a0a] p-3.5 rounded-xl border border-white/5 leading-relaxed italic">
                      "{j.descricaoDetetalhada}"
                    </div>

                    {j.anexoUrl && (
                      <div className="flex items-center gap-2 text-[10px] text-amber-500 font-bold hover:text-amber-400 transition-colors cursor-pointer">
                        <FileText className="w-3.5 h-3.5" />
                        <span>Comprovativo Anexo: {j.anexoUrl.split('/').pop()}</span>
                      </div>
                    )}

                    {/* INTERACTIVE ACTIONS FOR APPROVERS */}
                    {j.estado === 'PENDENTE' && currentUser?.papel !== 'DOCENTE' && (
                      <div className="pt-3 border-t border-dashed border-white/5 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const comm = prompt('Comentário de deferimento (Opcional):');
                            handleUpdateStatus(j.id, 'APROVADO', comm || '');
                          }}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider rounded-xl shadow-sm flex items-center gap-1 transition-all"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Aprovar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const comm = prompt('Por favor, indique a razão do indeferimento:');
                            if (comm) {
                              handleUpdateStatus(j.id, 'REJEITADO', comm);
                            }
                          }}
                          className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold uppercase tracking-wider rounded-xl shadow-sm flex items-center gap-1 transition-all"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Rejeitar
                        </button>
                      </div>
                    )}

                    {/* AUDIT TRAIL COLLAPSIBLE */}
                    <div className="pt-2">
                      <span className="text-[9px] uppercase font-bold text-gray-500 tracking-wider block mb-1.5">Rasto de Auditoria (Histórico)</span>
                      <div className="space-y-1.5 pl-2.5 border-l border-amber-500/30">
                        {j.auditTrail.map((trail, index) => (
                          <div key={index} className="text-[10px] text-gray-400">
                            <span className="font-bold text-gray-300">[{trail.acao}]</span> {new Date(trail.dataHora).toLocaleString('pt-PT')} por <span className="font-semibold text-white">{trail.utilizador}</span>: <span className="italic">"{trail.comentario}"</span>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
