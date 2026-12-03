import React, { useState } from 'react';
import { 
  X, 
  Printer, 
  Download, 
  Share2, 
  CheckCircle2, 
  Wrench, 
  Package, 
  Car, 
  Calendar, 
  Phone, 
  Copy, 
  Check,
  ShieldCheck,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { ServiceOrder, WorkshopSettings } from '../types';
import { formatCurrency, formatDate, formatPlate, formatPhone, getStatusBadgeInfo, cleanPhoneForWhatsApp } from '../utils/formatters';
import { exportSingleOSToPDF } from '../utils/exportUtils';

interface ClientPublicViewModalProps {
  order: ServiceOrder | null;
  workshopSettings: WorkshopSettings;
  isOpen: boolean;
  onClose: () => void;
}

export const ClientPublicViewModal: React.FC<ClientPublicViewModalProps> = ({
  order,
  workshopSettings,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !order) return null;

  const [copiedPix, setCopiedPix] = useState(false);
  const statusInfo = getStatusBadgeInfo(order.status);

  const handleCopyPix = async () => {
    if (workshopSettings.pixKey) {
      await navigator.clipboard.writeText(workshopSettings.pixKey);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleApproveViaWhatsApp = () => {
    const workshopPhone = cleanPhoneForWhatsApp(workshopSettings.whatsapp || workshopSettings.phone);
    const msg = encodeURIComponent(
      `Olá, sou *${order.client.name}* e *APROVO O ORÇAMENTO* da Ordem de Serviço *#${order.osNumber}* do veículo *${order.vehicle.carName} (${formatPlate(order.vehicle.plate)})* no valor total de *${formatCurrency(order.totalAmount)}*. Podem iniciar o serviço!`
    );
    window.open(`https://wa.me/${workshopPhone}?text=${msg}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-3xl max-h-[92vh] flex flex-col shadow-xl overflow-hidden my-auto">
        
        {/* Modal Top Bar (no-print) */}
        <div className="no-print px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Recibo / Orçamento Digital</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => exportSingleOSToPDF(order, workshopSettings)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white hover:bg-slate-100 border border-slate-200 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar PDF</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir</span>
            </button>

            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-200 transition-colors ml-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable & Scrollable Digital Invoice Sheet */}
        <div className="p-6 sm:p-7 overflow-y-auto space-y-5 bg-white text-slate-900">
          
          {/* Header Card with Workshop Info */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-blue-600" />
                <h1 className="text-base sm:text-lg font-bold text-slate-900">
                  {workshopSettings.tradeName || workshopSettings.name}
                </h1>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                CNPJ: {workshopSettings.cnpj} • Tel: {workshopSettings.phone}
              </p>
              <p className="text-xs text-slate-500">
                {workshopSettings.address} • {workshopSettings.city}/{workshopSettings.state}
              </p>
            </div>

            <div className="text-left sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200">
              <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wide block">
                ORDEM DE SERVIÇO
              </span>
              <span className="text-xl font-black text-slate-900 font-mono">
                #{order.osNumber}
              </span>
              <div className="mt-0.5">
                <span className={`inline-flex text-[10px] font-bold px-2 py-0.5 rounded border ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              </div>
            </div>
          </div>

          {/* Grid: Client & Vehicle Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            
            {/* Client Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1 text-xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 pb-1 border-b border-slate-200">
                Dados do Cliente
              </div>
              <p className="text-xs font-bold text-slate-900">{order.client.name}</p>
              {order.client.phone && (
                <p className="text-slate-600">WhatsApp / Tel: <strong className="text-slate-900">{formatPhone(order.client.phone)}</strong></p>
              )}
              {order.client.document && (
                <p className="text-slate-600">CPF/CNPJ: <strong className="text-slate-900">{order.client.document}</strong></p>
              )}
              <p className="text-slate-600">Data de Entrada: <strong className="text-slate-900">{formatDate(order.entryDate)}</strong></p>
            </div>

            {/* Vehicle Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1 text-xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 pb-1 border-b border-slate-200">
                Dados do Veículo
              </div>
              <p className="text-xs font-bold text-slate-900">{order.vehicle.carName}</p>
              <div className="flex items-center gap-2 pt-0.5">
                <span className="font-mono-plate text-xs bg-slate-900 text-amber-300 px-1.5 py-0.5 rounded font-bold">
                  {formatPlate(order.vehicle.plate)}
                </span>
                {order.vehicle.km ? (
                  <span className="text-slate-700">
                    {order.vehicle.km} km
                  </span>
                ) : null}
              </div>
              <p className="text-slate-600 pt-0.5">
                Mecânico: <strong className="text-slate-900">{order.mechanicResponsible || 'Equipe Técnica'}</strong>
              </p>
            </div>
          </div>

          {/* Observations */}
          {order.serviceNotes && (
            <div className="bg-blue-50/50 border border-blue-200 rounded-lg p-3 text-xs">
              <span className="font-bold text-blue-900 block mb-0.5">
                Observações de Serviço:
              </span>
              <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                {order.serviceNotes}
              </p>
            </div>
          )}

          {/* Labor Section */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-blue-600" />
                <span>Mão de Obra & Serviços Executados</span>
              </h3>
              <span className="text-xs font-bold text-blue-700">
                Total Mão de Obra: {formatCurrency(order.totalLabor)}
              </span>
            </div>

            {!order.laborItems || order.laborItems.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-1">Nenhum serviço lançado.</p>
            ) : (
              <div className="space-y-1">
                {order.laborItems.map((item, idx) => (
                  <div key={item.id || idx} className="flex justify-between text-xs py-1.5 px-2.5 rounded bg-slate-50 border border-slate-100">
                    <span className="text-slate-800 font-medium">{idx + 1}. {item.description}</span>
                    <span className="font-bold text-slate-900">{formatCurrency(item.price)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Financial Totals & PIX */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              
              {/* PIX Box */}
              {workshopSettings.pixKey && (
                <div className="flex-1 bg-white border border-slate-200 rounded p-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-700 flex items-center gap-1">
                      <span>Pague com PIX</span>
                    </span>
                    <button
                      onClick={handleCopyPix}
                      className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      {copiedPix ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedPix ? 'Copiado!' : 'Copiar Chave'}</span>
                    </button>
                  </div>
                  <p className="font-mono text-slate-900 bg-slate-50 px-2 py-0.5 rounded text-[11px] border border-slate-200 truncate">
                    {workshopSettings.pixKey}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Favorecido: {workshopSettings.name}
                  </p>
                </div>
              )}

              {/* Totals Summary */}
              <div className="sm:w-64 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Mão de Obra:</span>
                  <span className="text-slate-900 font-medium">{formatCurrency(order.totalLabor)}</span>
                </div>
                {order.calculatedDiscount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Desconto:</span>
                    <span>-{formatCurrency(order.calculatedDiscount)}</span>
                  </div>
                )}
                <div className="pt-1.5 border-t border-slate-200 flex justify-between items-baseline">
                  <span className="text-xs font-bold text-slate-900">TOTAL GERAL:</span>
                  <span className="text-lg font-black text-emerald-700">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Warranty Terms */}
          <div className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-200 pt-2.5">
            <p className="font-bold text-slate-600 mb-0.5">Termos de Garantia & Condições:</p>
            <p>{workshopSettings.termsAndConditions}</p>
          </div>
        </div>

        {/* Client Bottom Actions (no-print) */}
        <div className="no-print px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-xs text-slate-600">
            Deseja aprovar este orçamento agora?
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded text-slate-600 hover:text-slate-900 text-xs font-semibold cursor-pointer"
            >
              Fechar
            </button>

            <button
              onClick={handleApproveViaWhatsApp}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Aprovar Orçamento no WhatsApp</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
