/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Departamento,
  Curso,
  Docente,
  Disciplina,
  Turma,
  Sala,
  Tempo,
  Atribuicao,
  BlocoHorario,
  SessaoAula,
  RegistoAssiduidade,
  Justificacao,
  Configuracao,
  Feriado,
  Utilizador,
  LogAuditoria
} from '../types/dominio';

// --- DATABASE STATE STRUCTURE ---
interface DBState {
  departamentos: Departamento[];
  cursos: Curso[];
  docentes: Docente[];
  disciplinas: Disciplina[];
  turmas: Turma[];
  salas: Sala[];
  tempos: Tempo[];
  atribuicoes: Atribuicao[];
  blocosHorarios: BlocoHorario[];
  sessoesAulas: SessaoAula[];
  registosAssiduidade: RegistoAssiduidade[];
  justificacoes: Justificacao[];
  configuracao: Configuracao;
  feriados: Feriado[];
  utilizadores: Utilizador[];
  logsAuditoria: LogAuditoria[];
}

const STORAGE_KEY = 'sigad_db_state_v3';

// Helper to generate UUIDs locally
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Default system configurations
const defaultConfig: Configuracao = {
  id: 'cfg-default',
  toleranciaMinutos: 15,
  atrasosParaFalta: 3,
  duracaoTempoMinutos: 45,
  percentagemMinimaPresencaTempo: 50,
  anoLectivoActivo: '2025-2026',
  semestreActivo: 'II',
  instituicao: 'Universidade Óscar Ribas (UÓR)',
  faculdade: 'Reitoria / Geral',
  activo: true,
  criadoEm: new Date().toISOString(),
  actualizadoEm: new Date().toISOString()
};

// Default Holidays (pt-PT)
const defaultHolidays: Feriado[] = [
  { id: 'f-1', data: '01-01', descricao: 'Ano Novo', recorrenteAnual: true, activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 'f-2', data: '02-04', descricao: 'Início da Luta Armada de Libertação Nacional', recorrenteAnual: true, activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 'f-3', data: '03-08', descricao: 'Dia Internacional da Mulher', recorrenteAnual: true, activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 'f-4', data: '03-23', descricao: 'Dia da Libertação da África Austral', recorrenteAnual: true, activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 'f-5', data: '04-04', descricao: 'Dia da Paz e da Reconciliação Nacional', recorrenteAnual: true, activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 'f-6', data: '05-01', descricao: 'Dia Mundial do Trabalho', recorrenteAnual: true, activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 'f-7', data: '09-17', descricao: 'Dia do Herói Nacional e do Fundador da Nação', recorrenteAnual: true, activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 'f-8', data: '11-02', descricao: 'Dia dos Finados', recorrenteAnual: true, activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 'f-9', data: '11-11', descricao: 'Dia da Independência Nacional', recorrenteAnual: true, activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 'f-10', data: '12-25', descricao: 'Dia de Natal e da Família', recorrenteAnual: true, activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() }
];

// Default Grelha de Tempos (Section 2.1)
const defaultTempos: Tempo[] = [
  // Manhã
  { id: 't-m1', turno: 'Manhã', ordem: 1, horaInicio: '08:00', horaFim: '08:45', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-m2', turno: 'Manhã', ordem: 2, horaInicio: '08:50', horaFim: '09:35', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-m3', turno: 'Manhã', ordem: 3, horaInicio: '09:40', horaFim: '10:25', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-m4', turno: 'Manhã', ordem: 4, horaInicio: '10:30', horaFim: '11:15', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-m5', turno: 'Manhã', ordem: 5, horaInicio: '11:20', horaFim: '12:05', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-m6', turno: 'Manhã', ordem: 6, horaInicio: '12:10', horaFim: '12:55', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  // Tarde
  { id: 't-t1', turno: 'Tarde', ordem: 1, horaInicio: '13:00', horaFim: '13:45', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-t2', turno: 'Tarde', ordem: 2, horaInicio: '13:50', horaFim: '14:35', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-t3', turno: 'Tarde', ordem: 3, horaInicio: '14:40', horaFim: '15:25', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-t4', turno: 'Tarde', ordem: 4, horaInicio: '15:30', horaFim: '16:15', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-t5', turno: 'Tarde', ordem: 5, horaInicio: '16:20', horaFim: '17:05', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-t6', turno: 'Tarde', ordem: 6, horaInicio: '17:10', horaFim: '17:55', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  // Noite
  { id: 't-n1', turno: 'Noite', ordem: 1, horaInicio: '18:00', horaFim: '18:40', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-n2', turno: 'Noite', ordem: 2, horaInicio: '18:40', horaFim: '19:20', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-n3', turno: 'Noite', ordem: 3, horaInicio: '19:20', horaFim: '20:00', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-n4', turno: 'Noite', ordem: 4, horaInicio: '20:00', horaFim: '20:40', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-n5', turno: 'Noite', ordem: 5, horaInicio: '20:40', horaFim: '21:20', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() },
  { id: 't-n6', turno: 'Noite', ordem: 6, horaInicio: '21:20', horaFim: '22:00', activo: true, criadoEm: new Date().toISOString(), actualizadoEm: new Date().toISOString() }
];

// Helper to construct seed state
export function makeInitialSeedState(): DBState {
  const t = new Date().toISOString();

  // 1. Departamentos
  const departamentos: Departamento[] = [
    { id: 'dept-inf', nome: 'Departamento de Ciências e Tecnologia', sigla: 'DCT', chefeDocenteId: 'doc-madalena', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'dept-tel', nome: 'Departamento de Ciências Sociais', sigla: 'DCS', chefeDocenteId: 'doc-simao', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'dept-bas', nome: 'Departamento de Ciências Jurídicas', sigla: 'DCJ', chefeDocenteId: 'doc-nimi', activo: true, criadoEm: t, actualizadoEm: t }
  ];

  // 2. Cursos
  const cursos: Curso[] = [
    { id: 'curso-leic', nome: 'Licenciatura em Engenharia Informática e Comunicação', faculdade: 'Faculdade de Ciências e Tecnologia', grau: 'Licenciatura', departamentoId: 'dept-inf', activo: true, criadoEm: t, actualizadoEm: t }
  ];

  // 3. Salas
  const salas: Sala[] = [
    { id: 'sala-a', nome: 'Sala A', capacidade: 45, edificio: 'Bloco Central', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'sala-12', nome: 'Sala 12', capacidade: 40, edificio: 'Bloco Central', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'sala-14', nome: 'Sala 14', capacidade: 40, edificio: 'Bloco Central', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'sala-20', nome: 'Sala 20', capacidade: 50, edificio: 'Bloco Novo', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'sala-24', nome: 'Sala 24', capacidade: 45, edificio: 'Bloco Novo', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'sala-18_19', nome: 'Sala 18/19', capacidade: 60, edificio: 'Bloco Central', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'sala-307', nome: 'Sala 307', capacidade: 35, edificio: 'Bloco Novo', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'sala-408', nome: 'Sala 408', capacidade: 35, edificio: 'Bloco Novo', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'sala-anf3', nome: 'Anfiteatro 3', capacidade: 100, edificio: 'Anfiteatros', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'sala-b', nome: 'Sala B', capacidade: 45, edificio: 'Bloco Central', activo: true, criadoEm: t, actualizadoEm: t }
  ];

  // 4. Docentes (Section 7 Names)
  const docentesRaw = [
    { id: 'doc-marcio_antonio', num: 'DOC-001', nome: 'M.Sc. Márcio António', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100001', depts: ['dept-bas'], email: 'docente@uor.ao', tel: '+244 923 111 222' },
    { id: 'doc-nimi', num: 'DOC-002', nome: 'PhD. Nimi da Costa', grau: 'PhD' as const, cat: 'TI' as const, bio: '100002', depts: ['dept-bas'], email: 'nimi.costa@uor.ao', tel: '+244 923 111 223' },
    { id: 'doc-paulo', num: 'DOC-003', nome: 'M.Sc. Paulo Silva', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100003', depts: ['dept-bas', 'dept-tel'], email: 'paulo.silva@uor.ao', tel: '+244 923 111 224' },
    { id: 'doc-ermelinda', num: 'DOC-004', nome: 'M.Sc. Ermelinda Manuel', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100004', depts: ['dept-inf'], email: 'ermelinda.manuel@uor.ao', tel: '+244 923 111 225' },
    { id: 'doc-ezequiel', num: 'DOC-005', nome: 'M.Sc. Ezequiel Jessé', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100005', depts: ['dept-bas'], email: 'ezequiel.jesse@uor.ao', tel: '+244 923 111 226' },
    { id: 'doc-marcio_faria', num: 'DOC-006', nome: 'Lic. Márcio Faria', grau: 'Lic.' as const, cat: 'TP' as const, bio: '100006', depts: ['dept-tel'], email: 'marcio.faria@uor.ao', tel: '+244 923 111 227' },
    { id: 'doc-carlos', num: 'DOC-007', nome: 'Lic. Carlos Sebastião', grau: 'Lic.' as const, cat: 'TP' as const, bio: '100007', depts: ['dept-tel'], email: 'carlos.sebastiao@uor.ao', tel: '+244 923 111 228' },
    { id: 'doc-mambembi', num: 'DOC-008', nome: 'M.Sc. Mambembi Dembi', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100008', depts: ['dept-tel'], email: 'mambembi.dembi@uor.ao', tel: '+244 923 111 229' },
    { id: 'doc-natalicio', num: 'DOC-009', nome: 'Lic. Natalício dos Santos', grau: 'Lic.' as const, cat: 'TP' as const, bio: '100009', depts: ['dept-bas'], email: 'natalicio.santos@uor.ao', tel: '+244 923 111 230' },
    { id: 'doc-divava', num: 'DOC-010', nome: 'M.Sc. Divava Salakiaku', grau: 'M.Sc.' as const, cat: 'TI' as const, bio: '100010', depts: ['dept-inf'], email: 'divava.salakiaku@uor.ao', tel: '+244 923 111 231' },
    { id: 'doc-diosnorides', num: 'DOC-011', nome: 'PhD. Diosnórides Carbonell Torreblanca', grau: 'PhD' as const, cat: 'TI' as const, bio: '100011', depts: ['dept-inf', 'dept-bas'], email: 'admin@uor.ao', tel: '+244 923 111 232' },
    { id: 'doc-damiao', num: 'DOC-012', nome: 'PhD. Damião Malebo', grau: 'PhD' as const, cat: 'TP' as const, bio: '100012', depts: ['dept-bas', 'dept-tel'], email: 'damiao.malebo@uor.ao', tel: '+244 923 111 233' },
    { id: 'doc-ludmila', num: 'DOC-013', nome: 'Lic. Ludmila João', grau: 'Lic.' as const, cat: 'TP' as const, bio: '100013', depts: ['dept-tel'], email: 'ludmila.joao@uor.ao', tel: '+244 923 111 234' },
    { id: 'doc-eduardo', num: 'DOC-014', nome: 'Lic. Eduardo Muima', grau: 'Lic.' as const, cat: 'TP' as const, bio: '100014', depts: ['dept-inf'], email: 'eduardo.muima@uor.ao', tel: '+244 923 111 235' },
    { id: 'doc-simao', num: 'DOC-015', nome: 'Lic. Simão Vuvu', grau: 'Lic.' as const, cat: 'TP' as const, bio: '100015', depts: ['dept-tel'], email: 'simao.vuvu@uor.ao', tel: '+244 923 111 236' },
    { id: 'doc-biachel', num: 'DOC-016', nome: 'M.Sc. Biachel António', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100016', depts: ['dept-inf'], email: 'biachel.antonio@uor.ao', tel: '+244 923 111 237' },
    { id: 'doc-joao', num: 'DOC-017', nome: 'M.Sc. João Graça', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100017', depts: ['dept-tel'], email: 'joao.graca@uor.ao', tel: '+244 923 111 238' },
    { id: 'doc-marcelina', num: 'DOC-018', nome: 'M.Sc. Marcelina Simão', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100018', depts: ['dept-inf'], email: 'marcelina.simao@uor.ao', tel: '+244 923 111 239' },
    { id: 'doc-faustino', num: 'DOC-019', nome: 'M.Sc. Faustino Rodríguez', grau: 'M.Sc.' as const, cat: 'TI' as const, bio: '100019', depts: ['dept-tel', 'dept-inf'], email: 'faustino.rodriguez@uor.ao', tel: '+244 923 111 240' },
    { id: 'doc-antonio_menga', num: 'DOC-020', nome: 'M.Sc. António Menga', grau: 'M.Sc.' as const, cat: 'TI' as const, bio: '100020', depts: ['dept-inf'], email: 'antonio.menga@uor.ao', tel: '+244 923 111 241' },
    { id: 'doc-melquisedeck', num: 'DOC-021', nome: 'M.Sc. Melquisedeck Filipe', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100021', depts: ['dept-inf'], email: 'melquisedeck.filipe@uor.ao', tel: '+244 923 111 242' },
    { id: 'doc-josefa', num: 'DOC-022', nome: 'M.Sc. Josefa Garcia', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100022', depts: ['dept-inf'], email: 'josefa.garcia@uor.ao', tel: '+244 923 111 243' },
    { id: 'doc-domingas', num: 'DOC-023', nome: 'Lic. Domingas Júlio', grau: 'Lic.' as const, cat: 'TP' as const, bio: '100023', depts: ['dept-bas'], email: 'domingas.julio@uor.ao', tel: '+244 923 111 244' },
    { id: 'doc-madalena', num: 'DOC-024', nome: 'M.Sc. Madalena Janota Justo', grau: 'M.Sc.' as const, cat: 'TI' as const, bio: '100024', depts: ['dept-inf'], email: 'chefe@uor.ao', tel: '+244 923 111 245' },
    { id: 'doc-maludidi', num: 'DOC-025', nome: 'M.Sc. Maludidi Samuel', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100025', depts: ['dept-tel'], email: 'maludidi.samuel@uor.ao', tel: '+244 923 111 246' },
    { id: 'doc-miguel', num: 'DOC-026', nome: 'Lic. Miguel Chipa', grau: 'Lic.' as const, cat: 'TP' as const, bio: '100026', depts: ['dept-tel'], email: 'miguel.chipa@uor.ao', tel: '+244 923 111 247' },
    { id: 'doc-rodrigo', num: 'DOC-027', nome: 'Lic. Rodrigo Afonso', grau: 'Lic.' as const, cat: 'TP' as const, bio: '100027', depts: ['dept-bas'], email: 'rodrigo.afonso@uor.ao', tel: '+244 923 111 248' },
    { id: 'doc-euclides', num: 'DOC-028', nome: 'Lic. Euclides Agapito', grau: 'Lic.' as const, cat: 'TP' as const, bio: '100028', depts: ['dept-tel', 'dept-inf'], email: 'euclides.agapito@uor.ao', tel: '+244 923 111 249' },
    { id: 'doc-rafael', num: 'DOC-029', nome: 'M.Sc. Rafael Tanoeiro', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100029', depts: ['dept-inf'], email: 'rafael.tanoeiro@uor.ao', tel: '+244 923 111 250' },
    { id: 'doc-francisco', num: 'DOC-030', nome: 'M.Sc. Francisco Zau', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100030', depts: ['dept-tel'], email: 'francisco.zau@uor.ao', tel: '+244 923 111 251' },
    { id: 'doc-regla', num: 'DOC-031', nome: 'M.Sc. Regla Manuela', grau: 'M.Sc.' as const, cat: 'TP' as const, bio: '100031', depts: ['dept-inf'], email: 'regla.manuela@uor.ao', tel: '+244 923 111 252' },
    { id: 'doc-dalvis', num: 'DOC-032', nome: 'PhD. Dalvis Serrano Bisset', grau: 'PhD' as const, cat: 'TP' as const, bio: '100032', depts: ['dept-inf'], email: 'dalvis.bisset@uor.ao', tel: '+244 923 111 253' }
  ];

  const docentes: Docente[] = docentesRaw.map(d => ({
    id: d.id,
    numeroMecanografico: d.num,
    nomeCompleto: d.nome,
    grau: d.grau,
    email: d.email,
    telefone: d.tel,
    departamentoIds: d.depts,
    categoria: d.cat,
    idBiometrico: d.bio,
    activo: true,
    dataAdmissao: '2022-03-15',
    criadoEm: t,
    actualizadoEm: t
  }));

  // 5. Disciplinas (Section 7 Modules)
  const discRaw = [
    // 1st Year (II Semestre in curricular flow)
    { id: 'disc-mat2', cod: 'LEIC-101', nome: 'Matemática II', ano: 1 as const, dId: 'dept-bas', sem: 4, mens: 16 },
    { id: 'disc-prob', cod: 'LEIC-102', nome: 'Probabilidades e Estatística', ano: 1 as const, dId: 'dept-bas', sem: 4, mens: 16 },
    { id: 'disc-fis2', cod: 'LEIC-103', nome: 'Física II', ano: 1 as const, dId: 'dept-bas', sem: 4, mens: 16 },
    { id: 'disc-prog1', cod: 'LEIC-104', nome: 'Programação I', ano: 1 as const, dId: 'dept-inf', sem: 6, mens: 24 },
    { id: 'disc-ing2', cod: 'LEIC-105', nome: 'Inglês Técnico II', ano: 1 as const, dId: 'dept-bas', sem: 2, mens: 8 },
    { id: 'disc-intro_tele', cod: 'LEIC-106', nome: 'Introdução às Telecomunicações', ano: 1 as const, dId: 'dept-tel', sem: 4, mens: 16 },
    { id: 'disc-elect_anal', cod: 'LEIC-107', nome: 'Electrónica Analógica', ano: 1 as const, dId: 'dept-tel', sem: 6, mens: 24 },
    // 2nd Year
    { id: 'disc-bd2', cod: 'LEIC-201', nome: 'Bases de Dados II', ano: 2 as const, dId: 'dept-inf', sem: 4, mens: 16 },
    { id: 'disc-antenas', cod: 'LEIC-202', nome: 'Antenas e Radiopropagação', ano: 2 as const, dId: 'dept-tel', sem: 4, mens: 16 },
    { id: 'disc-prog3', cod: 'LEIC-203', nome: 'Programação III', ano: 2 as const, dId: 'dept-inf', sem: 6, mens: 24 },
    { id: 'disc-telematica1', cod: 'LEIC-204', nome: 'Telemática I', ano: 2 as const, dId: 'dept-tel', sem: 4, mens: 16 },
    { id: 'disc-sist_tele2', cod: 'LEIC-205', nome: 'Sistemas de Telecomunicações II', ano: 2 as const, dId: 'dept-tel', sem: 4, mens: 16 },
    { id: 'disc-so1', cod: 'LEIC-206', nome: 'Sistemas Operativos I', ano: 2 as const, dId: 'dept-inf', sem: 4, mens: 16 },
    { id: 'disc-algoritmos', cod: 'LEIC-207', nome: 'Análise de Algoritmos e Estrutura de Dados', ano: 2 as const, dId: 'dept-inf', sem: 4, mens: 16 },
    // 3rd Year
    { id: 'disc-sist_intel', cod: 'LEIC-301', nome: 'Sistemas Inteligentes', ano: 3 as const, dId: 'dept-inf', sem: 4, mens: 16 },
    { id: 'disc-multimedia', cod: 'LEIC-302', nome: 'Sistemas Multimédia', ano: 3 as const, dId: 'dept-inf', sem: 5, mens: 20 },
    { id: 'disc-oge', cod: 'LEIC-303', nome: 'Organização e Gestão de Empresas', ano: 3 as const, dId: 'dept-bas', sem: 3, mens: 12 },
    { id: 'disc-admin_bd', cod: 'LEIC-304', nome: 'Administração de Base de Dados', ano: 3 as const, dId: 'dept-inf', sem: 5, mens: 20 },
    { id: 'disc-comp_grafica', cod: 'LEIC-305', nome: 'Computação Gráfica', ano: 3 as const, dId: 'dept-inf', sem: 4, mens: 16 },
    { id: 'disc-compiladores', cod: 'LEIC-306', nome: 'Compiladores', ano: 3 as const, dId: 'dept-inf', sem: 3, mens: 12 },
    { id: 'disc-redes_tele', cod: 'LEIC-307', nome: 'Redes de Telecomunicações', ano: 3 as const, dId: 'dept-tel', sem: 6, mens: 24 },
    // 4th Year
    { id: 'disc-apr', cod: 'LEIC-401', nome: 'Análise e Planeamento de Redes', ano: 4 as const, dId: 'dept-tel', sem: 5, mens: 20 },
    { id: 'disc-bib_digital', cod: 'LEIC-402', nome: 'Biblioteca Digital', ano: 4 as const, dId: 'dept-inf', sem: 2, mens: 8 },
    { id: 'disc-deontologia', cod: 'LEIC-403', nome: 'Sociedade Ética e Deontologia Profissional', ano: 4 as const, dId: 'dept-bas', sem: 2, mens: 8 },
    { id: 'disc-gest_projectos', cod: 'LEIC-404', nome: 'Gestão de Projectos de Comunicação', ano: 4 as const, dId: 'dept-inf', sem: 4, mens: 16 },
    { id: 'disc-estagio', cod: 'LEIC-405', nome: 'Estágio Curricular', ano: 4 as const, dId: 'dept-inf', sem: 5, mens: 20 }
  ];

  const disciplinas: Disciplina[] = discRaw.map(d => ({
    id: d.id,
    codigo: d.cod,
    nome: d.nome,
    anoCurricular: d.ano,
    cursoId: 'curso-leic',
    departamentoId: d.dId,
    cargaSemanalTempos: d.sem,
    cargaMensalTempos: d.mens,
    activo: true,
    criadoEm: t,
    actualizadoEm: t
  }));

  // 6. Turmas (Section 7 Schedule Categories)
  const turmas: Turma[] = [
    // 1º Ano
    { id: 'turma-1a-m', designacao: 'A', anoCurricular: 1, turno: 'Manhã', salaId: 'sala-a', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'turma-1b-m', designacao: 'B', anoCurricular: 1, turno: 'Manhã', salaId: 'sala-18_19', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'turma-1c-m', designacao: 'C', anoCurricular: 1, turno: 'Manhã', salaId: 'sala-12', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'turma-1u-t', designacao: 'Única', anoCurricular: 1, turno: 'Tarde', salaId: 'sala-12', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'turma-1u-n', designacao: 'Única', anoCurricular: 1, turno: 'Noite', salaId: 'sala-307', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t },
    // 2º Ano
    { id: 'turma-2a-m', designacao: 'A', anoCurricular: 2, turno: 'Manhã', salaId: 'sala-anf3', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'turma-2b-m', designacao: 'B', anoCurricular: 2, turno: 'Manhã', salaId: 'sala-24', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'turma-2u-n', designacao: 'Única', anoCurricular: 2, turno: 'Noite', salaId: 'sala-b', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t },
    // 3º Ano
    { id: 'turma-3u-t', designacao: 'Única', anoCurricular: 3, turno: 'Tarde', salaId: 'sala-anf3', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'turma-3u-n', designacao: 'Única', anoCurricular: 3, turno: 'Noite', salaId: 'sala-20', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t },
    // 4º Ano
    { id: 'turma-4u-t', designacao: 'Única', anoCurricular: 4, turno: 'Tarde', salaId: 'sala-408', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'turma-4u-n', designacao: 'Única', anoCurricular: 4, turno: 'Noite', salaId: 'sala-14', cursoId: 'curso-leic', anoLectivo: '2025-2026', semestre: 'II', activo: true, criadoEm: t, actualizadoEm: t }
  ];

  // 7. Atribuições e Blocos Horários (The Core Seed Schedule)
  const atribuicoes: Atribuicao[] = [];
  const blocosHorarios: BlocoHorario[] = [];

  // Helper function to build assignment and block easily
  let aCount = 1;
  let bCount = 1;
  const addHorario = (
    turmaId: string,
    dia: number, // 1..5
    tempos: number[], // e.g. [1, 2] or [3, 4]
    disciplinaId: string,
    docenteId: string | null,
    tipo: 'TP' | 'TI' = 'TP'
  ) => {
    const aId = `atrib-${aCount++}`;
    const blId = `bloco-${bCount++}`;

    // Find if assignment already exists for this teacher, discipline, and class
    let existingA = atribuicoes.find(x => x.turmaId === turmaId && x.disciplinaId === disciplinaId && x.docenteId === docenteId);
    let finalAId = aId;
    if (existingA) {
      finalAId = existingA.id;
    } else {
      atribuicoes.push({
        id: aId,
        docenteId,
        disciplinaId,
        turmaId,
        tipo,
        anoLectivo: '2025-2026',
        semestre: 'II',
        activo: true,
        criadoEm: t,
        actualizadoEm: t
      });
    }

    const turma = turmas.find(tu => tu.id === turmaId)!;
    const tempoPrefix = turma.turno === 'Manhã' ? 't-m' : (turma.turno === 'Tarde' ? 't-t' : 't-n');
    const tempoIds = tempos.map(ord => `${tempoPrefix}${ord}`);

    blocosHorarios.push({
      id: blId,
      atribuicaoId: finalAId,
      diaSemana: dia,
      tempoIds,
      salaId: turma.salaId,
      activo: true,
      criadoEm: t,
      actualizadoEm: t
    });
  };

  // --- SEED SCHEDULE: 1º ANO · TURMA A · MANHÃ ---
  // Segunda: 1,2: Telec (Márcio Faria), 3,4,5,6: Prog1 (Ermelinda)
  addHorario('turma-1a-m', 1, [1, 2], 'disc-intro_tele', 'doc-marcio_faria');
  addHorario('turma-1a-m', 1, [3, 4, 5, 6], 'disc-prog1', 'doc-ermelinda');
  // Terça: 1,2,3,4,5,6: Elect Anal (Carlos Sebastião), 5,6: Prob (Nimi da Costa) => wait, checking block conflict
  // Real layout from 7.1:
  // Terça: Tempos 1..4 -> Electrónica Analógica, Tempos 5,6 -> Probabilidades e Estatística
  addHorario('turma-1a-m', 2, [1, 2, 3, 4], 'disc-elect_anal', 'doc-carlos');
  addHorario('turma-1a-m', 2, [5, 6], 'disc-prob', 'doc-nimi', 'TI');
  // Quarta: 1,2: Física II (Paulo Silva), 3,4: Matemática II (Márcio António), 5,6: Prog1 (Ermelinda)
  addHorario('turma-1a-m', 3, [1, 2], 'disc-fis2', 'doc-paulo');
  addHorario('turma-1a-m', 3, [3, 4], 'disc-mat2', 'doc-marcio_antonio');
  addHorario('turma-1a-m', 3, [5, 6], 'disc-prog1', 'doc-ermelinda');
  // Quinta: 1,2: Física II (Paulo Silva), 3,4: Prob (Nimi da Costa), 5,6: Elect Anal (Carlos Sebastião)
  addHorario('turma-1a-m', 4, [1, 2], 'disc-fis2', 'doc-paulo');
  addHorario('turma-1a-m', 4, [3, 4], 'disc-prob', 'doc-nimi', 'TI');
  addHorario('turma-1a-m', 4, [5, 6], 'disc-elect_anal', 'doc-carlos');
  // Sexta: 1,2: Telec (Márcio Faria), 3,4: Matemática II (Márcio António), 5,6: Inglês II (Ezequiel)
  addHorario('turma-1a-m', 5, [1, 2], 'disc-intro_tele', 'doc-marcio_faria');
  addHorario('turma-1a-m', 5, [3, 4], 'disc-mat2', 'doc-marcio_antonio');
  addHorario('turma-1a-m', 5, [5, 6], 'disc-ing2', 'doc-ezequiel');

  // --- SEED SCHEDULE: 1º ANO · TURMA B · MANHÃ ---
  // Segunda: 1,2: Elect Anal (Carlos Sebastião), 3,4: Prob (Nimi da Costa), 5,6: Telec (Márcio Faria)
  addHorario('turma-1b-m', 1, [1, 2], 'disc-elect_anal', 'doc-carlos');
  addHorario('turma-1b-m', 1, [3, 4], 'disc-prob', 'doc-nimi', 'TI');
  addHorario('turma-1b-m', 1, [5, 6], 'disc-intro_tele', 'doc-marcio_faria');
  // Terça: 1,2: Prog1, 3,4: Mat2, 5,6: Inglês II (Ezequiel)
  addHorario('turma-1b-m', 2, [1, 2], 'disc-prog1', 'doc-ermelinda');
  addHorario('turma-1b-m', 2, [3, 4], 'disc-mat2', 'doc-marcio_antonio');
  addHorario('turma-1b-m', 2, [5, 6], 'disc-ing2', 'doc-ezequiel');
  // Quarta: 1,2,3,4: Prog1, 5,6: Física II (Paulo Silva)
  addHorario('turma-1b-m', 3, [1, 2, 3, 4], 'disc-prog1', 'doc-ermelinda');
  addHorario('turma-1b-m', 3, [5, 6], 'disc-fis2', 'doc-paulo');
  // Quinta: 1,2: Elect Anal, 3,4: Física II, 5,6: Prob (Nimi)
  addHorario('turma-1b-m', 4, [1, 2], 'disc-elect_anal', 'doc-carlos');
  addHorario('turma-1b-m', 4, [3, 4], 'disc-fis2', 'doc-paulo');
  addHorario('turma-1b-m', 4, [5, 6], 'disc-prob', 'doc-nimi', 'TI');
  // Sexta: 1,2: Elect Anal, 3,4: Telec, 5,6: Mat2
  addHorario('turma-1b-m', 5, [1, 2], 'disc-elect_anal', 'doc-carlos');
  addHorario('turma-1b-m', 5, [3, 4], 'disc-intro_tele', 'doc-marcio_faria');
  addHorario('turma-1b-m', 5, [5, 6], 'disc-mat2', 'doc-marcio_antonio');

  // --- SEED SCHEDULE: 1º ANO · TURMA C · MANHÃ ---
  // Segunda: 1,2: Prog1 (Ermelinda), 3,4: Telec, 5,6: Prob (Nimi)
  addHorario('turma-1c-m', 1, [1, 2], 'disc-prog1', 'doc-ermelinda');
  addHorario('turma-1c-m', 1, [3, 4], 'disc-intro_tele', 'doc-marcio_faria');
  addHorario('turma-1c-m', 1, [5, 6], 'disc-prob', 'doc-nimi', 'TI');
  // Terça: 1,2: Prob (Nimi), 3,4: Prog1, 5,6: Prog1 (from 7.3 we have tempos 3,4,5,6 as Prog I consecutivas)
  addHorario('turma-1c-m', 2, [1, 2], 'disc-prob', 'doc-nimi', 'TI');
  addHorario('turma-1c-m', 2, [3, 4, 5, 6], 'disc-prog1', 'doc-ermelinda');
  // Quarta: 1,2: Mat2, 3,4: Física II, 5,6: Elect Anal (Mambembi Dembi)
  addHorario('turma-1c-m', 3, [1, 2], 'disc-mat2', 'doc-marcio_antonio');
  addHorario('turma-1c-m', 3, [3, 4], 'disc-fis2', 'doc-paulo');
  addHorario('turma-1c-m', 3, [5, 6], 'disc-elect_anal', 'doc-mambembi');
  // Quinta: 1,2,3,4: Elect Anal (Mambembi Dembi), 5,6: Física II (Paulo Silva)
  addHorario('turma-1c-m', 4, [1, 2, 3, 4], 'disc-elect_anal', 'doc-mambembi');
  addHorario('turma-1c-m', 4, [5, 6], 'disc-fis2', 'doc-paulo');
  // Sexta: 1,2: Mat2, 3,4: Inglês II (Ezequiel), 5,6: Telec (Márcio Faria)
  addHorario('turma-1c-m', 5, [1, 2], 'disc-mat2', 'doc-marcio_antonio');
  addHorario('turma-1c-m', 5, [3, 4], 'disc-ing2', 'doc-ezequiel');
  addHorario('turma-1c-m', 5, [5, 6], 'disc-intro_tele', 'doc-marcio_faria');

  // --- SEED SCHEDULE: 1º ANO · TURMA ÚNICA · TARDE ---
  // Segunda: 1,2: Prob (Natalício), 3,4: Elect Anal (Mambembi), 5,6: Telec (Márcio Faria)
  addHorario('turma-1u-t', 1, [1, 2], 'disc-prob', 'doc-natalicio');
  addHorario('turma-1u-t', 1, [3, 4], 'disc-elect_anal', 'doc-mambembi');
  addHorario('turma-1u-t', 1, [5, 6], 'disc-intro_tele', 'doc-marcio_faria');
  // Terça: 1,2: Mat2 (Márcio António), 3,4: Prog1 (Divava), 5,6: Elect Anal (Mambembi)
  addHorario('turma-1u-t', 2, [1, 2], 'disc-mat2', 'doc-marcio_antonio');
  addHorario('turma-1u-t', 2, [3, 4], 'disc-prog1', 'doc-divava', 'TI');
  addHorario('turma-1u-t', 2, [5, 6], 'disc-elect_anal', 'doc-mambembi');
  // Quarta: 1,2: Prob (Natalício), 3,4: Física II, 5,6: Elect Anal (Mambembi)
  addHorario('turma-1u-t', 3, [1, 2], 'disc-prob', 'doc-natalicio');
  addHorario('turma-1u-t', 3, [3, 4], 'disc-fis2', 'doc-paulo');
  addHorario('turma-1u-t', 3, [5, 6], 'disc-elect_anal', 'doc-mambembi');
  // Quinta: 1,2,3,4: Prog1 (Divava), 5,6: Física II
  addHorario('turma-1u-t', 4, [1, 2, 3, 4], 'disc-prog1', 'doc-divava', 'TI');
  addHorario('turma-1u-t', 4, [5, 6], 'disc-fis2', 'doc-paulo');
  // Sexta: 1,2: Mat2, 3,4: Telec, 5,6: Inglês II
  addHorario('turma-1u-t', 5, [1, 2], 'disc-mat2', 'doc-marcio_antonio');
  addHorario('turma-1u-t', 5, [3, 4], 'disc-intro_tele', 'doc-marcio_faria');
  addHorario('turma-1u-t', 5, [5, 6], 'disc-ing2', 'doc-ezequiel');

  // --- SEED SCHEDULE: 1º ANO · TURMA ÚNICA · NOITE ---
  // Segunda: 1,2: Elect Anal (por atribuir), 3,4: Física II (Diosnórides), 5,6: Telec (Ludmila João)
  addHorario('turma-1u-n', 1, [1, 2], 'disc-elect_anal', null); // UNASSIGNED!
  addHorario('turma-1u-n', 1, [3, 4], 'disc-fis2', 'doc-diosnorides', 'TI');
  addHorario('turma-1u-n', 1, [5, 6], 'disc-intro_tele', 'doc-ludmila');
  // Terça: 1,2: Mat2, 3,4: Prog1 (Divava), 5,6: Prob (Natalício)
  addHorario('turma-1u-n', 2, [1, 2], 'disc-mat2', 'doc-marcio_antonio');
  addHorario('turma-1u-n', 2, [3, 4], 'disc-prog1', 'doc-divava', 'TI');
  addHorario('turma-1u-n', 2, [5, 6], 'disc-prob', 'doc-natalicio');
  // Quarta: 1,2: Física II (Diosnórides), 3,4,5,6: Elect Anal (por atribuir)
  addHorario('turma-1u-n', 3, [1, 2], 'disc-fis2', 'doc-diosnorides', 'TI');
  addHorario('turma-1u-n', 3, [3, 4, 5, 6], 'disc-elect_anal', null); // UNASSIGNED!
  // Quinta: 1,2: Telec (Ludmila), 3,4,5,6: Prog1 (Divava)
  addHorario('turma-1u-n', 4, [1, 2], 'disc-intro_tele', 'doc-ludmila');
  addHorario('turma-1u-n', 4, [3, 4, 5, 6], 'disc-prog1', 'doc-divava', 'TI');
  // Sexta: 1,2: Mat2, 3,4: Prob (Natalício), 5,6: Inglês II (Damião Malebo)
  addHorario('turma-1u-n', 5, [1, 2], 'disc-mat2', 'doc-marcio_antonio');
  addHorario('turma-1u-n', 5, [3, 4], 'disc-prob', 'doc-natalicio');
  addHorario('turma-1u-n', 5, [5, 6], 'disc-ing2', 'doc-damiao');

  // --- SEED SCHEDULE: 2º ANO · TURMA A · MANHÃ ---
  // Segunda: 1,2: Prog3 (Biachel), 3,4: BD2 (Eduardo), 5,6: Telemática I (Paulo Silva)
  addHorario('turma-2a-m', 1, [1, 2], 'disc-prog3', 'doc-biachel');
  addHorario('turma-2a-m', 1, [3, 4], 'disc-bd2', 'doc-eduardo');
  addHorario('turma-2a-m', 1, [5, 6], 'disc-telematica1', 'doc-paulo');
  // Terça: 1,2: Anal Alg (Divava), 3: Antenas, 4: Anal Alg, 5,6: SO1 (Marcelina) => wait!
  // Looking at 7.6:
  // Terça: 1,2: Anal Alg (Divava), 3: Antenas (Simão Vuvu), 4: Anal Alg, 5,6: SO1 (Marcelina) => Let's join:
  // We can group consecutive blocks or assign exactly as in the list:
  // 1,2 Anal Alg, 3,4 Antenas, 5,6 SO1
  addHorario('turma-2a-m', 2, [1, 2, 4], 'disc-algoritmos', 'doc-divava', 'TI');
  addHorario('turma-2a-m', 2, [3], 'disc-antenas', 'doc-simao');
  addHorario('turma-2a-m', 2, [5, 6], 'disc-so1', 'doc-marcelina');
  // Quarta: 1,2: BD2 (Eduardo), 3,4: SO1 (Marcelina), 5,6: Sist Telec II (João Graça)
  addHorario('turma-2a-m', 3, [1, 2], 'disc-bd2', 'doc-eduardo');
  addHorario('turma-2a-m', 3, [3, 4], 'disc-so1', 'doc-marcelina');
  addHorario('turma-2a-m', 3, [5, 6], 'disc-sist_tele2', 'doc-joao');
  // Quinta: 1,2: Antenas (Simão Vuvu), 3,4: Anal Alg (Divava), 5,6: Sist Telec II (João Graça)
  addHorario('turma-2a-m', 4, [1, 2], 'disc-antenas', 'doc-simao');
  addHorario('turma-2a-m', 4, [3, 4], 'disc-algoritmos', 'doc-divava', 'TI');
  addHorario('turma-2a-m', 4, [5, 6], 'disc-sist_tele2', 'doc-joao');
  // Sexta: 1,2,3,4: Prog3 (Biachel), 5,6: Telemática I (Paulo Silva)
  addHorario('turma-2a-m', 5, [1, 2, 3, 4], 'disc-prog3', 'doc-biachel');
  addHorario('turma-2a-m', 5, [5, 6], 'disc-telematica1', 'doc-paulo');

  // --- SEED SCHEDULE: 2º ANO · TURMA B · MANHÃ ---
  // Segunda: 1,2: Sist Telec II, 3,4: Prog3, 5,6: BD2
  addHorario('turma-2b-m', 1, [1, 2], 'disc-sist_tele2', 'doc-joao');
  addHorario('turma-2b-m', 1, [3, 4], 'disc-prog3', 'doc-biachel');
  addHorario('turma-2b-m', 1, [5, 6], 'disc-bd2', 'doc-eduardo');
  // Terça: 1,2: Antenas, 3,4: SO1 (por atribuir), 5,6: Anal Alg
  addHorario('turma-2b-m', 2, [1, 2], 'disc-antenas', 'doc-simao');
  addHorario('turma-2b-m', 2, [3, 4], 'disc-so1', null); // UNASSIGNED!
  addHorario('turma-2b-m', 2, [5, 6], 'disc-algoritmos', 'doc-divava', 'TI');
  // Quarta: 1,2: Prog3, 3,4: Prog3 (consecutivos = 4 tempos), 5,6: BD2
  addHorario('turma-2b-m', 3, [1, 2, 3, 4], 'disc-prog3', 'doc-biachel');
  addHorario('turma-2b-m', 3, [5, 6], 'disc-bd2', 'doc-eduardo');
  // Quinta: 1,2: Anal Alg, 3,4: Sist Telec II, 5,6: Antenas
  addHorario('turma-2b-m', 4, [1, 2], 'disc-algoritmos', 'doc-divava', 'TI');
  addHorario('turma-2b-m', 4, [3, 4], 'disc-sist_tele2', 'doc-joao');
  addHorario('turma-2b-m', 4, [5, 6], 'disc-antenas', 'doc-simao');
  // Sexta: 1,2,3,4: Telemática I, 5,6: SO1 (por atribuir)
  addHorario('turma-2b-m', 5, [1, 2, 3, 4], 'disc-telematica1', 'doc-paulo');
  addHorario('turma-2b-m', 5, [5, 6], 'disc-so1', null); // UNASSIGNED!

  // --- SEED SCHEDULE: 2º ANO · TURMA ÚNICA · NOITE ---
  // Segunda: 1,2: Prog3 (Biachel), 3,4: BD2 (Eduardo), 5,6: Sist Telec II (Damião Malebo)
  addHorario('turma-2u-n', 1, [1, 2], 'disc-prog3', 'doc-biachel');
  addHorario('turma-2u-n', 1, [3, 4], 'disc-bd2', 'doc-eduardo');
  addHorario('turma-2u-n', 1, [5, 6], 'disc-sist_tele2', 'doc-damiao');
  // Terça: 1,2: Anal Alg (Divava), 3,4: Antenas, 5,6: Telemática I (Faustino)
  addHorario('turma-2u-n', 2, [1, 2], 'disc-algoritmos', 'doc-divava', 'TI');
  addHorario('turma-2u-n', 2, [3, 4], 'disc-antenas', 'doc-simao');
  addHorario('turma-2u-n', 2, [5, 6], 'disc-telematica1', 'doc-faustino', 'TI');
  // Quarta: 1,2: BD2, 3,4: SO1 (António Menga), 5,6: Telemática I
  addHorario('turma-2u-n', 3, [1, 2], 'disc-bd2', 'doc-eduardo');
  addHorario('turma-2u-n', 3, [3, 4], 'disc-so1', 'doc-antonio_menga', 'TI');
  addHorario('turma-2u-n', 3, [5, 6], 'disc-telematica1', 'doc-faustino', 'TI');
  // Quinta: 1,2: Anal Alg, 3,4: Antenas, 5,6: Sist Telec II
  addHorario('turma-2u-n', 4, [1, 2], 'disc-algoritmos', 'doc-divava', 'TI');
  addHorario('turma-2u-n', 4, [3, 4], 'disc-antenas', 'doc-simao');
  addHorario('turma-2u-n', 4, [5, 6], 'disc-sist_tele2', 'doc-damiao');
  // Sexta: 1,2,3,4: Prog3 (Biachel), 5,6: SO1 (António Menga)
  addHorario('turma-2u-n', 5, [1, 2, 3, 4], 'disc-prog3', 'doc-biachel');
  addHorario('turma-2u-n', 5, [5, 6], 'disc-so1', 'doc-antonio_menga', 'TI');

  // --- SEED SCHEDULE: 3º ANO · TURMA ÚNICA · TARDE ---
  // Segunda: 1,2: Redes Tele (Samuel/Chipa), 3,4: Admin BD (Madalena/Muima), 5,6: Comp Gráfica (Paulo Silva)
  addHorario('turma-3u-t', 1, [1, 2], 'disc-redes_tele', 'doc-maludidi');
  addHorario('turma-3u-t', 1, [3, 4], 'disc-admin_bd', 'doc-madalena', 'TI');
  addHorario('turma-3u-t', 1, [5, 6], 'disc-comp_grafica', 'doc-paulo');
  // Terça: 1,2: Redes Tele, 3,4: Multimédia (Josefa), 5,6: Sist Intel (Melquisedeck)
  addHorario('turma-3u-t', 2, [1, 2], 'disc-redes_tele', 'doc-maludidi');
  addHorario('turma-3u-t', 2, [3, 4], 'disc-multimedia', 'doc-josefa');
  addHorario('turma-3u-t', 2, [5], 'disc-sist_intel', 'doc-melquisedeck'); // Block of 1? The prompt says 5,6 is Sist Intel. Wait! Let's follow grid from 7.9:
  // Terça: 1,2: Redes, 3: Multimédia, 4: Multimédia, 5: Sist Inteligentes, 6: Sist Inteligentes (Wait, 5,6 is grouped as Sist Inteligentes 2 tempos)
  addHorario('turma-3u-t', 2, [5, 6], 'disc-sist_intel', 'doc-melquisedeck');
  // Quarta: 1,2,3: Admin BD, 4,5,6: Compiladores (Ermelinda)
  addHorario('turma-3u-t', 3, [1, 2, 3], 'disc-admin_bd', 'doc-madalena', 'TI');
  addHorario('turma-3u-t', 3, [4, 5, 6], 'disc-compiladores', 'doc-ermelinda');
  // Quinta: 1,2,3: Multimédia, 4,5,6: OGE (Domingas Júlio)
  addHorario('turma-3u-t', 4, [1, 2, 3], 'disc-multimedia', 'doc-josefa');
  addHorario('turma-3u-t', 4, [4, 5, 6], 'disc-oge', 'doc-domingas');
  // Sexta: 1,2: Redes Tele, 3,4: Sist Intel, 5,6: Comp Gráfica
  addHorario('turma-3u-t', 5, [1, 2], 'disc-redes_tele', 'doc-maludidi');
  addHorario('turma-3u-t', 5, [3, 4], 'disc-sist_intel', 'doc-melquisedeck');
  addHorario('turma-3u-t', 5, [5, 6], 'disc-comp_grafica', 'doc-paulo');

  // --- SEED SCHEDULE: 3º ANO · TURMA ÚNICA · NOITE ---
  // Segunda: 1,2: Comp Gráfica, 3,4,5,6: Redes Tele (Samuel/Agapito)
  addHorario('turma-3u-n', 1, [1, 2], 'disc-comp_grafica', 'doc-rafael');
  addHorario('turma-3u-n', 1, [3, 4, 5, 6], 'disc-redes_tele', 'doc-maludidi');
  // Terça: 1,2,3: Multimédia, 4: Comp Gráfica, 5,6: Sist Intel
  addHorario('turma-3u-n', 2, [1, 2, 3], 'disc-multimedia', 'doc-josefa');
  addHorario('turma-3u-n', 2, [4], 'disc-comp_grafica', 'doc-rafael');
  addHorario('turma-3u-n', 2, [5, 6], 'disc-sist_intel', 'doc-melquisedeck');
  // Quarta: 1,2,3: Admin BD, 4,5,6: Compiladores
  addHorario('turma-3u-n', 3, [1, 2, 3], 'disc-admin_bd', 'doc-madalena', 'TI');
  addHorario('turma-3u-n', 3, [4, 5, 6], 'disc-compiladores', 'doc-ermelinda');
  // Quinta: 1,2,3: Multimédia, 4,5,6: OGE (Rodrigo Afonso)
  addHorario('turma-3u-n', 4, [1, 2, 3], 'disc-multimedia', 'doc-josefa');
  addHorario('turma-3u-n', 4, [4, 5, 6], 'disc-oge', 'doc-rodrigo');
  // Sexta: 1,2,3: Admin BD, 4,5: Sist Intel, 5,6: Redes Tele? Let's verify 7.10:
  // Sexta: 1,2: Admin BD, 3: Sist Intel, 4: Sist Intel, 5,6: Redes Tele (Redes is 5,6, Sist Intel is 3,4)
  addHorario('turma-3u-n', 5, [1, 2], 'disc-admin_bd', 'doc-madalena', 'TI');
  addHorario('turma-3u-n', 5, [3, 4], 'disc-sist_intel', 'doc-melquisedeck');
  addHorario('turma-3u-n', 5, [5, 6], 'disc-redes_tele', 'doc-euclides');

  // --- SEED SCHEDULE: 4º ANO · TURMA ÚNICA · TARDE ---
  // Segunda: 1,2: Gestão Projectos (Diosnórides), 4,5,6: APR (Francisco Zau)
  addHorario('turma-4u-t', 1, [1, 2], 'disc-gest_projectos', 'doc-diosnorides', 'TI');
  addHorario('turma-4u-t', 1, [4, 5, 6], 'disc-apr', 'doc-francisco');
  // Quarta: 1,2: Gestão Projectos, 3,4: Biblioteca Digital (Faustino), 5,6: Deontologia (Regla)
  addHorario('turma-4u-t', 3, [1, 2], 'disc-gest_projectos', 'doc-diosnorides', 'TI');
  addHorario('turma-4u-t', 3, [3, 4], 'disc-bib_digital', 'doc-faustino', 'TI');
  addHorario('turma-4u-t', 3, [5, 6], 'disc-deontologia', 'doc-regla');
  // Sexta: 1,2: APR, 3,4,5,6: Estágio Curricular (Excluído de assiduidade presencial!)
  addHorario('turma-4u-t', 5, [1, 2], 'disc-apr', 'doc-francisco');
  addHorario('turma-4u-t', 5, [3, 4, 5, 6], 'disc-estagio', 'doc-madalena', 'TI'); // Will have contaParaAssiduidadePresencial: false in rules

  // --- SEED SCHEDULE: 4º ANO · TURMA ÚNICA · NOITE ---
  // Segunda: 2,3,4: APR, 5,6: Gestão Projectos (Diosnórides)
  addHorario('turma-4u-n', 1, [2, 3, 4], 'disc-apr', 'doc-francisco');
  addHorario('turma-4u-n', 1, [5, 6], 'disc-gest_projectos', 'doc-diosnorides', 'TI');
  // Quinta: 1,2: Deontologia (Dalvis Serrano), 3,4: Gestão Projectos, 5,6: Biblioteca Digital
  addHorario('turma-4u-n', 4, [1, 2], 'disc-deontologia', 'doc-dalvis');
  addHorario('turma-4u-n', 4, [3, 4], 'disc-gest_projectos', 'doc-diosnorides', 'TI');
  addHorario('turma-4u-n', 4, [5, 6], 'disc-bib_digital', 'doc-faustino', 'TI');
  // Sexta: 1,2: APR, 3,4,5,6: Estágio Curricular
  addHorario('turma-4u-n', 5, [1, 2], 'disc-apr', 'doc-francisco');
  addHorario('turma-4u-n', 5, [3, 4, 5, 6], 'disc-estagio', 'doc-madalena', 'TI');

  // --- 8. Utilizadores (Secção 3 & Docentes) ---
  const utilizadores: Utilizador[] = [
    { id: 'usr-admin', nome: 'Administrador Geral', email: 'admin@uor.ao', hashSenha: 'Admin@2026', papel: 'ADMIN', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'usr-chefe', nome: 'M.Sc. Madalena Janota Justo (Chefe)', email: 'chefe@uor.ao', hashSenha: 'Chefe@2026', papel: 'CHEFE_DEPARTAMENTO', docenteId: 'doc-madalena', activo: true, criadoEm: t, actualizadoEm: t },
    { id: 'usr-docente', nome: 'M.Sc. Márcio António (Docente)', email: 'docente@uor.ao', hashSenha: 'Docente@2026', papel: 'DOCENTE', docenteId: 'doc-marcio_antonio', activo: true, criadoEm: t, actualizadoEm: t }
  ];

  // Also create a default user account for every single docente
  docentes.forEach(d => {
    // If not already in custom accounts
    if (d.id !== 'doc-madalena' && d.id !== 'doc-marcio_antonio') {
      const parts = d.nomeCompleto.toLowerCase().replace(/^(lic\.|m\.sc\.|phd\.)\s+/, '').split(' ');
      const username = parts.length >= 2 ? `${parts[0]}.${parts[parts.length - 1]}` : parts[0];
      const cleanedUsername = username.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z.]/g, '');
      const email = `${cleanedUsername}@uor.ao`;
      utilizadores.push({
        id: `usr-${d.id}`,
        nome: d.nomeCompleto,
        email,
        hashSenha: 'Docente@2026',
        papel: 'DOCENTE',
        docenteId: d.id,
        activo: true,
        criadoEm: t,
        actualizadoEm: t
      });
    }
  });

  return {
    departamentos,
    cursos,
    docentes,
    disciplinas,
    turmas,
    salas,
    tempos: defaultTempos,
    atribuicoes,
    blocosHorarios,
    sessoesAulas: [],
    registosAssiduidade: [],
    justificacoes: [],
    configuracao: defaultConfig,
    feriados: defaultHolidays,
    utilizadores,
    logsAuditoria: []
  };
}

// --- REPOSITORY IMPLEMENTATION ---
export class SIGADRepository {
  private state: DBState;

  constructor() {
    this.state = this.loadState();
    this.fixInitialConflicts();
    if (!this.state.sessoesAulas || this.state.sessoesAulas.length === 0) {
      this.generateSessoesAndAssiduidadeHistory();
    }
  }

  private fixInitialConflicts() {
    // To resolve existing conflicts for users who have already saved state
    const blockTele = this.state.blocosHorarios.find(b => {
      const atrib = this.state.atribuicoes.find(a => a.id === b.atribuicaoId);
      return atrib && atrib.turmaId === 'turma-2a-m' && atrib.disciplinaId === 'disc-telematica1' && b.diaSemana === 3;
    });

    const blockSist = this.state.blocosHorarios.find(b => {
      const atrib = this.state.atribuicoes.find(a => a.id === b.atribuicaoId);
      return atrib && atrib.turmaId === 'turma-2a-m' && atrib.disciplinaId === 'disc-sist_tele2' && b.diaSemana === 1;
    });

    let changed = false;
    if (blockTele) {
      blockTele.diaSemana = 1;
      changed = true;
    }
    if (blockSist) {
      blockSist.diaSemana = 3;
      changed = true;
    }
    if (changed) {
      this.saveToStorage(this.state);
    }
  }

  private loadState(): DBState {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        // Basic validation
        if (parsed.docentes && parsed.docentes.length > 0) {
          return parsed as DBState;
        }
      }
    } catch (e) {
      console.error("Erro ao ler do localStorage", e);
    }
    const seed = makeInitialSeedState();
    this.saveToStorage(seed);
    return seed;
  }

  private saveToStorage(state: DBState) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error("Erro ao escrever no localStorage", e);
    }
  }

  public getState(): DBState {
    return this.state;
  }

  public resetToSeed() {
    const seed = makeInitialSeedState();
    this.state = seed;
    this.saveToStorage(seed);
    this.generateSessoesAndAssiduidadeHistory();
    this.logAuditoria('usr-admin', 'REPOSICAO_DADOS', 'Configuracao', 'all', 'DADOS DE DEMONSTRACAO REPOSTOS COM SUCESSO');
  }

  public backupJSON(): string {
    return JSON.stringify(this.state, null, 2);
  }

  public restoreJSON(jsonStr: string): boolean {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed.docentes && parsed.configuracao && parsed.utilizadores) {
        this.state = parsed as DBState;
        this.saveToStorage(this.state);
        return true;
      }
    } catch (e) {
      console.error("JSON inválido para restauro", e);
    }
    return false;
  }

  // --- LOGGER ---
  public logAuditoria(utilizadorId: string, accao: string, entidade: string, entidadeId: string, detalhes: string) {
    const user = this.state.utilizadores.find(u => u.id === utilizadorId);
    const log: LogAuditoria = {
      id: generateUUID(),
      utilizadorId,
      utilizadorNome: user ? user.nome : 'Desconhecido',
      accao,
      entidade,
      entidadeId,
      detalhes,
      dataHora: new Date().toISOString(),
      activo: true,
      criadoEm: new Date().toISOString(),
      actualizadoEm: new Date().toISOString()
    };
    this.state.logsAuditoria.unshift(log);
    this.saveToStorage(this.state);
  }

  // --- CRUD HELPERS ---
  public getList<T extends keyof DBState>(key: T): DBState[T] {
    return this.state[key];
  }

  public getById<T extends keyof DBState>(key: T, id: string): any {
    const arr = this.state[key] as any[];
    return arr.find(item => item.id === id);
  }

  public save<T extends keyof DBState>(key: T, item: any, userId: string = 'usr-admin'): any {
    const arr = this.state[key] as any[];
    const index = arr.findIndex(x => x.id === item.id);
    const now = new Date().toISOString();

    if (index >= 0) {
      // Edit
      item.actualizadoEm = now;
      arr[index] = item;
      this.logAuditoria(userId, 'ACTUALIZAR', key as string, item.id, `Actualizou elemento na tabela ${key as string}`);
    } else {
      // Add
      if (!item.id) item.id = generateUUID();
      item.criadoEm = now;
      item.actualizadoEm = now;
      arr.push(item);
      this.logAuditoria(userId, 'CRIAR', key as string, item.id, `Criou novo elemento na tabela ${key as string}`);
    }

    this.saveToStorage(this.state);
    return item;
  }

  public delete<T extends keyof DBState>(key: T, id: string, userId: string = 'usr-admin') {
    const arr = this.state[key] as any[];
    const index = arr.findIndex(x => x.id === id);
    if (index >= 0) {
      const item = arr[index];
      // Soft delete by setting active = false or hard remove?
      // Let's do a hard remove for schedule-builder safety, or filter in selectors
      arr.splice(index, 1);
      this.logAuditoria(userId, 'REMOVER', key as string, id, `Removeu elemento na tabela ${key as string}`);
      this.saveToStorage(this.state);
    }
  }

  // --- DATE HELPERS (ISO Weeks) ---
  public getISOWeekAndYear(dateStr: string): { week: number, year: number } {
    const d = new Date(dateStr);
    d.setHours(0, 0, 0, 0);
    // Thursday in current week decides the year.
    d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7);
    // January 4 is always in week 1.
    const week1 = new Date(d.getFullYear(), 0, 4);
    // Adjust to Thursday in week 1
    week1.setDate(week1.getDate() + 3 - (week1.getDay() + 6) % 7);
    const miliseconds = d.getTime() - week1.getTime();
    const week = 1 + Math.round(miliseconds / 86400000 / 7);
    return { week, year: d.getFullYear() };
  }

  // --- RULES ENGINE (Section 2.3 & 2.4) ---
  public registerBiometricPunch(bioCode: string, virtualDateTimeStr?: string): { success: boolean; message: string; data?: any } {
    const punchTime = virtualDateTimeStr ? new Date(virtualDateTimeStr) : new Date();
    const punchTimeStr = punchTime.toISOString();
    const dateFormatted = punchTime.toISOString().split('T')[0]; // "YYYY-MM-DD"

    const docente = this.state.docentes.find(d => d.idBiometrico === bioCode && d.activo);
    if (!docente) {
      return { success: false, message: 'Código Biométrico não encontrado ou docente inactivo.' };
    }

    // Procura sessões do docente no dia
    // De acordo com as regras: sessões activas ou próximas sessões dentro de ±30 min
    const sessoesNoDia = this.state.sessoesAulas.filter(s => {
      if (s.data !== dateFormatted) return false;
      const bloco = this.state.blocosHorarios.find(b => b.id === s.blocoHorarioId);
      if (!bloco) return false;
      const atrib = this.state.atribuicoes.find(a => a.id === bloco.atribuicaoId);
      return atrib && atrib.docenteId === docente.id;
    });

    if (sessoesNoDia.length === 0) {
      return { success: false, message: `O docente ${docente.nomeCompleto} não tem sessões de aula agendadas para o dia de hoje (${punchTime.toLocaleDateString('pt-PT', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}).` };
    }

    // Encontra a sessão mais apropriada
    let selectedSessao: SessaoAula | null = null;
    let isEntry = true;

    for (const s of sessoesNoDia) {
      const [sh, sm] = s.horaInicioPrevista.split(':').map(Number);
      const [eh, em] = s.horaFimPrevista.split(':').map(Number);

      const sStart = new Date(punchTime);
      sStart.setHours(sh, sm, 0, 0);

      const sEnd = new Date(punchTime);
      sEnd.setHours(eh, em, 0, 0);

      const diffStartMin = (punchTime.getTime() - sStart.getTime()) / 60000;

      const registoExistente = this.state.registosAssiduidade.find(r => r.sessaoId === s.id && r.docenteId === docente.id);

      // Tem uma entrada aberta (entradaEm preenchido e sem saída)?
      const hasOpenEntry = !!(registoExistente && registoExistente.entradaEm && !registoExistente.saidaEm);

      if (!hasOpenEntry) {
        // Se NÃO tem entrada em aberto, o punch é uma ENTRADA
        if (diffStartMin >= -45 && diffStartMin <= s.duracaoMinutos) {
          selectedSessao = s;
          isEntry = true;
          break;
        }
      } else {
        // Se JÁ TEM entrada em aberto, o punch é uma SAÍDA
        if (diffStartMin > 0) {
          selectedSessao = s;
          isEntry = false;
          break;
        }
      }
    }

    // Se não encontrou de forma estrita pelos tempos, escolhe a sessão do dia mais próxima
    if (!selectedSessao) {
      let minDiff = Infinity;
      for (const s of sessoesNoDia) {
        const [sh, sm] = s.horaInicioPrevista.split(':').map(Number);
        const sStart = new Date(punchTime);
        sStart.setHours(sh, sm, 0, 0);
        const diff = Math.abs(punchTime.getTime() - sStart.getTime());
        if (diff < minDiff) {
          minDiff = diff;
          selectedSessao = s;
        }
      }
      if (selectedSessao) {
        const registoExistente = this.state.registosAssiduidade.find(r => r.sessaoId === selectedSessao!.id && r.docenteId === docente.id);
        const hasOpenEntry = !!(registoExistente && registoExistente.entradaEm && !registoExistente.saidaEm);
        isEntry = !hasOpenEntry;
      }
    }

    if (!selectedSessao) {
      return { success: false, message: 'Não há aula activa ou próxima compatível com este horário.' };
    }

    // Agora aplica as regras de assiduidade
    const config = this.state.configuracao;
    const registoIndex = this.state.registosAssiduidade.findIndex(r => r.sessaoId === selectedSessao!.id && r.docenteId === docente.id);

    const [sh, sm] = selectedSessao.horaInicioPrevista.split(':').map(Number);
    const sStart = new Date(punchTime);
    sStart.setHours(sh, sm, 0, 0);

    let veredicto: any = {};

    if (isEntry) {
      // --- REGISTO DE ENTRADA ---
      const diffStartMin = Math.round((punchTime.getTime() - sStart.getTime()) / 60000);
      let estado: RegistoAssiduidade['estado'] = 'PRESENTE';
      let lateness = 0;

      if (diffStartMin <= 0) {
        estado = 'PRESENTE';
      } else if (diffStartMin <= config.toleranciaMinutos) {
        estado = 'ATRASO';
        lateness = diffStartMin;
      } else {
        estado = 'FALTA'; // Fora de tolerância é falta directa!
        lateness = diffStartMin;
      }

      const existingRecordId = registoIndex >= 0 ? this.state.registosAssiduidade[registoIndex].id : generateUUID();

      const novoRegisto: RegistoAssiduidade = {
        id: existingRecordId,
        sessaoId: selectedSessao.id,
        docenteId: docente.id,
        entradaEm: punchTimeStr,
        saidaEm: undefined, // Limpa qualquer saída anterior se for uma nova entrada
        metodo: 'BIOMETRICO_SIMULADO',
        estado,
        minutosAtraso: lateness,
        minutosLeccionados: 0,
        atrasoConsumido: false,
        activo: true,
        criadoEm: punchTimeStr,
        actualizadoEm: punchTimeStr
      };

      if (registoIndex >= 0) {
        this.state.registosAssiduidade[registoIndex] = novoRegisto;
      } else {
        this.state.registosAssiduidade.push(novoRegisto);
      }

      selectedSessao.estado = estado === 'FALTA' ? 'FALTOU' : 'REALIZADA';
      selectedSessao.actualizadoEm = punchTimeStr;

      veredicto = {
        docenteNome: docente.nomeCompleto,
        docenteFoto: docente.fotoUrl,
        disciplinaNome: this.getDisciplinaBySessao(selectedSessao).nome,
        turmaNome: this.getTurmaBySessao(selectedSessao).designacao,
        salaNome: this.state.salas.find(s => s.id === selectedSessao!.blocoHorarioId || s.id === selectedSessao!.blocoHorarioId /* fallback to blocos */)?.nome || 'Sala S/N',
        horaPrevista: selectedSessao.horaInicioPrevista,
        horaRegistada: punchTime.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
        tipo: 'ENTRADA',
        estado,
        minutosAtraso: lateness,
        mensagemVeredicto: estado === 'PRESENTE' ? 'PONTUAL' : (estado === 'ATRASO' ? `ATRASO de ${lateness} min` : 'FORA DE TOLERÂNCIA (FALTA)')
      };

      this.logAuditoria('usr-admin', 'BIOMETRICO_ENTRADA', 'RegistoAssiduidade', novoRegisto.id, `Entrada biométrica de ${docente.nomeCompleto} - Estado: ${estado}`);
    } else {
      // --- REGISTO DE SAÍDA ---
      const registo = this.state.registosAssiduidade[registoIndex];
      registo.saidaEm = punchTimeStr;
      registo.actualizadoEm = punchTimeStr;

      // Calcular minutos efectivamente leccionados
      const entradaTime = new Date(registo.entradaEm!);
      const leccionadosMin = Math.round((punchTime.getTime() - entradaTime.getTime()) / 60000);
      registo.minutosLeccionados = Math.max(0, Math.min(selectedSessao.duracaoMinutos, leccionadosMin));

      veredicto = {
        docenteNome: docente.nomeCompleto,
        docenteFoto: docente.fotoUrl,
        disciplinaNome: this.getDisciplinaBySessao(selectedSessao).nome,
        turmaNome: this.getTurmaBySessao(selectedSessao).designacao,
        salaNome: this.state.salas.find(s => s.id === selectedSessao!.blocoHorarioId)?.nome || 'Sala S/N',
        horaPrevista: selectedSessao.horaFimPrevista,
        horaRegistada: punchTime.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
        tipo: 'SAIDA',
        estado: registo.estado,
        minutosAtraso: registo.minutosAtraso,
        mensagemVeredicto: `SAÍDA REGISTADA (${registo.minutosLeccionados} min leccionados)`
      };

      this.logAuditoria('usr-admin', 'BIOMETRICO_SAIDA', 'RegistoAssiduidade', registo.id, `Saída biométrica de ${docente.nomeCompleto} - Horas: ${registo.minutosLeccionados} min`);
    }

    // Executa a conversão semanal de atrasos para o docente afetado
    this.recalcularAtrasosDocente(docente.id);

    this.saveToStorage(this.state);
    return { success: true, message: 'Registo gravado com sucesso.', data: veredicto };
  }

  // Helper to fetch details
  private getDisciplinaBySessao(s: SessaoAula): Disciplina {
    const bloco = this.state.blocosHorarios.find(b => b.id === s.blocoHorarioId)!;
    const atrib = this.state.atribuicoes.find(a => a.id === bloco.atribuicaoId)!;
    return this.state.disciplinas.find(d => d.id === atrib.disciplinaId)!;
  }

  private getTurmaBySessao(s: SessaoAula): Turma {
    const bloco = this.state.blocosHorarios.find(b => b.id === s.blocoHorarioId)!;
    const atrib = this.state.atribuicoes.find(a => a.id === bloco.atribuicaoId)!;
    return this.state.turmas.find(t => t.id === atrib.turmaId)!;
  }

  // Recalcular atrasos para um docente em específico (Regra: 3 atrasos na mesma semana ISO = 1 Falta por Acumulação)
  public recalcularAtrasosDocente(docenteId: string) {
    const config = this.state.configuracao;

    // Primeiro, apaga TODAS as faltas por acumulação existentes para este docente de forma a garantir idempotência
    const idsParaRemover = this.state.registosAssiduidade
      .filter(r => r.docenteId === docenteId && r.estado === 'FALTA_POR_ACUMULACAO')
      .map(r => r.id);

    this.state.registosAssiduidade = this.state.registosAssiduidade.filter(r => !idsParaRemover.includes(r.id));

    // Reset à flag atrasoConsumido em todos os registos de atraso
    this.state.registosAssiduidade.forEach(r => {
      if (r.docenteId === docenteId && r.estado === 'ATRASO') {
        r.atrasoConsumido = false;
      }
    });

    // Agrupa todos os atrasos por semana ISO (Segunda a Domingo)
    const atrasos = this.state.registosAssiduidade.filter(r => r.docenteId === docenteId && r.estado === 'ATRASO');
    const atrasosPorSemana: { [key: string]: RegistoAssiduidade[] } = {};

    atrasos.forEach(a => {
      const sessao = this.state.sessoesAulas.find(s => s.id === a.sessaoId);
      if (sessao) {
        const { week, year } = this.getISOWeekAndYear(sessao.data);
        const weekKey = `${year}-W${week.toString().padStart(2, '0')}`;
        if (!atrasosPorSemana[weekKey]) {
          atrasosPorSemana[weekKey] = [];
        }
        atrasosPorSemana[weekKey].push(a);
      }
    });

    // Para cada semana, conta os atrasos e gera faltas adicionais por acumulação
    Object.keys(atrasosPorSemana).forEach(weekKey => {
      const listaAtrasos = atrasosPorSemana[weekKey];
      // Ordena por data do registo
      listaAtrasos.sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));

      const numAtrasos = listaAtrasos.length;
      const faltasCriadas = Math.floor(numAtrasos / config.atrasosParaFalta);

      // Marca os consumidos e cria as faltas adicionais
      for (let i = 0; i < faltasCriadas; i++) {
        // Consome os 3 atrasos
        for (let j = 0; j < config.atrasosParaFalta; j++) {
          const idx = i * config.atrasosParaFalta + j;
          if (listaAtrasos[idx]) {
            listaAtrasos[idx].atrasoConsumido = true;
          }
        }

        // Encontra o último registo desse grupo de 3 atrasos para ancorar a data da falta
        const ultimoAtraso = listaAtrasos[(i + 1) * config.atrasosParaFalta - 1];
        const dataFalta = ultimoAtraso ? this.state.sessoesAulas.find(s => s.id === ultimoAtraso.sessaoId)?.data || new Date().toISOString().split('T')[0] : new Date().toISOString().split('T')[0];

        // Cria a falta por acumulação
        const novaFalta: RegistoAssiduidade = {
          id: generateUUID(),
          sessaoId: ultimoAtraso ? ultimoAtraso.sessaoId : 'SESSAO_GENERICA_SEMANA',
          docenteId,
          entradaEm: undefined,
          saidaEm: undefined,
          metodo: 'MANUAL_ADMIN',
          estado: 'FALTA_POR_ACUMULACAO',
          minutosAtraso: 0,
          minutosLeccionados: 0,
          atrasoConsumido: false,
          observacao: `Falta gerada automaticamente por acumulação de 3 atrasos na semana ${weekKey}`,
          activo: true,
          criadoEm: new Date(dataFalta + 'T23:59:00').toISOString(),
          actualizadoEm: new Date(dataFalta + 'T23:59:00').toISOString()
        };

        this.state.registosAssiduidade.push(novaFalta);
      }
    });

    this.saveToStorage(this.state);
  }

  public recalcularTudo() {
    this.state.docentes.forEach(d => {
      this.recalcularAtrasosDocente(d.id);
    });
    this.logAuditoria('usr-admin', 'RECALCULO_GERAL', 'Assiduidade', 'all', 'Recalculou com sucesso a assiduidade de todos os docentes');
  }

  // --- AUTOMATIC SESSION GENERATION & DEMO-DATA HARVESTER (Section 5.3) ---
  public generateSessoesAndAssiduidadeHistory() {
    const tNow = new Date().toISOString();
    this.state.sessoesAulas = [];
    this.state.registosAssiduidade = [];

    // Vamos gerar sessões para as últimas 8 semanas lectivas completas (para preencher o dashboard e simular estatísticas robustas)
    // II Semestre vai de Março a Junho/Julho.
    // Vamos fixar o período histórico de 04 de Maio de 2026 até 26 de Junho de 2026 (8 semanas úteis).
    const dataInicioStr = '2026-05-04';
    const dataFimStr = '2026-06-26';

    const dInicio = new Date(dataInicioStr);
    const dFim = new Date(dataFimStr);

    const dataSessoes: SessaoAula[] = [];
    const dataRegistos: RegistoAssiduidade[] = [];

    const feriadosSet = new Set(this.state.feriados.map(f => f.data));

    // Iterar dia a dia
    const current = new Date(dInicio);
    while (current <= dFim) {
      const diaSemana = current.getDay(); // 0 = Dom, 1 = Seg, ..., 6 = Sab
      // Se não for fim de semana e não for feriado nacional
      const monthDayStr = `${(current.getMonth() + 1).toString().padStart(2, '0')}-${current.getDate().toString().padStart(2, '0')}`;
      const isFeriado = feriadosSet.has(monthDayStr);

      if (diaSemana >= 1 && diaSemana <= 5 && !isFeriado) {
        const dateStr = current.toISOString().split('T')[0];

        // Filtra os blocos de horário para este dia da semana
        const blocosDoDia = this.state.blocosHorarios.filter(b => b.diaSemana === diaSemana && b.activo);

        blocosDoDia.forEach(bloco => {
          const atrib = this.state.atribuicoes.find(a => a.id === bloco.atribuicaoId)!;
          if (!atrib) return;

          const disciplina = this.state.disciplinas.find(d => d.id === atrib.disciplinaId)!;
          const turma = this.state.turmas.find(tu => tu.id === atrib.turmaId)!;

          // Resolve os tempos
          const temposBloco = bloco.tempoIds.map(id => this.state.tempos.find(temp => temp.id === id)!).filter(Boolean);
          if (temposBloco.length === 0) return;

          // Ordena os tempos de forma consecutiva
          temposBloco.sort((a, b) => a.ordem - b.ordem);

          const tInicio = temposBloco[0];
          const tFim = temposBloco[temposBloco.length - 1];

          // Calcula a duração total
          let duracaoMinutos = 0;
          temposBloco.forEach(temp => {
            const [sh, sm] = temp.horaInicio.split(':').map(Number);
            const [eh, em] = temp.horaFim.split(':').map(Number);
            duracaoMinutos += (eh * 60 + em) - (sh * 60 + sm);
          });

          const sessaoId = `sess-${generateUUID().substring(0, 8)}`;
          const sessao: SessaoAula = {
            id: sessaoId,
            blocoHorarioId: bloco.id,
            data: dateStr,
            horaInicioPrevista: tInicio.horaInicio,
            horaFimPrevista: tFim.horaFim,
            duracaoMinutos,
            estado: 'AGENDADA', // Default, we will update it based on generated attendance
            activo: true,
            criadoEm: tNow,
            actualizadoEm: tNow
          };

          // --- SIMULA ASSIDUIDADE (80% Pontual, 13% Atrasado, 7% Falta) ---
          // Exceto se for Estágio Curricular, que está isento de assiduidade presencial
          const isEstagio = disciplina.codigo === 'LEIC-405';

          if (atrib.docenteId && !isEstagio) {
            const rand = Math.random();
            let estado: RegistoAssiduidade['estado'] = 'PRESENTE';
            let entPunch: string | undefined = undefined;
            let saiPunch: string | undefined = undefined;
            let minutosAtraso = 0;
            let minutosLecc = sessao.duracaoMinutos;

            if (rand < 0.80) {
              // Pontual
              estado = 'PRESENTE';
              sessao.estado = 'REALIZADA';

              // Entrada algures 5 minutos antes da aula
              const entDiff = -1 - Math.floor(Math.random() * 10); // -1 to -10 min
              const [sh, sm] = sessao.horaInicioPrevista.split(':').map(Number);
              const punchEntDate = new Date(`${dateStr}T${sessao.horaInicioPrevista}:00`);
              punchEntDate.setMinutes(punchEntDate.getMinutes() + entDiff);
              entPunch = punchEntDate.toISOString();

              // Saída entre o fim e 5 minutos depois
              const saiDiff = Math.floor(Math.random() * 5);
              const punchSaiDate = new Date(`${dateStr}T${sessao.horaFimPrevista}:00`);
              punchSaiDate.setMinutes(punchSaiDate.getMinutes() + saiDiff);
              saiPunch = punchSaiDate.toISOString();
              minutosLecc = sessao.duracaoMinutos;

            } else if (rand < 0.93) {
              // Atraso (entre 1 e 15 minutos de lateness)
              estado = 'ATRASO';
              sessao.estado = 'REALIZADA';
              minutosAtraso = 1 + Math.floor(Math.random() * 14); // 1 to 14 minutes

              const punchEntDate = new Date(`${dateStr}T${sessao.horaInicioPrevista}:00`);
              punchEntDate.setMinutes(punchEntDate.getMinutes() + minutosAtraso);
              entPunch = punchEntDate.toISOString();

              const punchSaiDate = new Date(`${dateStr}T${sessao.horaFimPrevista}:00`);
              saiPunch = punchSaiDate.toISOString();
              minutosLecc = sessao.duracaoMinutos - minutosAtraso;

            } else {
              // Falta
              estado = 'FALTA';
              sessao.estado = 'FALTOU';
              minutosLecc = 0;

              // Podem existir 25% de faltas justificadas no histórico
              const isJustified = Math.random() < 0.25;
              if (isJustified) {
                estado = 'FALTA_JUSTIFICADA';
              }
            }

            const regId = `reg-${generateUUID().substring(0, 8)}`;
            const registo: RegistoAssiduidade = {
              id: regId,
              sessaoId: sessao.id,
              docenteId: atrib.docenteId,
              entradaEm: entPunch,
              saidaEm: saiPunch,
              metodo: 'BIOMETRICO_SIMULADO',
              estado,
              minutosAtraso,
              minutosLeccionados: minutosLecc,
              atrasoConsumido: false,
              activo: true,
              criadoEm: tNow,
              actualizadoEm: tNow
            };

            dataRegistos.push(registo);

            // Se for FALTA_JUSTIFICADA, insere registo de justificação já aprovada
            if (estado === 'FALTA_JUSTIFICADA') {
              const motivos: Justificacao['motivo'][] = ['Doença', 'Luto', 'Formação', 'Missão de Serviço', 'Outro'];
              const motivo = motivos[Math.floor(Math.random() * motivos.length)];
              const justificacao: Justificacao = {
                id: `just-${generateUUID().substring(0, 8)}`,
                registoId: registo.id,
                docenteId: atrib.docenteId,
                motivo,
                descricao: `Documentação oficial submetida para justificar ausência no dia ${dateStr}.`,
                estado: 'APROVADA',
                revistaPorId: 'usr-admin',
                dataRevisao: new Date(dateStr + 'T14:30:00').toISOString(),
                parecer: 'Justificação validada pelos serviços administrativos e aprovada pela Chefia de Departamento.',
                activo: true,
                criadoEm: new Date(dateStr + 'T09:00:00').toISOString(),
                actualizadoEm: new Date(dateStr + 'T14:30:00').toISOString()
              };
              this.state.justificacoes.push(justificacao);
            }
          }

          dataSessoes.push(sessao);
        });
      }

      current.setDate(current.getDate() + 1);
    }

    this.state.sessoesAulas = dataSessoes;
    this.state.registosAssiduidade = dataRegistos;

    // Corre o recalculo para criar as Faltas por Acumulação a partir dos atrasos simulados
    this.recalcularTudo();

    this.saveToStorage(this.state);
  }

  // --- SESSION MANAGEMENT ---
  public getCurrentUser(): Utilizador | null {
    try {
      const data = localStorage.getItem('sigad_current_user');
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error("Erro ao carregar utilizador activo", e);
    }
    return null;
  }

  public setCurrentUser(user: Utilizador | null) {
    try {
      if (user) {
        localStorage.setItem('sigad_current_user', JSON.stringify(user));
      } else {
        localStorage.removeItem('sigad_current_user');
      }
    } catch (e) {
      console.error("Erro ao guardar utilizador activo", e);
    }
  }

  public logout() {
    this.setCurrentUser(null);
  }

  public getDocenteForUser(userId: string): Docente | null {
    const user = this.state.utilizadores.find(u => u.id === userId);
    if (!user || !user.docenteId) return null;
    return this.state.docentes.find(d => d.id === user.docenteId) || null;
  }
}

// Instância única para exportação directa
export const repository = new SIGADRepository();
