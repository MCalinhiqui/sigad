/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface PDFColumn {
  header: string;
  dataKey: string;
}

export function exportToPDF(
  title: string,
  columns: PDFColumn[],
  data: any[],
  filtersApplied?: { label: string; value: string }[],
  orientation: 'p' | 'l' = 'p'
) {
  const doc = new jsPDF({
    orientation: orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageHeight = doc.internal.pageSize.height;
  const pageWidth = doc.internal.pageSize.width;

  // Header Draw helper
  const drawHeader = () => {
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(14, 76, 146); // UOR Navy #0E4C92
    doc.text('UNIVERSIDADE ÓSCAR RIBAS (UÓR)', pageWidth / 2, 12, { align: 'center' });
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139); // Slate Gray
    doc.text('FACULDADE DE CIÊNCIAS E TECNOLOGIA', pageWidth / 2, 16, { align: 'center' });
    doc.text('CURSO DE LICENCIATURA EM ENGENHARIA INFORMÁTICA E COMUNICAÇÃO', pageWidth / 2, 20, { align: 'center' });

    // Decorative line
    doc.setDrawColor(200, 162, 39); // Gold accent
    doc.setLineWidth(0.5);
    doc.line(15, 22, pageWidth - 15, 22);
  };

  drawHeader();

  // Document Title
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 41, 59); // Dark Gray
  doc.text(title.toUpperCase(), 15, 30);

  // Filters Applied
  let currentY = 34;
  if (filtersApplied && filtersApplied.length > 0) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    
    const filterText = filtersApplied.map(f => `${f.label}: ${f.value}`).join('  |  ');
    doc.text(`Filtros: ${filterText}`, 15, currentY);
    currentY += 6;
  }

  // Draw Table using jspdf-autotable
  const tableHeaders = columns.map(c => c.header);
  const tableRows = data.map(item => columns.map(c => item[c.dataKey] !== undefined ? String(item[c.dataKey]) : ''));

  autoTable(doc, {
    head: [tableHeaders],
    body: tableRows,
    startY: currentY,
    margin: { left: 15, right: 15 },
    styles: {
      fontSize: 8,
      font: 'Helvetica',
      cellPadding: 2,
    },
    headStyles: {
      fillColor: [14, 76, 146], // #0E4C92
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252], // Slate 50
    },
    didDrawPage: (dataInfo: any) => {
      // Draw header on subsequent pages if autotable spans pages
      if (dataInfo.pageNumber > 1) {
        drawHeader();
      }
      
      // Footer
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      
      const pageStr = `Página ${dataInfo.pageNumber} de ${doc.internal.pages.length - 1}`;
      doc.text(pageStr, pageWidth - 15, pageHeight - 10, { align: 'right' });
      
      const emissaoStr = `SIGAD · Emitido em ${new Date().toLocaleDateString('pt-PT')} ${new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}`;
      doc.text(emissaoStr, 15, pageHeight - 10);
    }
  });

  // Draw Signature block at the end
  let finalY = ((doc as any).lastAutoTable?.finalY ?? currentY) + 15;

  if (finalY + 30 > pageHeight) {
    doc.addPage();
    drawHeader();
    finalY = 30;
  }

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.2);
  doc.line(15, finalY, pageWidth - 15, finalY);

  const sigWidth = (pageWidth - 40) / 2;
  
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text('O Decano', 15 + sigWidth / 2, finalY + 10, { align: 'center' });
  doc.text('A Chefe de Departamento', 15 + sigWidth + 10 + sigWidth / 2, finalY + 10, { align: 'center' });

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Prof. Doutor Diosnórides C. Torreblanca', 15 + sigWidth / 2, finalY + 22, { align: 'center' });
  doc.text('M.Sc. Madalena Janota Justo', 15 + sigWidth + 10 + sigWidth / 2, finalY + 22, { align: 'center' });

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('_____________________________________', 15 + sigWidth / 2, finalY + 18, { align: 'center' });
  doc.text('_____________________________________', 15 + sigWidth + 10 + sigWidth / 2, finalY + 18, { align: 'center' });

  doc.save(`SIGAD_${title.replace(/\s+/g, '_')}_${new Date().toISOString().replace(/[-:T]/g, '').substring(0, 14)}.pdf`);
}
