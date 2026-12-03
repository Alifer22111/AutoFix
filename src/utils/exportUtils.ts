import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { ServiceOrder, WorkshopSettings } from '../types';
import { formatCurrency, formatDate, formatNumber, formatPlate, formatPhone } from './formatters';

/**
 * Generate and download a PDF for a single Service Order
 */
export function exportSingleOSToPDF(os: ServiceOrder, settings: WorkshopSettings): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  let y = 14;

  // Header Box (Workshop Info)
  doc.setFillColor(15, 23, 42); // Dark slate
  doc.roundedRect(margin, y, pageWidth - margin * 2, 26, 2, 2, 'F');

  // Workshop Name
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(settings.tradeName || settings.name, margin + 6, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(`CNPJ: ${settings.cnpj} | Tel: ${settings.phone} | Whats: ${settings.whatsapp}`, margin + 6, y + 14);
  doc.text(`${settings.address} - ${settings.city}/${settings.state}`, margin + 6, y + 19);

  // OS Badge (Top Right)
  doc.setFillColor(245, 158, 11); // Amber
  doc.roundedRect(pageWidth - margin - 45, y + 4, 40, 18, 2, 2, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('ORDEM DE SERVIÇO', pageWidth - margin - 25, y + 10, { align: 'center' });
  doc.setFontSize(13);
  doc.text(`Nº ${os.osNumber}`, pageWidth - margin - 25, y + 17, { align: 'center' });

  y += 32;

  // Client & Vehicle Info Section
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 26, 2, 2, 'FD');

  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('DADOS DO CLIENTE & VEÍCULO', margin + 4, y + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);

  // Column 1: Client
  doc.text(`Cliente: ${os.client.name}`, margin + 4, y + 12);
  if (os.client.phone) {
    doc.text(`Telefone: ${formatPhone(os.client.phone)}`, margin + 4, y + 17.5);
  }
  doc.text(`Data de Entrada: ${formatDate(os.entryDate)}`, margin + 4, os.client.phone ? y + 23 : y + 17.5);

  // Column 2: Vehicle
  const col2X = margin + 95;
  doc.text(`Veículo: ${os.vehicle.carName}`, col2X, y + 12);
  doc.text(`Placa: ${formatPlate(os.vehicle.plate)}${os.vehicle.km ? ` | KM: ${formatNumber(os.vehicle.km)} km` : ''}`, col2X, y + 17.5);
  doc.text(`Mecânico Responsável: ${os.mechanicResponsible || 'Equipe Técnica'}`, col2X, y + 23);

  y += 30;

  // Service Notes
  if (os.serviceNotes) {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(251, 191, 36);
    doc.roundedRect(margin, y, pageWidth - margin * 2, 14, 1.5, 1.5, 'FD');
    doc.setTextColor(146, 64, 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('OBSERVAÇÕES / QUEIXA DO CLIENTE:', margin + 4, y + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(69, 26, 3);
    const splitNotes = doc.splitTextToSize(os.serviceNotes, pageWidth - margin * 2 - 8);
    doc.text(splitNotes.slice(0, 2), margin + 4, y + 9);
    y += 18;
  }

  // Labor Section Header
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, pageWidth - margin * 2, 6, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('MÃO DE OBRA & SERVIÇOS EXECUTADOS', margin + 4, y + 4.5);
  doc.text(`TOTAL: ${formatCurrency(os.totalLabor)}`, pageWidth - margin - 4, y + 4.5, { align: 'right' });
  y += 7;

  // Labor Items Table
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Descrição do Serviço', margin + 4, y + 4);
  doc.text('Mecânico', margin + 115, y + 4);
  doc.text('Valor (R$)', pageWidth - margin - 4, y + 4, { align: 'right' });
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);

  if (!os.laborItems || os.laborItems.length === 0) {
    doc.text('Nenhum item de mão de obra lançado.', margin + 4, y + 4);
    y += 6;
  } else {
    os.laborItems.forEach((item) => {
      doc.text(item.description, margin + 4, y + 4);
      doc.text(item.mechanic || '-', margin + 115, y + 4);
      doc.text(formatCurrency(item.price), pageWidth - margin - 4, y + 4, { align: 'right' });
      y += 5.5;
    });
  }

  y += 6;

  // Financial Summary Box
  const summaryBoxWidth = 80;
  const summaryBoxX = pageWidth - margin - summaryBoxWidth;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(summaryBoxX, y, summaryBoxWidth, 26, 2, 2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);

  doc.text('Total Mão de Obra:', summaryBoxX + 4, y + 6);
  doc.text(formatCurrency(os.totalLabor), pageWidth - margin - 4, y + 6, { align: 'right' });

  if (os.calculatedDiscount > 0) {
    doc.text('Desconto Concedido:', summaryBoxX + 4, y + 12);
    doc.setTextColor(220, 38, 38);
    doc.text(`-${formatCurrency(os.calculatedDiscount)}`, pageWidth - margin - 4, y + 12, { align: 'right' });
    doc.setTextColor(71, 85, 105);
  }

  doc.setFillColor(15, 23, 42);
  doc.roundedRect(summaryBoxX + 2, y + 15, summaryBoxWidth - 4, 9, 1, 1, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('VALOR TOTAL:', summaryBoxX + 6, y + 21);
  doc.setFontSize(11);
  doc.text(formatCurrency(os.totalAmount), pageWidth - margin - 6, y + 21, { align: 'right' });

  // Payment info on the left of summary
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Forma de Pagamento: ${os.paymentMethod?.toUpperCase() || 'A COMBINAR'}`, margin + 4, y + 6);
  if (settings.pixKey) {
    doc.text(`Chave PIX (${settings.pixKeyType}): ${settings.pixKey}`, margin + 4, y + 12);
  }
  doc.text(`Status do Serviço: ${os.status.toUpperCase()}`, margin + 4, y + 18);

  y += 34;

  // Terms and Signature
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  const terms = doc.splitTextToSize(settings.termsAndConditions, pageWidth - margin * 2);
  doc.text(terms.slice(0, 3), margin, y);

  y += 18;

  // Signature lines
  doc.setDrawColor(148, 163, 184);
  doc.line(margin + 10, y, margin + 70, y);
  doc.line(pageWidth - margin - 70, y, pageWidth - margin - 10, y);

  doc.setFontSize(7);
  doc.setTextColor(51, 65, 85);
  doc.text(settings.tradeName || 'Oficina Responsável', margin + 40, y + 4, { align: 'center' });
  doc.text(os.client.name || 'Assinatura do Cliente', pageWidth - margin - 40, y + 4, { align: 'center' });

  // Save PDF
  doc.save(`OS-${os.osNumber}-${os.vehicle.plate || 'veiculo'}.pdf`);
}

/**
 * Export a filtered list of Service Orders to Excel (.xlsx)
 */
export function exportOrdersToExcel(orders: ServiceOrder[]): void {
  const data = orders.map((o) => ({
    'Nº OS': o.osNumber,
    'Data de Entrada': formatDate(o.entryDate),
    'Status': o.status.toUpperCase(),
    'Cliente': o.client.name,
    'Telefone': o.client.phone ? formatPhone(o.client.phone) : '',
    'CPF/CNPJ': o.client.document || '',
    'Veículo': o.vehicle.carName,
    'Placa': formatPlate(o.vehicle.plate),
    'KM': o.vehicle.km || '',
    'Mecânico Responsável': o.mechanicResponsible || '',
    'Total Mão de Obra (R$)': o.totalLabor,
    'Desconto (R$)': o.calculatedDiscount,
    'Valor Total (R$)': o.totalAmount,
    'Forma de Pagamento': o.paymentMethod || '',
    'Observações do Serviço': o.serviceNotes || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Ordens de Serviço');

  // Auto column widths
  const colWidths = [
    { wch: 8 },  // Nº OS
    { wch: 14 }, // Data
    { wch: 16 }, // Status
    { wch: 25 }, // Cliente
    { wch: 18 }, // Telefone
    { wch: 16 }, // CPF
    { wch: 22 }, // Veículo
    { wch: 12 }, // Placa
    { wch: 10 }, // KM
    { wch: 20 }, // Mecânico
    { wch: 18 }, // Mão de obra
    { wch: 14 }, // Desconto
    { wch: 18 }, // Total
    { wch: 18 }, // Pagamento
    { wch: 35 }, // Obs
  ];
  worksheet['!cols'] = colWidths;

  XLSX.writeFile(workbook, `Relatorio-Ordens-Servico-${new Date().toISOString().split('T')[0]}.xlsx`);
}

/**
 * Export list of orders to a consolidated summary PDF
 */
export function exportOrdersListPDF(orders: ServiceOrder[], settings: WorkshopSettings): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;
  let y = 14;

  // Header
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 18, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`RELATÓRIO GERAL DE ORDENS DE SERVIÇO - ${settings.tradeName}`, margin + 6, y + 8);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')} | Total de O.S.: ${orders.length}`, margin + 6, y + 14);

  y += 24;

  // Table Headers
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, pageWidth - margin * 2, 7, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);

  doc.text('O.S.', margin + 2, y + 4.5);
  doc.text('Data', margin + 14, y + 4.5);
  doc.text('Status', margin + 34, y + 4.5);
  doc.text('Cliente', margin + 65, y + 4.5);
  doc.text('Veículo / Placa', margin + 130, y + 4.5);
  doc.text('Mão de Obra', margin + 205, y + 4.5);
  doc.text('Total', pageWidth - margin - 4, y + 4.5, { align: 'right' });

  y += 9;

  let totalLaborAll = 0;
  let totalGrandAll = 0;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);

  orders.forEach((o) => {
    if (y > 185) {
      doc.addPage();
      y = 14;
    }

    totalLaborAll += o.totalLabor;
    totalGrandAll += o.totalAmount;

    doc.setTextColor(30, 41, 59);
    doc.text(`#${o.osNumber}`, margin + 2, y + 4);
    doc.text(formatDate(o.entryDate), margin + 14, y + 4);
    doc.text(o.status.toUpperCase(), margin + 34, y + 4);
    doc.text(o.client.name.slice(0, 30), margin + 65, y + 4);
    doc.text(`${o.vehicle.carName} (${formatPlate(o.vehicle.plate)})`, margin + 130, y + 4);
    doc.text(formatCurrency(o.totalLabor), margin + 205, y + 4);
    doc.setFont('helvetica', 'bold');
    doc.text(formatCurrency(o.totalAmount), pageWidth - margin - 4, y + 4, { align: 'right' });
    doc.setFont('helvetica', 'normal');

    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y + 6, pageWidth - margin, y + 6);
    y += 7.5;
  });

  // Grand Totals Summary Row
  y += 4;
  doc.setFillColor(226, 232, 240);
  doc.rect(margin, y, pageWidth - margin * 2, 8, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('TOTAIS CONSOLIDADOS:', margin + 6, y + 5.5);
  doc.text(`Total Mão de Obra: ${formatCurrency(totalLaborAll)}`, margin + 160, y + 5.5);
  doc.text(`TOTAL GERAL: ${formatCurrency(totalGrandAll)}`, pageWidth - margin - 4, y + 5.5, { align: 'right' });

  doc.save(`Relatorio-Geral-OS-${new Date().toISOString().split('T')[0]}.pdf`);
}
