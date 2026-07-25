/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { repository } from '../data/repository';
import {
  Plus, Edit, Trash2, Search, Filter, ShieldAlert, CheckCircle, Save, X, BookOpen, UserCheck, Home, CalendarRange
} from 'lucide-react';

type EntityKey = 'departamentos' | 'cursos' | 'docentes' | 'disciplinas' | 'turmas' | 'salas' | 'feriados' | 'utilizadores';

export default function CrudView() {
  const [db, setDb] = useState(repository.getState());
  const [selectedEntity, setSelectedEntity] = useState<EntityKey>('docentes');
  const [searchQuery, setSearchQuery] = useState('');

  // Editing modals state
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);

  const refreshState = () => {
    setDb({ ...repository.getState() });
  };

  const handleDeleteItem = (key: EntityKey, id: string) => {
    if (confirm(`Tem a certeza que deseja eliminar permanentemente este registo na tabela ${key}?`)) {
      repository.delete(key, id);
      refreshState();
    }
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setShowModal(true);
  };

  const handleOpenEditModal = (item: any) => {
    setEditingItem({ ...item });
    setShowModal(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const data: any = editingItem ? { ...editingItem } : { activo: true };

    // Standard properties parsing
    formData.forEach((value, key) => {
      if (key === 'activo') {
        data[key] = value === 'true';
      } else if (key === 'departamentoIds') {
        // Docente departments multi-select parsing
        data[key] = Array.from(form.querySelectorAll('input[name="departamentoIds"]:checked')).map((el: any) => el.value);
      } else if (key === 'anoCurricular' || key === 'cargaSemanalTempos' || key === 'cargaMensalTempos' || key === 'capacidade') {
        data[key] = Number(value);
      } else {
        data[key] = value;
      }
    });

    repository.save(selectedEntity, data);
    setShowModal(false);
    refreshState();
  };

  // Filter items based on search query
  const filteredItems = useMemo(() => {
    const list = db[selectedEntity] as any[];
    if (!searchQuery) return list;
    const query = searchQuery.toLowerCase().trim();
    return list.filter(item => {
      const matchName = item.nomeCompleto || item.nome || item.descricao || '';
      const matchId = item.idBiometrico || item.codigo || item.numeroMecanografico || '';
      const matchEmail = item.email || '';
      return (
        matchName.toLowerCase().includes(query) ||
        matchId.toLowerCase().includes(query) ||
        matchEmail.toLowerCase().includes(query)
      );
    });
  }, [db, selectedEntity, searchQuery]);

  return (
    <div id="crud-system-view" className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 bg-[#0a0a0a] min-h-screen text-gray-300 transition-colors duration-200">
      
      {/* SIDE NAVIGATION PANEL */}
      <div id="crud-sidebar" className="bg-white/5 p-5 rounded-2xl border border-white/10 shadow-lg flex flex-col gap-3 h-fit">
        <h2 className="text-xs font-semibold text-white border-b border-white/10 pb-3">
          Tabelas de Domínio
        </h2>

        <nav className="flex flex-col gap-1.5">
          {[
            { key: 'docentes', label: 'Fichas de Docentes', icon: <UserCheck className="w-4 h-4" /> },
            { key: 'disciplinas', label: 'Disciplinas Lectivas', icon: <BookOpen className="w-4 h-4" /> },
            { key: 'turmas', label: 'Turmas e Calendários', icon: <CalendarRange className="w-4 h-4" /> },
            { key: 'salas', label: 'Salas de Aula', icon: <Home className="w-4 h-4" /> },
            { key: 'departamentos', label: 'Departamentos FCT', icon: <Plus className="w-4 h-4" /> },
            { key: 'cursos', label: 'Cursos Académicos', icon: <Plus className="w-4 h-4" /> },
            { key: 'feriados', label: 'Calendário de Feriados', icon: <Plus className="w-4 h-4" /> },
            { key: 'utilizadores', label: 'Utilizadores & Perfis', icon: <Plus className="w-4 h-4" /> }
          ].map(tab => (
            <button
              key={tab.key}
              id={`tab-btn-${tab.key}`}
              type="button"
              onClick={() => {
                setSelectedEntity(tab.key as EntityKey);
                setSearchQuery('');
              }}
              className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl text-left transition-all ${
                selectedEntity === tab.key
                  ? 'bg-gradient-to-tr from-amber-500/10 to-orange-600/10 border border-amber-500/30 text-amber-500 font-bold'
                  : 'hover:bg-white/[0.02] border border-transparent text-gray-400 hover:text-white'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* LIST PANEL */}
      <div id="crud-list-panel" className="lg:col-span-3 bg-white/5 p-6 rounded-2xl border border-white/10 shadow-lg flex flex-col gap-4">
        
        {/* ACTION HEADER */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-base font-bold text-white capitalize">
              {selectedEntity} ({filteredItems.length})
            </h1>
            <p className="text-xs text-gray-400">Adicione, edite ou remova registos da base de dados do SIGAD.</p>
          </div>

          <button
            type="button"
            id="add-new-crud-item-btn"
            onClick={handleOpenAddModal}
            className="px-4 py-2 bg-gradient-to-tr from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/10 transition-all flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Adicionar Registo
          </button>
        </div>

        {/* SEARCH FILTER */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            id="crud-search-bar"
            type="text"
            placeholder="Pesquisar registos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs bg-[#0a0a0a] border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent transition-all"
          />
        </div>

        {/* DATATABLE */}
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-gray-400 uppercase font-bold tracking-widest text-[10px]">
                {selectedEntity === 'docentes' && (
                  <>
                    <th className="py-2.5 px-3">N.º Mecanográfico</th>
                    <th className="py-2.5 px-3">Nome Completo</th>
                    <th className="py-2.5 px-3">Código Biométrico</th>
                    <th className="py-2.5 px-3">Categoria</th>
                    <th className="py-2.5 px-3">Estado</th>
                  </>
                )}
                {selectedEntity === 'disciplinas' && (
                  <>
                    <th className="py-2.5 px-3">Código</th>
                    <th className="py-2.5 px-3">Nome</th>
                    <th className="py-2.5 px-3">Ano Curricular</th>
                    <th className="py-2.5 px-3">Carga Semanal</th>
                  </>
                )}
                {selectedEntity === 'turmas' && (
                  <>
                    <th className="py-2.5 px-3">Designação</th>
                    <th className="py-2.5 px-3">Ano Curricular</th>
                    <th className="py-2.5 px-3">Turno</th>
                    <th className="py-2.5 px-3">Ano Lectivo</th>
                  </>
                )}
                {selectedEntity === 'salas' && (
                  <>
                    <th className="py-2.5 px-3">Sala</th>
                    <th className="py-2.5 px-3">Edifício</th>
                    <th className="py-2.5 px-3">Capacidade</th>
                  </>
                )}
                {selectedEntity === 'departamentos' && (
                  <>
                    <th className="py-2.5 px-3">Nome</th>
                    <th className="py-2.5 px-3">Sigla</th>
                  </>
                )}
                {selectedEntity === 'cursos' && (
                  <>
                    <th className="py-2.5 px-3">Curso</th>
                    <th className="py-2.5 px-3">Grau</th>
                  </>
                )}
                {selectedEntity === 'feriados' && (
                  <>
                    <th className="py-2.5 px-3">Data</th>
                    <th className="py-2.5 px-3">Feriado</th>
                  </>
                )}
                {selectedEntity === 'utilizadores' && (
                  <>
                    <th className="py-2.5 px-3">Nome</th>
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Perfil</th>
                  </>
                )}
                <th className="py-2.5 px-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-gray-500 font-light text-xs">
                    Nenhum registo encontrado na base de dados.
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => (
                  <tr key={item.id} className="hover:bg-white/[0.01] transition-colors">
                    {selectedEntity === 'docentes' && (
                      <>
                        <td className="py-3 px-3 font-mono font-bold text-white">{item.numeroMecanografico}</td>
                        <td className="py-3 px-3 font-semibold text-white">{item.nomeCompleto}</td>
                        <td className="py-3 px-3 font-mono text-gray-400">{item.idBiometrico}</td>
                        <td className="py-3 px-3">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            item.categoria === 'TI'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-white/5 text-gray-400 border border-white/10'
                          }`}>
                            {item.categoria === 'TI' ? 'Tempo Integral' : 'Tempo Parcial'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`w-2 h-2 rounded-full inline-block ${item.activo ? 'bg-emerald-500 shadow-lg shadow-emerald-500/50' : 'bg-gray-600'}`}></span>
                        </td>
                      </>
                    )}
                    {selectedEntity === 'disciplinas' && (
                      <>
                        <td className="py-3 px-3 font-mono font-bold text-white">{item.codigo}</td>
                        <td className="py-3 px-3 font-semibold text-white">{item.nome}</td>
                        <td className="py-3 px-3 text-gray-300">{item.anoCurricular}º Ano</td>
                        <td className="py-3 px-3 font-bold text-amber-500">{item.cargaSemanalTempos} Tempos</td>
                      </>
                    )}
                    {selectedEntity === 'turmas' && (
                      <>
                        <td className="py-3 px-3 font-bold text-white">Turma {item.designacao}</td>
                        <td className="py-3 px-3 text-gray-300">{item.anoCurricular}º Ano</td>
                        <td className="py-3 px-3 text-gray-300">{item.turno}</td>
                        <td className="py-3 px-3 font-medium text-gray-400">{item.anoLectivo}</td>
                      </>
                    )}
                    {selectedEntity === 'salas' && (
                      <>
                        <td className="py-3 px-3 font-bold text-white">{item.nome}</td>
                        <td className="py-3 px-3 text-gray-400">{item.edificio || 'Bloco Geral'}</td>
                        <td className="py-3 px-3 font-medium text-amber-500">{item.capacidade || 'N/A'} Lugares</td>
                      </>
                    )}
                    {selectedEntity === 'departamentos' && (
                      <>
                        <td className="py-3 px-3 font-bold text-white">{item.nome}</td>
                        <td className="py-3 px-3 font-mono text-amber-500 font-bold">{item.sigla}</td>
                      </>
                    )}
                    {selectedEntity === 'cursos' && (
                      <>
                        <td className="py-3 px-3 font-bold text-white">{item.nome}</td>
                        <td className="py-3 px-3 text-gray-300">{item.grau}</td>
                      </>
                    )}
                    {selectedEntity === 'feriados' && (
                      <>
                        <td className="py-3 px-3 font-mono font-bold text-gray-400">{item.data}</td>
                        <td className="py-3 px-3 font-semibold text-white">{item.descricao}</td>
                      </>
                    )}
                    {selectedEntity === 'utilizadores' && (
                      <>
                        <td className="py-3 px-3 font-bold text-white">{item.nome}</td>
                        <td className="py-3 px-3 font-mono text-gray-400">{item.email}</td>
                        <td className="py-3 px-3">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            item.papel === 'ADMIN'
                              ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                              : item.papel === 'CHEFE_DEPARTAMENTO'
                              ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          }`}>
                            {item.papel}
                          </span>
                        </td>
                      </>
                    )}
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(item)}
                          className="p-1.5 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(selectedEntity, item.id)}
                          className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-950/20 rounded-xl transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* DETAILED FORM ENTRY MODAL SHEET */}
      {showModal && (
        <div id="crud-entry-modal" className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-[#0e0e0e] w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-white/10 animate-slideUp">
            
            <div className="border-b border-white/10 p-5 flex justify-between items-center bg-white/[0.02]">
              <div>
                <span className="text-[10px] uppercase tracking-widest font-bold text-amber-500/80 block mb-0.5">MANUTENÇÃO DE DADOS</span>
                <h3 className="text-sm font-semibold text-white tracking-tight">
                  {editingItem ? 'Editar Registo Existente' : 'Inserir Novo Registo'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-white transition-colors text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-5 max-h-[80vh] overflow-y-auto space-y-4">
              
              {/* --- FORMS: DOCENTES --- */}
              {selectedEntity === 'docentes' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">N.º MECANOGRÁFICO</label>
                      <input
                        type="text"
                        name="numeroMecanografico"
                        required
                        defaultValue={editingItem?.numeroMecanografico || `DOC-${db.docentes.length + 1}`}
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">GRAU ACADÉMICO</label>
                      <select
                        name="grau"
                        defaultValue={editingItem?.grau || 'M.Sc.'}
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                      >
                        <option value="Lic." className="bg-[#0a0a0a]">Licenciado/a (Lic.)</option>
                        <option value="M.Sc." className="bg-[#0a0a0a]">Mestre (M.Sc.)</option>
                        <option value="PhD" className="bg-[#0a0a0a]">Doutor/a (PhD)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">NOME COMPLETO</label>
                    <input
                      type="text"
                      name="nomeCompleto"
                      required
                      defaultValue={editingItem?.nomeCompleto || ''}
                      placeholder="Introduza o nome completo institucional"
                      className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">CÓDIGO BIOMÉTRICO (6 DÍGITOS)</label>
                      <input
                        type="text"
                        name="idBiometrico"
                        required
                        maxLength={6}
                        defaultValue={editingItem?.idBiometrico || `${100000 + db.docentes.length + 1}`}
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">CATEGORIA CONTRATUAL</label>
                      <select
                        name="categoria"
                        defaultValue={editingItem?.categoria || 'TP'}
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                      >
                        <option value="TP" className="bg-[#0a0a0a]">Tempo Parcial (TP)</option>
                        <option value="TI" className="bg-[#0a0a0a]">Tempo Integral (TI)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">ENDEREÇO DE EMAIL</label>
                      <input
                        type="email"
                        name="email"
                        required
                        defaultValue={editingItem?.email || ''}
                        placeholder="nome@uor.ao"
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">TELEFONE</label>
                      <input
                        type="text"
                        name="telefone"
                        required
                        defaultValue={editingItem?.telefone || ''}
                        placeholder="+244 923..."
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  {/* Multi-select departments */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">DEPARTAMENTOS DE VÍNCULO</label>
                    <div className="p-3 border rounded-xl grid grid-cols-2 gap-2 bg-[#0a0a0a] border-white/10 text-xs">
                      {db.departamentos.map(dept => (
                        <label key={dept.id} className="flex items-center gap-1.5 cursor-pointer text-gray-300 hover:text-white">
                          <input
                            type="checkbox"
                            name="departamentoIds"
                            value={dept.id}
                            defaultChecked={editingItem?.departamentoIds?.includes(dept.id)}
                            className="rounded text-amber-500 bg-black border-white/10 focus:ring-amber-500"
                          />
                          <span>{dept.sigla}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* --- FORMS: DISCIPLINES --- */}
              {selectedEntity === 'disciplinas' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">CÓDIGO DA DISCIPLINA</label>
                      <input
                        type="text"
                        name="codigo"
                        required
                        defaultValue={editingItem?.codigo || 'LEIC-'}
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">ANO CURRICULAR</label>
                      <select
                        name="anoCurricular"
                        defaultValue={editingItem?.anoCurricular || 1}
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                      >
                        <option value={1} className="bg-[#0a0a0a]">1.º Ano Curricular</option>
                        <option value={2} className="bg-[#0a0a0a]">2.º Ano Curricular</option>
                        <option value={3} className="bg-[#0a0a0a]">3.º Ano Curricular</option>
                        <option value={4} className="bg-[#0a0a0a]">4.º Ano Curricular</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">NOME DA DISCIPLINA</label>
                    <input
                      type="text"
                      name="nome"
                      required
                      defaultValue={editingItem?.nome || ''}
                      className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">CARGA SEMANAL (TEMPOS)</label>
                      <input
                        type="number"
                        name="cargaSemanalTempos"
                        required
                        min={1}
                        max={10}
                        defaultValue={editingItem?.cargaSemanalTempos || 4}
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">CARGA MENSAL (TEMPOS)</label>
                      <input
                        type="number"
                        name="cargaMensalTempos"
                        required
                        min={1}
                        max={40}
                        defaultValue={editingItem?.cargaMensalTempos || 16}
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">CURSO VINCULADO</label>
                      <select
                        name="cursoId"
                        defaultValue={editingItem?.cursoId || 'curso-leic'}
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                      >
                        {db.cursos.map(c => (
                          <option key={c.id} value={c.id} className="bg-[#0a0a0a]">{c.nome}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">DEPARTAMENTO TUTOR</label>
                      <select
                        name="departamentoId"
                        defaultValue={editingItem?.departamentoId || 'dept-inf'}
                        className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                      >
                        {db.departamentos.map(d => (
                          <option key={d.id} value={d.id} className="bg-[#0a0a0a]">{d.sigla}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* --- FORMS: FALLBACK / GENERIC PROPS (for simpler tables like Salas/Feriados) --- */}
              {selectedEntity !== 'docentes' && selectedEntity !== 'disciplinas' && (
                <div className="space-y-4">
                  {selectedEntity === 'salas' && (
                    <>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">NOME DA SALA</label>
                        <input
                          type="text"
                          name="nome"
                          required
                          defaultValue={editingItem?.nome || ''}
                          className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">EDIFÍCIO</label>
                          <input
                            type="text"
                            name="edificio"
                            defaultValue={editingItem?.edificio || ''}
                            className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">CAPACIDADE (ALUNOS)</label>
                          <input
                            type="number"
                            name="capacidade"
                            defaultValue={editingItem?.capacidade || 40}
                            className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {selectedEntity === 'feriados' && (
                    <>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">DATA (FORMATO MM-DD)</label>
                        <input
                          type="text"
                          name="data"
                          required
                          placeholder="ex. 01-01 ou 11-11"
                          defaultValue={editingItem?.data || ''}
                          className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">DESCRIÇÃO DO FERIADO</label>
                        <input
                          type="text"
                          name="descricao"
                          required
                          defaultValue={editingItem?.descricao || ''}
                          className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                    </>
                  )}

                  {selectedEntity === 'departamentos' && (
                    <>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">NOME DO DEPARTAMENTO</label>
                        <input
                          type="text"
                          name="nome"
                          required
                          defaultValue={editingItem?.nome || ''}
                          className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">SIGLA</label>
                        <input
                          type="text"
                          name="sigla"
                          required
                          defaultValue={editingItem?.sigla || ''}
                          className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono"
                        />
                      </div>
                    </>
                  )}

                  {selectedEntity === 'utilizadores' && (
                    <>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">NOME DE UTILIZADOR</label>
                        <input
                          type="text"
                          name="nome"
                          required
                          defaultValue={editingItem?.nome || ''}
                          className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">ENDEREÇO DE EMAIL</label>
                        <input
                          type="email"
                          name="email"
                          required
                          defaultValue={editingItem?.email || ''}
                          placeholder="exemplo@uor.ao"
                          className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">PERFIL/PAPEL</label>
                          <select
                            name="papel"
                            defaultValue={editingItem?.papel || 'DOCENTE'}
                            className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                          >
                            <option value="ADMIN" className="bg-[#0a0a0a]">Administrador (ADMIN)</option>
                            <option value="CHEFE_DEPARTAMENTO" className="bg-[#0a0a0a]">Chefe de Departamento (CHEFE)</option>
                            <option value="DOCENTE" className="bg-[#0a0a0a]">Docente Geral</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">PALAVRA-PASSE</label>
                          <input
                            type="password"
                            name="hashSenha"
                            required={!editingItem}
                            defaultValue={editingItem?.hashSenha || 'Docente@2026'}
                            className="w-full text-xs py-2 px-3 bg-[#0a0a0a] border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="pt-4 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-xs font-bold rounded-xl transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  id="submit-crud-entry-btn"
                  className="px-4 py-2 bg-gradient-to-tr from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-amber-500/10 transition-all flex items-center gap-1"
                >
                  <Save className="w-4 h-4" />
                  Gravar Registo
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
