/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as XLSX from 'xlsx';

export interface ExcelColumn {
  header: string;
  key: string;
  width?: number;
}

export function exportToExcel(
  filename: string,
  sheetName: string,
  columns: ExcelColumn[],
  data: any[],
  parameters?: { [key: string]: string }
) {
  // Create workbook and worksheet
  const wb = XLSX.utils.book_new();

  // Create header and values arrays
  const headers = columns.map(col => col.header);
  const rows = data.map(item => {
    const row: any = {};
    columns.forEach(col => {
      row[col.header] = item[col.key] !== undefined && item[col.key] !== null ? item[col.key] : '';
    });
    return row;
  });

  // Convert to worksheet
  const ws = XLSX.utils.json_to_sheet(rows, { header: headers });

  // Add parameters metadata if present at the top
  if (parameters && Object.keys(parameters).length > 0) {
    // We can insert metadata rows above the main table or create a separate sheet
    const metaData = Object.entries(parameters).map(([k, v]) => ({
      'Parâmetro': k,
      'Valor': v
    }));
    const metaWs = XLSX.utils.json_to_sheet(metaData);
    XLSX.utils.book_append_sheet(wb, metaWs, 'Filtros Aplicados');
  }

  // Adjust column widths automatically
  const colWidths = columns.map(col => {
    const headerLen = col.header.length;
    let maxValLen = 0;
    data.forEach(item => {
      const val = String(item[col.key] || '');
      if (val.length > maxValLen) maxValLen = val.length;
    });
    return { wch: Math.max(headerLen, maxValLen) + 3 };
  });
  ws['!cols'] = colWidths;

  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // Write and download
  XLSX.writeFile(wb, `${filename}_${new Date().toISOString().replace(/[-:T]/g, '').substring(0, 14)}.xlsx`);
}
