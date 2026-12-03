import { ServiceOrder, WorkshopSettings } from '../types';

export function formatCurrency(value: number | string | undefined): string {
  const num = typeof value === 'number' ? value : parseFloat(String(value || '0'));
  if (isNaN(num)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(num);
}

export function formatNumber(value: number | string | undefined): string {
  const num = typeof value === 'number' ? value : parseFloat(String(value || '0'));
  if (isNaN(num)) return '0';
  return new Intl.NumberFormat('pt-BR').format(num);
}

export function formatDate(dateString: string | undefined): string {
  if (!dateString) return '-';
  try {
    const parts = dateString.split('T')[0].split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return new Date(dateString).toLocaleDateString('pt-BR');
  } catch {
    return dateString;
  }
}

export function formatDateTime(isoString: string | undefined): string {
  if (!isoString) return '-';
  try {
    return new Date(isoString).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export function formatPlate(plate: string = ''): string {
  const clean = plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length === 7) {
    // If traditional 3 letters + 4 digits: ABC-1234
    if (/^[A-Z]{3}[0-9]{4}$/.test(clean)) {
      return `${clean.slice(0, 3)}-${clean.slice(3)}`;
    }
    // Mercosul: BRA2E19
    return clean;
  }
  return plate.toUpperCase();
}

export function formatPhone(phone: string = ''): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return phone;
}

export function cleanPhoneForWhatsApp(phone: string = ''): string {
  let digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 || digits.length === 11) {
    digits = `55${digits}`;
  }
  return digits;
}

export function getStatusBadgeInfo(status: string) {
  switch (status) {
    case 'pendente':
      return {
        label: 'Pendente / Orçamento',
        color: 'bg-amber-50 text-amber-700 border-amber-200',
        dotColor: 'bg-amber-500',
      };
    case 'em_andamento':
      return {
        label: 'Em Andamento',
        color: 'bg-blue-50 text-blue-700 border-blue-200',
        dotColor: 'bg-blue-600',
      };
    case 'aguardando_pecas':
      return {
        label: 'Aguardando Peças',
        color: 'bg-purple-50 text-purple-700 border-purple-200',
        dotColor: 'bg-purple-600',
      };
    case 'concluido':
      return {
        label: 'Serviço Concluído',
        color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dotColor: 'bg-emerald-600',
      };
    case 'entregue':
      return {
        label: 'Veículo Entregue',
        color: 'bg-teal-50 text-teal-700 border-teal-200',
        dotColor: 'bg-teal-600',
      };
    case 'cancelado':
      return {
        label: 'Cancelada',
        color: 'bg-rose-50 text-rose-700 border-rose-200',
        dotColor: 'bg-rose-600',
      };
    default:
      return {
        label: status,
        color: 'bg-slate-100 text-slate-700 border-slate-200',
        dotColor: 'bg-slate-500',
      };
  }
}

/**
 * Builds an automated professional WhatsApp message
 */
export function generateWhatsAppMessage(
  os: ServiceOrder,
  settings: WorkshopSettings,
  type: 'orcamento' | 'conclusao' | 'cobranca' | 'geral' = 'orcamento'
): string {
  const clientFirstName = os.client.name.split(' ')[0] || 'Cliente';
  const publicLink = `${window.location.origin}/?view_os=${os.id}`;

  let headerTitle = `🛠️ *ORÇAMENTO DE SERVIÇO - O.S. #${os.osNumber}*`;
  let introMessage = `Olá, *${clientFirstName}*! Segue o detalhamento do orçamento para o seu veículo:`;

  if (type === 'conclusao') {
    headerTitle = `✅ *SERVIÇO CONCLUÍDO - O.S. #${os.osNumber}*`;
    introMessage = `Olá, *${clientFirstName}*! Informamos que o serviço no seu veículo foi *finalizado com sucesso* e ele já está pronto para retirada!`;
  } else if (type === 'cobranca') {
    headerTitle = `💳 *DETALHES DE PAGAMENTO - O.S. #${os.osNumber}*`;
    introMessage = `Olá, *${clientFirstName}*! Segue o resumo financeiro e a chave PIX da nossa oficina:`;
  }

  // Vehicle info
  const vehicleLine = `🚗 *Veículo:* ${os.vehicle.carName}\n🏷️ *Placa:* ${formatPlate(os.vehicle.plate)}${os.vehicle.km ? ` | ⏱️ *KM:* ${formatNumber(os.vehicle.km)} km` : ''}\n📅 *Entrada:* ${formatDate(os.entryDate)}`;

  // Labor listing
  let laborSection = `\n🔧 *MÃO DE OBRA & SERVIÇOS (${formatCurrency(os.totalLabor)}):*`;
  if (os.laborItems && os.laborItems.length > 0) {
    os.laborItems.forEach((l) => {
      laborSection += `\n • ${l.description} - _${formatCurrency(l.price)}_`;
    });
  } else {
    laborSection += `\n • Não especificado`;
  }

  // Discount & Totals
  let totalsSection = `\n━━━━━━━━━━━━━━━━━━━━━━\n💰 *Total Mão de Obra:* ${formatCurrency(os.totalLabor)}`;
  if (os.calculatedDiscount > 0) {
    totalsSection += `\n🏷️ *Desconto:* -${formatCurrency(os.calculatedDiscount)}`;
  }
  totalsSection += `\n⭐ *VALOR TOTAL: ${formatCurrency(os.totalAmount)}*`;

  // PIX Info
  let pixSection = '';
  if (settings.pixKey) {
    pixSection = `\n\n🔑 *Chave PIX (${settings.pixKeyType}):*\n\`${settings.pixKey}\`\n_Favorecido: ${settings.name}_`;
  }

  // Action / Link
  let footer = `\n\n📄 *Acesse sua Ordem de Serviço Online:*\n${publicLink}\n\nQualquer dúvida, estamos à disposição!\n🏢 *${settings.tradeName || settings.name}*\n📞 ${settings.phone}`;

  return `${headerTitle}\n${introMessage}\n\n${vehicleLine}\n${laborSection}\n${totalsSection}${pixSection}${footer}`;
}
