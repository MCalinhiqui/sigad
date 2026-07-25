/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Departamento {
  id: string;
  nome: string;
  sigla: string;
  chefeDocenteId?: string; // ID of the Jefe Docente
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface Curso {
  id: string;
  nome: string;
  faculdade: string;
  grau: 'Licenciatura' | 'Mestrado' | 'Doutoramento';
  departamentoId: string;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface Docente {
  id: string;
  numeroMecanografico: string;
  nomeCompleto: string;
  grau: 'Lic.' | 'M.Sc.' | 'PhD';
  email: string;
  telefone: string;
  departamentoIds: string[];
  categoria: 'TP' | 'TI'; // TP = Tempo Parcial, TI = Tempo Integral
  idBiometrico: string; // 6 digits unique code
  fotoUrl?: string;
  dataAdmissao: string;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface Disciplina {
  id: string;
  codigo: string;
  nome: string;
  anoCurricular: 1 | 2 | 3 | 4;
  cursoId: string;
  departamentoId: string;
  cargaSemanalTempos: number;
  cargaMensalTempos: number;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface Turma {
  id: string;
  designacao: 'A' | 'B' | 'C' | 'Única';
  anoCurricular: number;
  turno: 'Manhã' | 'Tarde' | 'Noite';
  salaId: string;
  cursoId: string;
  anoLectivo: string;
  semestre: string;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface Sala {
  id: string;
  nome: string;
  capacidade?: number;
  edificio?: string;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface Tempo {
  id: string;
  turno: 'Manhã' | 'Tarde' | 'Noite';
  ordem: number; // 1 to 6
  horaInicio: string; // "HH:MM"
  horaFim: string; // "HH:MM"
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface Atribuicao {
  id: string;
  docenteId: string | null; // null if unassigned
  disciplinaId: string;
  turmaId: string;
  tipo: 'TP' | 'TI';
  anoLectivo: string;
  semestre: string;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface BlocoHorario {
  id: string;
  atribuicaoId: string;
  diaSemana: number; // 1 = Monday, 2 = Tuesday, 3 = Wednesday, 4 = Thursday, 5 = Friday
  tempoIds: string[]; // 2 to 6 consecutive tempos
  salaId: string;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface SessaoAula {
  id: string;
  blocoHorarioId: string;
  data: string; // "YYYY-MM-DD"
  horaInicioPrevista: string; // "HH:MM"
  horaFimPrevista: string; // "HH:MM"
  duracaoMinutos: number;
  estado: 'AGENDADA' | 'REALIZADA' | 'FALTOU' | 'CANCELADA';
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface RegistoAssiduidade {
  id: string;
  sessaoId: string;
  docenteId: string;
  entradaEm?: string; // "YYYY-MM-DD HH:MM:SS"
  saidaEm?: string; // "YYYY-MM-DD HH:MM:SS"
  metodo: 'BIOMETRICO_SIMULADO' | 'MANUAL_ADMIN';
  estado: 'PRESENTE' | 'ATRASO' | 'FALTA' | 'FALTA_JUSTIFICADA' | 'FALTA_POR_ACUMULACAO';
  minutosAtraso: number;
  minutosLeccionados: number;
  atrasoConsumido: boolean;
  observacao?: string;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface Justificacao {
  id: string;
  registoId: string;
  docenteId: string;
  motivo: 'Doença' | 'Luto' | 'Formação' | 'Missão de Serviço' | 'Outro';
  descricao: string;
  anexoBase64?: string;
  nomeAnexo?: string;
  estado: 'PENDENTE' | 'APROVADA' | 'REJEITADA';
  revistaPorId?: string;
  dataRevisao?: string;
  parecer?: string;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface Configuracao {
  id: string;
  toleranciaMinutos: number;
  atrasosParaFalta: number;
  duracaoTempoMinutos: number;
  percentagemMinimaPresencaTempo: number;
  anoLectivoActivo: string;
  semestreActivo: string;
  instituicao: string;
  faculdade: string;
  logoBase64?: string;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface Feriado {
  id: string;
  data: string; // "MM-DD" or "YYYY-MM-DD"
  descricao: string;
  recorrenteAnual: boolean;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface Utilizador {
  id: string;
  nome: string;
  email: string;
  hashSenha: string; // Plain-text or hash simulated
  papel: 'ADMIN' | 'CHEFE_DEPARTAMENTO' | 'DOCENTE';
  docenteId?: string; // Linked docente if papel is 'DOCENTE'
  ultimoAcesso?: string;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}

export interface LogAuditoria {
  id: string;
  utilizadorId: string;
  utilizadorNome: string;
  accao: string;
  entidade: string;
  entidadeId: string;
  detalhes: string;
  dataHora: string;
  activo: boolean;
  criadoEm: string;
  actualizadoEm: string;
}
