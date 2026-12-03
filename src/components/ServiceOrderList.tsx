import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  FileSpreadsheet, 
  FileText, 
  PlusCircle, 
  Share2, 
  Edit3, 
  Trash2, 
  Copy, 
  Eye, 
  Calendar, 
  Car, 
  ChevronDown, 
  SlidersHorizontal,
  ArrowUpDown,
  Phone,
  Clock,
  CheckCircle2,
  AlertCircle,
  RotateCcw
} from 'lucide-react';
import { ServiceOrder, OSStatus, WorkshopSettings } from '../types';
import { formatCurrency, formatDate, formatPlate, formatPhone, getStatusBadgeInfo } from '../utils/formatters';
import { exportOrdersToExcel, exportOrdersListPDF, exportSingleOSToPDF } from '../utils/exportUtils';

interface ServiceOrderListProps {
  orders: ServiceOrder[];
  workshopSettings: WorkshopSettings;
  onNewOS: () => void;
  onEditOS: (order: ServiceOrder) => void;
  onOpenWhatsApp: (order: ServiceOrder) => void;
  onOpenClientView: (order: ServiceOrder) => void;
  onDuplicateOS: (order: ServiceOrder) => void;
  onDeleteOS: (orderId: string) => void;
  onUpdateStatus: (orderId: string, newStatus: OSStatus) => void;
}

export const ServiceOrderList: React.FC<ServiceOrderListProps> = ({
  orders,
  workshopSettings,
  onNewOS,
  onEditOS,
  onOpenWhatsApp,
  onOpenClientView,
  onDuplicateOS,
  onDeleteOS,
  onUpdateStatus,
}) => {
  // Advanced Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OSStatus | 'all'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc' | 'os_number_desc'>('os_number_desc');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Filtered & Sorted orders computation
  const filteredOrders = useMemo(() => {
    return orders.filter((os) => {
      // 1. Search query match
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchPlate = os.vehicle.plate?.toLowerCase().includes(q);
        const matchCar = os.vehicle.carName?.toLowerCase().includes(q);
        const matchModel = os.vehicle.model?.toLowerCase().includes(q);
        const matchClient = os.client.name?.toLowerCase().includes(q);
        const matchPhone = os.client.phone?.includes(q);
        const matchOS = String(os.osNumber).includes(q);
        const matchNotes = os.serviceNotes?.toLowerCase().includes(q);
        
        if (!matchPlate && !matchCar && !matchModel && !matchClient && !matchPhone && !matchOS && !matchNotes) {
          return false;
        }
      }

      // 2. Status match
      if (statusFilter !== 'all' && os.status !== statusFilter) {
        return false;
      }

      // 3. Date filter match
      if (dateFilter !== 'all') {
        const orderDate = new Date(os.entryDate).getTime();
        const now = new Date();
        now.setHours(0, 0, 0, 0);

        if (dateFilter === 'today') {
          const todayStr = new Date().toISOString().split('T')[0];
          if (os.entryDate !== todayStr) return false;
        } else if (dateFilter === 'week') {
          const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000).getTime();
          if (orderDate < sevenDaysAgo) return false;
        } else if (dateFilter === 'month') {
          const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000).getTime();
          if (orderDate < thirtyDaysAgo) return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'os_number_desc') {
        return b.osNumber - a.osNumber;
      }
      if (sortBy === 'date_desc') {
        return new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime();
      }
      if (sortBy === 'date_asc') {
        return new Date(a.entryDate).getTime() - new Date(b.entryDate).getTime();
      }
      if (sortBy === 'amount_desc') {
        return b.totalAmount - a.totalAmount;
      }
      if (sortBy === 'amount_asc') {
        return a.totalAmount - b.totalAmount;
      }
      return 0;
    });
  }, [orders, searchQuery, statusFilter, dateFilter, sortBy]);

  // Aggregate stats of current filtered result
  const filteredTotalAmount = filteredOrders.reduce((acc, o) => acc + (o.totalAmount || 0), 0);
  const filteredLaborAmount = filteredOrders.reduce((acc, o) => acc + (o.totalLabor || 0), 0);

  return (
    <div className="space-y-4 pb-8">
      {/* Header & Main Export Actions */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Car className="w-5 h-5 text-blue-600" />
            <span>Histórico & Ordens de Serviço</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Consulte cadastros antigos, edite dados, gere links de WhatsApp e exporte relatórios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportOrdersToExcel(filteredOrders)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 text-emerald-700 text-xs font-semibold transition-colors cursor-pointer"
            title="Exportar dados filtrados para arquivo Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>

          <button
            onClick={() => exportOrdersListPDF(filteredOrders, workshopSettings)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
            title="Exportar Relatório PDF da lista filtrada"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Relatório PDF</span>
          </button>

          <button
            onClick={onNewOS}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Lançar Nova O.S.</span>
          </button>
        </div>
      </div>

      {/* Advanced Search & Filtering Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 sm:p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          
          {/* Main Search Input */}
          <div className="md:col-span-6 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por placa, carro, modelo, cliente, telefone ou nº da O.S..."
              className="w-full bg-slate-50 border border-slate-200 rounded pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">📌 Todos os Status</option>
              <option value="pendente">⏳ Pendente / Orçamento</option>
              <option value="em_andamento">⚙️ Em Andamento</option>
              <option value="aguardando_pecas">📦 Aguardando Peças</option>
              <option value="concluido">✅ Concluído</option>
              <option value="entregue">🚗 Veículo Entregue</option>
              <option value="cancelado">❌ Cancelado</option>
            </select>
          </div>

          {/* Date Filter */}
          <div className="md:col-span-3">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">📅 Todo o Período</option>
              <option value="today">Hoje</option>
              <option value="week">Últimos 7 dias</option>
              <option value="month">Últimos 30 dias</option>
            </select>
          </div>
        </div>

        {/* Quick Filter Tags & Totals Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2 text-slate-500">
            <span>Resultados: <strong className="text-slate-800">{filteredOrders.length}</strong> ordens</span>
            {(searchQuery || statusFilter !== 'all' || dateFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setDateFilter('all');
                }}
                className="text-blue-600 hover:underline text-[11px] ml-1 font-semibold cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="text-slate-500">
              Mão de Obra: <strong className="text-blue-700">{formatCurrency(filteredLaborAmount)}</strong>
            </span>
            <span className="text-slate-500">
              Total Faturado: <strong className="text-emerald-700 font-bold">{formatCurrency(filteredTotalAmount)}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12 px-4">
            <Car className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">Nenhuma Ordem de Serviço encontrada</h3>
            <p className="text-xs text-slate-500 mt-0.5 max-w-sm mx-auto">
              Tente ajustar sua busca por placa, modelo ou status, ou clique no botão abaixo para lançar uma nova O.S.
            </p>
            <button
              onClick={onNewOS}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-blue-600 text-white font-bold text-xs shadow-xs hover:bg-blue-500 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Lançar Nova O.S.</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-2.5 pl-3">Nº O.S.</th>
                  <th className="py-2.5">Data Entrada</th>
                  <th className="py-2.5">Veículo / Placa</th>
                  <th className="py-2.5">Cliente</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5">Mão de Obra</th>
                  <th className="py-2.5">Total Geral</th>
                  <th className="py-2.5 pr-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((os) => {
                  const statusInfo = getStatusBadgeInfo(os.status);
                  return (
                    <tr key={os.id} className="hover:bg-slate-50/80 transition-colors group">
                      {/* O.S. Number */}
                      <td className="py-2.5 pl-3">
                        <span className="font-bold text-blue-700 font-mono text-xs">
                          #{os.osNumber}
                        </span>
                      </td>

                      {/* Entry Date */}
                      <td className="py-2.5 text-slate-700">
                        <p className="font-medium">{formatDate(os.entryDate)}</p>
                        {os.expectedDeliveryDate && (
                          <p className="text-[10px] text-slate-400">
                            Prev: {formatDate(os.expectedDeliveryDate)}
                          </p>
                        )}
                      </td>

                      {/* Vehicle & Plate */}
                      <td className="py-2.5">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900 text-xs">
                            {os.vehicle.carName}
                          </p>
                          <div className="flex items-center gap-1.5 pt-0.5">
                            <span className="font-mono-plate text-[10px] bg-slate-100 border border-slate-300 px-1.5 py-0.2 rounded text-slate-900 font-bold">
                              {formatPlate(os.vehicle.plate)}
                            </span>
                            {os.vehicle.km ? (
                              <span className="text-[10px] text-slate-400">
                                {os.vehicle.km} km
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </td>

                      {/* Client */}
                      <td className="py-2.5 text-slate-700">
                        <p className="font-semibold text-slate-900">{os.client.name}</p>
                        {os.client.phone && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                            <Phone className="w-2.5 h-2.5 text-emerald-600" />
                            <span>{formatPhone(os.client.phone)}</span>
                          </div>
                        )}
                      </td>

                      {/* Status Selector */}
                      <td className="py-2.5">
                        <select
                          value={os.status}
                          onChange={(e) => onUpdateStatus(os.id, e.target.value as OSStatus)}
                          className={`text-[11px] font-semibold rounded px-2 py-0.5 border focus:outline-none cursor-pointer ${statusInfo.color}`}
                        >
                          <option value="pendente">⏳ Pendente</option>
                          <option value="em_andamento">⚙️ Em Andamento</option>
                          <option value="aguardando_pecas">📦 Aguardando Peças</option>
                          <option value="concluido">✅ Concluído</option>
                          <option value="entregue">🚗 Entregue</option>
                          <option value="cancelado">❌ Cancelada</option>
                        </select>
                      </td>

                      {/* Labor Total */}
                      <td className="py-2.5 font-bold text-blue-700">
                        {formatCurrency(os.totalLabor)}
                      </td>

                      {/* Grand Total */}
                      <td className="py-2.5 font-bold text-slate-900 text-xs">
                        {formatCurrency(os.totalAmount)}
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 pr-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* WhatsApp */}
                          <button
                            onClick={() => onOpenWhatsApp(os)}
                            className="p-1.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors border border-emerald-200 cursor-pointer"
                            title="Compartilhar no WhatsApp"
                          >
                            <Share2 className="w-3 h-3" />
                          </button>

                          {/* Client View Modal */}
                          <button
                            onClick={() => onOpenClientView(os)}
                            className="p-1.5 rounded bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors border border-slate-200 cursor-pointer"
                            title="Visualizar Recibo Online do Cliente"
                          >
                            <Eye className="w-3 h-3" />
                          </button>

                          {/* Single PDF */}
                          <button
                            onClick={() => exportSingleOSToPDF(os, workshopSettings)}
                            className="p-1.5 rounded bg-slate-50 hover:bg-slate-100 text-rose-700 transition-colors border border-slate-200 cursor-pointer"
                            title="Exportar PDF da O.S."
                          >
                            <FileText className="w-3 h-3" />
                          </button>

                          {/* Edit Full Order */}
                          <button
                            onClick={() => onEditOS(os)}
                            className="p-1.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 transition-colors border border-blue-200 font-bold cursor-pointer"
                            title="Editar Cadastro da O.S."
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>

                          {/* Duplicate */}
                          <button
                            onClick={() => onDuplicateOS(os)}
                            className="p-1.5 rounded bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors border border-slate-200 cursor-pointer"
                            title="Duplicar esta O.S."
                          >
                            <Copy className="w-3 h-3" />
                          </button>

                          {/* Delete with Confirmation */}
                          {deleteConfirmId === os.id ? (
                            <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded p-0.5">
                              <button
                                onClick={() => {
                                  onDeleteOS(os.id);
                                  setDeleteConfirmId(null);
                                }}
                                className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-bold text-[10px] cursor-pointer"
                              >
                                Confirmar
                              </button>
                              <button
                                onClick={() => setDeleteConfirmId(null)}
                                className="px-1 py-0.5 text-slate-500 hover:text-slate-800 text-[10px] cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeleteConfirmId(os.id)}
                              className="p-1.5 rounded bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors border border-slate-200 cursor-pointer"
                              title="Excluir O.S."
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
