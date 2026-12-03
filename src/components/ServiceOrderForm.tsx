import React, { useState, useEffect, useRef } from 'react';
import { 
  Car, 
  User, 
  Calendar, 
  Clock, 
  Wrench, 
  Plus, 
  Trash2, 
  Save, 
  Share2, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  DollarSign, 
  ExternalLink,
  Sparkles,
  CheckCircle2,
  ChevronDown
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ServiceOrder, LaborItem, OSStatus, WorkshopSettings } from '../types';
import { COMMON_SERVICES, CAR_MODELS_PRESETS } from '../data/initialData';
import { formatCurrency, formatPlate } from '../utils/formatters';
import { exportSingleOSToPDF } from '../utils/exportUtils';
import { SmartAutocompleteInput } from './SmartAutocompleteInput';
import { learnSuggestion } from '../utils/suggestionStore';


interface ServiceOrderFormProps {
  initialOrder?: ServiceOrder | null;
  onSave: (order: ServiceOrder) => void;
  onOpenWhatsAppModal: (order: ServiceOrder) => void;
  onOpenClientView: (order: ServiceOrder) => void;
  workshopSettings: WorkshopSettings;
  nextOSNumber: number;
}

export const ServiceOrderForm: React.FC<ServiceOrderFormProps> = ({
  initialOrder,
  onSave,
  onOpenWhatsAppModal,
  onOpenClientView,
  workshopSettings,
  nextOSNumber,
}) => {
  // Main form state
  const [id, setId] = useState<string>(initialOrder?.id || `os-${Date.now()}`);
  const [osNumber, setOsNumber] = useState<number>(initialOrder?.osNumber || nextOSNumber);
  const [status, setStatus] = useState<OSStatus>(initialOrder?.status || 'pendente');
  const [entryDate, setEntryDate] = useState<string>(
    initialOrder?.entryDate || new Date().toISOString().split('T')[0]
  );
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<string>(
    initialOrder?.expectedDeliveryDate || ''
  );

  // Client info (simplified - no mandatory phone)
  const [clientName, setClientName] = useState(initialOrder?.client.name || '');
  const [clientDocument, setClientDocument] = useState(initialOrder?.client.document || '');

  // Vehicle info (simplified to Vehicle/Model, Plate, KM)
  const [carName, setCarName] = useState(
    initialOrder?.vehicle.carName 
      ? `${initialOrder.vehicle.carName}${initialOrder.vehicle.model ? ` ${initialOrder.vehicle.model}` : ''}`
      : ''
  );
  const [plate, setPlate] = useState(initialOrder?.vehicle.plate || '');
  const [km, setKm] = useState<string | number>(initialOrder?.vehicle.km ?? '');

  // Service details & Notes
  const [serviceNotes, setServiceNotes] = useState(initialOrder?.serviceNotes || '');
  const [mechanicResponsible, setMechanicResponsible] = useState(
    initialOrder?.mechanicResponsible || 'Marcos Silva'
  );

  // Labor items list (Mão de Obra)
  const [laborItems, setLaborItems] = useState<LaborItem[]>(
    initialOrder?.laborItems && initialOrder.laborItems.length > 0
      ? initialOrder.laborItems
      : [
          { id: 'l1', description: 'Revisão Geral e Diagnóstico', mechanic: 'Marcos Silva', price: 150 },
        ]
  );

  // Discount and payment
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>(
    initialOrder?.discountType || 'fixed'
  );
  const [discountValue, setDiscountValue] = useState<number>(
    initialOrder?.discountValue || 0
  );
  const [paymentMethod, setPaymentMethod] = useState<ServiceOrder['paymentMethod']>(
    initialOrder?.paymentMethod || 'pix'
  );

  // Auto-save state tracker
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [lastSavedTime, setLastSavedTime] = useState<string>(
    new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  
  // Quick car selector dropdown
  const [showCarSuggestions, setShowCarSuggestions] = useState(false);

  // Re-sync if initialOrder changes
  useEffect(() => {
    if (initialOrder) {
      setId(initialOrder.id);
      setOsNumber(initialOrder.osNumber);
      setStatus(initialOrder.status);
      setEntryDate(initialOrder.entryDate);
      setExpectedDeliveryDate(initialOrder.expectedDeliveryDate || '');
      setClientName(initialOrder.client.name);
      setClientDocument(initialOrder.client.document || '');
      setCarName(
        initialOrder.vehicle.carName
          ? `${initialOrder.vehicle.carName}${initialOrder.vehicle.model ? ` ${initialOrder.vehicle.model}` : ''}`
          : ''
      );
      setPlate(initialOrder.vehicle.plate || '');
      setKm(initialOrder.vehicle.km ?? '');
      setServiceNotes(initialOrder.serviceNotes || '');
      setMechanicResponsible(initialOrder.mechanicResponsible || 'Marcos Silva');
      setLaborItems(initialOrder.laborItems || []);
      setDiscountType(initialOrder.discountType || 'fixed');
      setDiscountValue(initialOrder.discountValue || 0);
      setPaymentMethod(initialOrder.paymentMethod || 'pix');
      setSaveStatus('saved');
    }
  }, [initialOrder]);

  // Calculations (Mão de Obra Only)
  const totalLabor = laborItems.reduce((acc, item) => acc + (Number(item.price) || 0), 0);
  
  let calculatedDiscount = 0;
  if (discountType === 'percent') {
    calculatedDiscount = (totalLabor * (Number(discountValue) || 0)) / 100;
  } else {
    calculatedDiscount = Number(discountValue) || 0;
  }
  calculatedDiscount = Math.min(calculatedDiscount, totalLabor);
  const grandTotal = Math.max(0, totalLabor - calculatedDiscount);

  // Build current ServiceOrder object
  const buildCurrentOrder = (customStatus?: OSStatus): ServiceOrder => {
    return {
      id,
      osNumber,
      createdAt: initialOrder?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      entryDate,
      expectedDeliveryDate: expectedDeliveryDate || undefined,
      status: customStatus || status,
      client: {
        name: clientName || 'Cliente Balcão',
        phone: initialOrder?.client.phone || '',
        document: clientDocument || undefined,
      },
      vehicle: {
        carName: carName || 'Veículo',
        plate: plate ? formatPlate(plate) : 'SEM-PLACA',
        km: km || 0,
      },
      serviceNotes,
      mechanicResponsible,
      laborItems,
      parts: [],
      totalLabor,
      totalParts: 0,
      discountType,
      discountValue: Number(discountValue) || 0,
      calculatedDiscount,
      totalAmount: grandTotal,
      paymentMethod,
    };
  };

  // Auto-learning function for suggestions
  const triggerAutoLearn = (order: ServiceOrder) => {
    if (order.client.name && order.client.name !== 'Cliente Balcão') {
      learnSuggestion('clients', order.client.name, {
        secondaryText: order.client.phone || order.client.document,
      });
    }
    if (order.vehicle.carName && order.vehicle.carName !== 'Veículo') {
      learnSuggestion('vehicles', order.vehicle.carName, {
        secondaryText: order.vehicle.plate && order.vehicle.plate !== 'SEM-PLACA' ? order.vehicle.plate : undefined,
      });
    }
    if (order.mechanicResponsible) {
      learnSuggestion('mechanics', order.mechanicResponsible);
    }
    if (order.laborItems) {
      order.laborItems.forEach((item) => {
        if (item.description && item.description.trim()) {
          learnSuggestion('services', item.description.trim(), {
            extraValue: item.price > 0 ? item.price : undefined,
          });
        }
      });
    }
  };

  // Debounced auto-save effect
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    setSaveStatus('saving');
    const timer = setTimeout(() => {
      const current = buildCurrentOrder();
      triggerAutoLearn(current);
      onSave(current);
      setSaveStatus('saved');
      setLastSavedTime(
        new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 400);

    return () => clearTimeout(timer);
  }, [
    carName,
    plate,
    km,
    clientName,
    clientDocument,
    entryDate,
    expectedDeliveryDate,
    status,
    serviceNotes,
    mechanicResponsible,
    laborItems,
    discountType,
    discountValue,
    paymentMethod,
  ]);

  // Handlers for Labor
  const addLaborItem = () => {
    const newItem: LaborItem = {
      id: `l-${Date.now()}`,
      description: '',
      mechanic: mechanicResponsible,
      price: 0,
    };
    setLaborItems([...laborItems, newItem]);
  };

  const updateLaborItem = (itemId: string, field: keyof LaborItem, val: any) => {
    setLaborItems(
      laborItems.map((item) => (item.id === itemId ? { ...item, [field]: val } : item))
    );
  };

  const removeLaborItem = (itemId: string) => {
    setLaborItems(laborItems.filter((item) => item.id !== itemId));
  };

  const addPresetLabor = (service: { description: string; price: number; mechanic?: string }) => {
    const newItem: LaborItem = {
      id: `l-${Date.now()}`,
      description: service.description,
      mechanic: service.mechanic || mechanicResponsible,
      price: service.price,
    };
    setLaborItems([...laborItems, newItem]);
  };

  // Conclude work order action
  const handleConcludeOS = () => {
    setStatus('concluido');
    const updated = buildCurrentOrder('concluido');
    triggerAutoLearn(updated);
    onSave(updated);
    
    // Trigger celebratory confetti
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.6 },
    });

    onOpenWhatsAppModal(updated);
  };


  const handleShareWhatsApp = () => {
    const current = buildCurrentOrder();
    onOpenWhatsAppModal(current);
  };

  const handleExportPDF = () => {
    const current = buildCurrentOrder();
    exportSingleOSToPDF(current, workshopSettings);
  };

  const handleClientView = () => {
    const current = buildCurrentOrder();
    onOpenClientView(current);
  };

  return (
    <div className="space-y-3.5 pb-8">
      {/* Top Bar with OS Header, Status & Live Auto-Save Status */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-black text-sm sm:text-base">
            #{osNumber}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                {initialOrder ? `Editar O.S. #${osNumber}` : `Nova Ordem de Serviço #${osNumber}`}
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              {carName ? `${carName} • ${formatPlate(plate)}` : 'Preencha o veículo, cliente e serviços de mão de obra'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Real-Time Auto-Save Indicator */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-50 border border-slate-200 text-xs">
            {saveStatus === 'saving' ? (
              <>
                <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-blue-600 font-medium">Salvando...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-slate-500">
                  Salvo às <strong className="text-slate-800">{lastSavedTime}</strong>
                </span>
              </>
            )}
          </div>

          {/* Status Dropdown */}
          <div className="relative">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OSStatus)}
              className="appearance-none bg-slate-50 border border-slate-200 hover:border-slate-300 rounded px-2.5 py-1.5 pr-7 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="pendente">⏳ Pendente / Orçamento</option>
              <option value="em_andamento">⚙️ Em Andamento</option>
              <option value="concluido">✅ Concluído</option>
              <option value="entregue">🚗 Veículo Entregue</option>
              <option value="cancelado">❌ Cancelado</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* WhatsApp Direct Action */}
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
            title="Enviar Orçamento ou Status no WhatsApp"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </button>

          {/* PDF Direct Action */}
          <button
            type="button"
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors cursor-pointer"
            title="Baixar PDF da Ordem de Serviço"
          >
            <FileText className="w-3.5 h-3.5 text-rose-600" />
            <span className="hidden sm:inline">PDF</span>
          </button>
        </div>
      </div>

      {/* Grid: Section 1 (Simplified Vehicle & Client) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        
        {/* Veículo Simplificado */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-900 font-bold text-xs sm:text-sm">
              <Car className="w-4 h-4 text-blue-600" />
              <span>1. Cadastro Simples do Veículo</span>
            </div>
            <span className="text-[10px] uppercase font-bold text-slate-400">Veículo & Placa</span>
          </div>

          {/* Nome / Modelo do Carro */}
          <div>
            <SmartAutocompleteInput
              category="vehicles"
              label="Veículo / Modelo"
              required
              value={carName}
              onChange={(val) => setCarName(val)}
              onSelectSuggestion={(sug) => {
                setCarName(sug.text);
                if (sug.secondaryText && !plate) {
                  setPlate(sug.secondaryText);
                }
              }}
              placeholder="Ex: Civic 2.0, Gol 1.6, Onix Turbo, Hilux..."
              inputClassName="text-xs"
            />
          </div>

          {/* Placa e Quilometragem em linha compacta */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Placa <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                maxLength={8}
                value={plate}
                onChange={(e) => setPlate(e.target.value.toUpperCase())}
                placeholder="BRA2E19 ou ABC-1234"
                className="w-full font-mono-plate bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 rounded px-2.5 py-1.5 text-xs text-slate-900 font-bold tracking-wider uppercase text-center"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quilometragem (KM)
              </label>
              <input
                type="number"
                value={km}
                onChange={(e) => setKm(e.target.value)}
                placeholder="Ex: 48500"
                className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Cliente & Prazos */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-900 font-bold text-xs sm:text-sm">
              <User className="w-4 h-4 text-blue-600" />
              <span>2. Dados do Cliente & Prazos</span>
            </div>
            <span className="text-[10px] uppercase font-bold text-slate-400">Cliente & Datas</span>
          </div>

          <div>
            <SmartAutocompleteInput
              category="clients"
              label="Nome do Cliente"
              required
              value={clientName}
              onChange={(val) => setClientName(val)}
              onSelectSuggestion={(sug) => {
                setClientName(sug.text);
                if (sug.secondaryText && !clientDocument) {
                  setClientDocument(sug.secondaryText);
                }
              }}
              placeholder="Nome do cliente ou proprietário"
              inputClassName="text-xs"
            />
          </div>


          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Data Entrada <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Previsão Entrega
              </label>
              <input
                type="date"
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Observações de Serviço / Queixa do Cliente */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 shadow-sm space-y-2">
        <div className="flex items-center justify-between pb-1">
          <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-blue-600" />
            <span>3. Observações / Queixa do Cliente & Diagnóstico</span>
          </label>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-400">Mecânico:</span>
            <SmartAutocompleteInput
              category="mechanics"
              value={mechanicResponsible}
              onChange={(val) => setMechanicResponsible(val)}
              placeholder="Mecânico responsável"
              inputClassName="py-0.5 text-[11px] font-medium"
              className="w-48"
            />
          </div>
        </div>
        <textarea
          rows={2}
          value={serviceNotes}
          onChange={(e) => setServiceNotes(e.target.value)}
          placeholder="Descreva o relato do cliente, diagnóstico realizado, serviços recomendados..."
          className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 leading-relaxed"
        />
      </div>

      {/* Seção 4: MÃO DE OBRA & SERVIÇOS (Apenas Mão de Obra) */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2.5 border-b border-slate-200 gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-slate-900 font-bold text-xs sm:text-sm">
              <Wrench className="w-4 h-4 text-blue-600" />
              <span>4. Mão de Obra & Serviços Executados</span>
            </div>
            <p className="text-[11px] text-slate-500">Lançamento dos serviços e valores de mão de obra</p>
          </div>

          {/* Totalizador Mão de Obra */}
          <div className="text-left sm:text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400">Total Mão de Obra</span>
            <p className="text-base sm:text-lg font-black text-blue-700">
              {formatCurrency(totalLabor)}
            </p>
          </div>
        </div>

        {/* Quick Preset Buttons for Labor */}
        <div className="pt-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-blue-600" />
            <span>Serviços Rápidos (clique para adicionar):</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {COMMON_SERVICES.slice(0, 8).map((srv, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => addPresetLabor(srv)}
                className="text-[11px] bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 px-2.5 py-1 rounded transition-all cursor-pointer font-medium"
              >
                + {srv.description.split('(')[0].slice(0, 26)}... ({formatCurrency(srv.price)})
              </button>
            ))}
          </div>
        </div>

        {/* Labor Items Table / List */}
        <div className="space-y-2 mt-3">
          {laborItems.length === 0 ? (
            <div className="text-center py-5 border border-dashed border-slate-200 rounded-md">
              <Wrench className="w-6 h-6 text-slate-300 mx-auto mb-1" />
              <p className="text-xs text-slate-400">Nenhum serviço de mão de obra adicionado.</p>
            </div>
          ) : (
            laborItems.map((item, index) => (
              <div 
                key={item.id} 
                className="flex items-center gap-2 bg-slate-50 p-2 rounded-md border border-slate-200 hover:border-slate-300 transition-colors"
              >
                <span className="text-xs font-bold text-slate-400 w-5 text-center">
                  {index + 1}.
                </span>
                <div className="flex-1">
                  <SmartAutocompleteInput
                    category="services"
                    value={item.description}
                    onChange={(val) => updateLaborItem(item.id, 'description', val)}
                    onSelectSuggestion={(sug) => {
                      updateLaborItem(item.id, 'description', sug.text);
                      if (sug.extraValue !== undefined && sug.extraValue > 0 && (!item.price || item.price === 0)) {
                        updateLaborItem(item.id, 'price', sug.extraValue);
                      }
                    }}
                    placeholder="Descrição do serviço executado (ex: Troca de Óleo e Filtros, Alinhamento...)"
                    inputClassName="border-0 bg-transparent text-xs font-medium focus:bg-white"
                  />
                </div>
                <div className="flex items-center gap-1 w-28 bg-white border border-slate-200 rounded px-2 py-1">
                  <span className="text-[10px] text-slate-400 font-semibold">R$</span>
                  <input
                    type="number"
                    step="any"
                    value={item.price || ''}
                    onChange={(e) => updateLaborItem(item.id, 'price', parseFloat(e.target.value) || 0)}
                    placeholder="0,00"
                    className="w-full bg-transparent border-0 text-xs font-bold text-slate-900 text-right focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeLaborItem(item.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-200 transition-colors cursor-pointer"
                  title="Remover serviço"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>


        <button
          type="button"
          onClick={addLaborItem}
          className="w-full mt-2 flex items-center justify-center gap-1.5 py-2 rounded-md bg-slate-50 hover:bg-slate-100 border border-dashed border-blue-300 text-blue-700 font-bold text-xs transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Adicionar Linha de Mão de Obra</span>
        </button>
      </div>

      {/* Seção 5: Condições de Pagamento, Descontos & Total Geral */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          
          {/* Opções de Pagamento & Desconto */}
          <div className="lg:col-span-7 space-y-3 border-b lg:border-b-0 lg:border-r border-slate-200 lg:pr-5 pb-4 lg:pb-0">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              <span>Condições de Pagamento & Descontos</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Desconto */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Desconto
                </label>
                <div className="flex gap-1.5">
                  <div className="relative flex-1">
                    <input
                      type="number"
                      value={discountValue || ''}
                      onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="flex rounded bg-slate-100 border border-slate-200 p-0.5">
                    <button
                      type="button"
                      onClick={() => setDiscountType('fixed')}
                      className={`px-2 py-0.5 text-xs font-bold rounded transition-all cursor-pointer ${
                        discountType === 'fixed'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      R$
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountType('percent')}
                      className={`px-2 py-0.5 text-xs font-bold rounded transition-all cursor-pointer ${
                        discountType === 'percent'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      %
                    </button>
                  </div>
                </div>
              </div>

              {/* Forma de Pagamento */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Forma de Pagamento
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="pix">⚡ PIX (À vista)</option>
                  <option value="cartao_credito">💳 Cartão de Crédito</option>
                  <option value="cartao_debito">💳 Cartão de Débito</option>
                  <option value="dinheiro">💵 Dinheiro</option>
                  <option value="boleto">📄 Boleto Bancário</option>
                  <option value="a_prazo">📅 A Prazo (Faturado)</option>
                  <option value="outro">Outro / A Combinar</option>
                </select>
              </div>
            </div>

            {/* Informações da chave PIX da oficina */}
            {workshopSettings.pixKey && (
              <div className="p-2.5 rounded bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-700">Chave PIX da Oficina ({workshopSettings.pixKeyType}): </span>
                  <span className="font-mono text-blue-700 font-bold">{workshopSettings.pixKey}</span>
                </div>
                <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded font-semibold">Ativa</span>
              </div>
            )}
          </div>

          {/* Resumo Final & Total Geral */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal Mão de Obra:</span>
                <span className="font-semibold text-slate-900">{formatCurrency(totalLabor)}</span>
              </div>
              {calculatedDiscount > 0 && (
                <div className="flex justify-between text-rose-600 font-semibold">
                  <span>Desconto Concedido:</span>
                  <span>-{formatCurrency(calculatedDiscount)}</span>
                </div>
              )}
            </div>

            {/* Big Total Box */}
            <div className="bg-[#0f172a] text-white rounded-lg p-3.5 text-center shadow-md">
              <span className="text-[10px] uppercase font-bold tracking-wider text-blue-400">
                VALOR TOTAL DA ORDEM DE SERVIÇO
              </span>
              <div className="text-2xl font-black text-white mt-0.5">
                {formatCurrency(grandTotal)}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {laborItems.length} serviço{laborItems.length === 1 ? '' : 's'} de mão de obra
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Bottom Actions Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClientView}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
            <span>Ver Recibo Digital</span>
          </button>

          <button
            type="button"
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-rose-600" />
            <span>Gerar PDF / Imprimir</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="flex items-center gap-1.5 px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Enviar no WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handleConcludeOS}
            className="flex items-center gap-1.5 px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm transition-all cursor-pointer active:scale-95"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Concluir Ordem de Serviço</span>
          </button>
        </div>
      </div>
    </div>
  );
};
