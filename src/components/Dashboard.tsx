import React from 'react';
import { 
  Clock, 
  Wrench, 
  Package, 
  CheckCircle, 
  TrendingUp, 
  AlertTriangle, 
  PlusCircle, 
  Share2, 
  Edit3, 
  FileSpreadsheet, 
  FileText, 
  Car, 
  Phone,
  ArrowRight,
  Sparkles,
  DollarSign
} from 'lucide-react';
import { ServiceOrder, WorkshopSettings, OSStatus } from '../types';
import { formatCurrency, formatDate, formatPlate, formatPhone, getStatusBadgeInfo } from '../utils/formatters';
import { exportOrdersToExcel, exportOrdersListPDF } from '../utils/exportUtils';

interface DashboardProps {
  orders: ServiceOrder[];
  workshopSettings: WorkshopSettings;
  onNewOS: () => void;
  onEditOS: (order: ServiceOrder) => void;
  onOpenWhatsApp: (order: ServiceOrder) => void;
  onOpenClientView: (order: ServiceOrder) => void;
  onViewAllOrders: () => void;
  onUpdateStatus: (orderId: string, newStatus: OSStatus) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  orders,
  workshopSettings,
  onNewOS,
  onEditOS,
  onOpenWhatsApp,
  onOpenClientView,
  onViewAllOrders,
  onUpdateStatus,
}) => {
  // Metric Calculations
  const pendingOrders = orders.filter((o) => o.status === 'pendente');
  const inProgressOrders = orders.filter((o) => o.status === 'em_andamento');
  const waitingPartsOrders = orders.filter((o) => o.status === 'aguardando_pecas');
  const completedOrders = orders.filter((o) => o.status === 'concluido' || o.status === 'entregue');

  const totalLaborRevenue = orders
    .filter((o) => o.status !== 'cancelado')
    .reduce((acc, o) => acc + (o.totalLabor || 0), 0);

  const totalGrandRevenue = orders
    .filter((o) => o.status !== 'cancelado')
    .reduce((acc, o) => acc + (o.totalAmount || 0), 0);

  // Attention orders (Pendentes + Aguardando Peças + Em Andamento)
  const attentionOrders = orders
    .filter((o) => o.status === 'pendente' || o.status === 'aguardando_pecas' || o.status === 'em_andamento')
    .slice(0, 5);

  const recentOrders = [...orders].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  ).slice(0, 6);

  return (
    <div className="space-y-5 pb-8">
      {/* Welcome Banner */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold mb-1.5">
            <Sparkles className="w-3 h-3 text-blue-600" />
            <span>Painel de Controle Operacional</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {workshopSettings.tradeName || workshopSettings.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
            Acompanhamento de ordens de serviço pendentes, lançamento de mão de obra e faturamento em tempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportOrdersToExcel(orders)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-all shadow-xs"
            title="Exportar base completa para Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel</span>
          </button>

          <button
            onClick={() => exportOrdersListPDF(orders, workshopSettings)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-all shadow-xs"
            title="Exportar Relatório em PDF"
          >
            <FileText className="w-3.5 h-3.5 text-rose-600" />
            <span>Relatório PDF</span>
          </button>

          <button
            onClick={onNewOS}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm transition-all active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Lançar Nova O.S.</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Pendentes */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm relative overflow-hidden group hover:border-amber-400 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              Pendentes / Orçamento
            </span>
            <div className="w-7 h-7 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-slate-900">
              {pendingOrders.length}
            </span>
            <span className="text-xs text-slate-500">veículos</span>
          </div>
          <p className="text-[10px] text-amber-700 mt-1 font-medium">
            Aguardando aprovação do cliente
          </p>
        </div>

        {/* Card 2: Em Andamento */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm relative overflow-hidden group hover:border-blue-400 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Em Manutenção
            </span>
            <div className="w-7 h-7 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
              <Wrench className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-slate-900">
              {inProgressOrders.length}
            </span>
            <span className="text-xs text-slate-500">no elevador</span>
          </div>
          <p className="text-[10px] text-blue-700 mt-1 font-medium">
            Mecânicos trabalhando
          </p>
        </div>

        {/* Card 3: Aguardando Peças */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm relative overflow-hidden group hover:border-purple-400 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
              Aguardando Peças
            </span>
            <div className="w-7 h-7 rounded-md bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-200">
              <Package className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-slate-900">
              {waitingPartsOrders.length}
            </span>
            <span className="text-xs text-slate-500">pedidos</span>
          </div>
          <p className="text-[10px] text-purple-700 mt-1 font-medium">
            Entregas de autopeças
          </p>
        </div>

        {/* Card 4: Concluídas */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm relative overflow-hidden group hover:border-emerald-400 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Finalizadas / Entregues
            </span>
            <div className="w-7 h-7 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
              <CheckCircle className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-slate-900">
              {completedOrders.length}
            </span>
            <span className="text-xs text-slate-500">concluídas</span>
          </div>
          <p className="text-[10px] text-emerald-700 mt-1 font-medium">
            Serviços entregues 100%
          </p>
        </div>
      </div>

      {/* Financial Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Faturamento Mão de Obra</span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
            {formatCurrency(totalLaborRevenue)}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Total bruto de serviços de mão de obra executados
          </p>
        </div>

        <div className="bg-[#0f172a] text-white border border-slate-800 rounded-lg p-4 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-blue-400 tracking-wider">
            Total Faturado Líquido
          </span>
          <div className="text-xl sm:text-2xl font-black text-white mt-1">
            {formatCurrency(totalGrandRevenue)}
          </div>
          <p className="text-[11px] text-slate-300 mt-0.5 font-medium">
            Total consolidado após descontos
          </p>
        </div>
      </div>

      {/* Priority Section: Ordens Pendentes & Que precisam de atenção */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Ordens Pendentes & Em Atendimento ({attentionOrders.length})</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Veículos no pátio aguardando orçamento, aprovação via WhatsApp ou finalização
            </p>
          </div>

          <button
            onClick={onViewAllOrders}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 self-start sm:self-auto cursor-pointer"
          >
            <span>Ver todas as ordens</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {attentionOrders.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-xs">
            Nenhuma ordem pendente ou em andamento no momento. Tudo em dia!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {attentionOrders.map((os) => {
              const statusInfo = getStatusBadgeInfo(os.status);
              return (
                <div
                  key={os.id}
                  className="bg-slate-50 border border-slate-200 hover:border-blue-400 rounded-lg p-3.5 transition-all shadow-xs flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded border border-blue-200">
                        O.S. #{os.osNumber}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                    </div>

                    {/* Vehicle */}
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-sm">
                        {os.vehicle.carName}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono-plate text-xs bg-white border border-slate-300 px-1.5 py-0.2 rounded text-slate-900 font-bold">
                          {formatPlate(os.vehicle.plate)}
                        </span>
                        {os.vehicle.km ? (
                          <span className="text-xs text-slate-500">
                            {os.vehicle.km} km
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Client & Date */}
                    <div className="text-xs text-slate-600 space-y-0.5 pt-0.5">
                      <p className="font-medium truncate">
                        Cliente: <strong className="text-slate-800">{os.client.name}</strong>
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Entrada: {formatDate(os.entryDate)}
                      </p>
                    </div>

                    {/* Total */}
                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                      <div className="text-[11px] text-slate-500">
                        Mão de Obra: <strong className="text-slate-700">{formatCurrency(os.totalLabor)}</strong>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-black text-slate-900">
                          {formatCurrency(os.totalAmount)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="grid grid-cols-3 gap-1.5 mt-3 pt-2.5 border-t border-slate-200">
                    <button
                      onClick={() => onEditOS(os)}
                      className="flex items-center justify-center gap-1 py-1 rounded bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 shadow-xs"
                      title="Editar cadastro da O.S."
                    >
                      <Edit3 className="w-3 h-3 text-blue-600" />
                      <span>Editar</span>
                    </button>

                    <button
                      onClick={() => onOpenWhatsApp(os)}
                      className="flex items-center justify-center gap-1 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold border border-emerald-200 shadow-xs"
                      title="Enviar WhatsApp para o cliente"
                    >
                      <Share2 className="w-3 h-3 text-emerald-600" />
                      <span>Whats</span>
                    </button>

                    <button
                      onClick={() => onOpenClientView(os)}
                      className="flex items-center justify-center gap-1 py-1 rounded bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 shadow-xs"
                      title="Ver recibo e orçamento online"
                    >
                      <span>Ver O.S.</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Activity Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className="flex items-center justify-between p-4 pb-3 border-b border-slate-200">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <Car className="w-4 h-4 text-blue-600" />
            <span>Últimos Lançamentos de O.S.</span>
          </h2>

          <button
            onClick={onViewAllOrders}
            className="text-xs font-bold text-blue-600 hover:text-blue-700"
          >
            Ver histórico completo →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 pl-4">O.S.</th>
                <th className="py-2.5">Data</th>
                <th className="py-2.5">Veículo / Placa</th>
                <th className="py-2.5">Cliente</th>
                <th className="py-2.5">Status</th>
                <th className="py-2.5">Mão de Obra</th>
                <th className="py-2.5">Total Geral</th>
                <th className="py-2.5 pr-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.map((os) => {
                const statusInfo = getStatusBadgeInfo(os.status);
                return (
                  <tr key={os.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="py-2.5 pl-4 font-bold text-blue-700 font-mono">
                      #{os.osNumber}
                    </td>
                    <td className="py-2.5 text-slate-500">
                      {formatDate(os.entryDate)}
                    </td>
                    <td className="py-2.5">
                      <p className="font-bold text-slate-800">{os.vehicle.carName}</p>
                      <span className="font-mono-plate text-[10px] text-slate-600 font-bold">
                        {formatPlate(os.vehicle.plate)}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-700">
                      <p className="font-medium">{os.client.name}</p>
                      {os.client.phone && (
                        <p className="text-[10px] text-slate-400">{formatPhone(os.client.phone)}</p>
                      )}
                    </td>
                    <td className="py-2.5">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusInfo.color}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotColor}`} />
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="py-2.5 font-semibold text-slate-700">
                      {formatCurrency(os.totalLabor)}
                    </td>
                    <td className="py-2.5 font-black text-slate-900">
                      {formatCurrency(os.totalAmount)}
                    </td>
                    <td className="py-2.5 pr-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onOpenWhatsApp(os)}
                          className="p-1.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                          title="Enviar WhatsApp"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onEditOS(os)}
                          className="p-1.5 rounded bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors"
                          title="Editar Ordem de Serviço"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
