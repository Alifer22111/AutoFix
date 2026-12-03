import React, { useState, useEffect } from 'react';
import { 
  X, 
  Send, 
  Copy, 
  Check, 
  MessageSquare, 
  Phone, 
  ExternalLink, 
  Sparkles,
  Car,
  QrCode
} from 'lucide-react';
import { ServiceOrder, WorkshopSettings } from '../types';
import { generateWhatsAppMessage, cleanPhoneForWhatsApp, formatPhone } from '../utils/formatters';

interface WhatsAppShareModalProps {
  order: ServiceOrder | null;
  workshopSettings: WorkshopSettings;
  isOpen: boolean;
  onClose: () => void;
}

export const WhatsAppShareModal: React.FC<WhatsAppShareModalProps> = ({
  order,
  workshopSettings,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !order) return null;

  const [messageType, setMessageType] = useState<'orcamento' | 'conclusao' | 'cobranca'>('orcamento');
  const [customPhone, setCustomPhone] = useState(order.client.phone || '');
  const [messageText, setMessageText] = useState('');
  const [copiedText, setCopiedText] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Re-generate message whenever order or type changes
  useEffect(() => {
    if (order) {
      const generated = generateWhatsAppMessage(order, workshopSettings, messageType);
      setMessageText(generated);
      setCustomPhone(order.client.phone || '');
    }
  }, [order, messageType, workshopSettings]);

  const publicLink = `${window.location.origin}/?view_os=${order.id}`;

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleSendWhatsApp = () => {
    const rawDigits = cleanPhoneForWhatsApp(customPhone);
    const encoded = encodeURIComponent(messageText);
    const url = rawDigits
      ? `https://wa.me/${rawDigits}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
        
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>Envio de Orçamento & O.S. via WhatsApp</span>
              </h2>
              <p className="text-xs text-slate-500">
                O.S. #{order.osNumber} • {order.vehicle.carName} • {order.client.name}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          
          {/* Template Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Escolha o Tipo de Mensagem:
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMessageType('orcamento')}
                className={`py-2 px-2.5 rounded border text-xs font-bold transition-all text-center cursor-pointer ${
                  messageType === 'orcamento'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                🛠️ Orçamento
              </button>

              <button
                type="button"
                onClick={() => setMessageType('conclusao')}
                className={`py-2 px-2.5 rounded border text-xs font-bold transition-all text-center cursor-pointer ${
                  messageType === 'conclusao'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                ✅ Conclusão / Pronto
              </button>

              <button
                type="button"
                onClick={() => setMessageType('cobranca')}
                className={`py-2 px-2.5 rounded border text-xs font-bold transition-all text-center cursor-pointer ${
                  messageType === 'cobranca'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                💳 Cobrança & PIX
              </button>
            </div>
          </div>

          {/* Recipient Phone Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WhatsApp do Destinatário (Cliente)
            </label>
            <div className="relative">
              <Phone className="w-3.5 h-3.5 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={customPhone}
                onChange={(e) => setCustomPhone(e.target.value)}
                placeholder="Ex: (11) 98765-4321"
                className="w-full bg-slate-50 border border-slate-200 rounded pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Interactive Live WhatsApp Chat Preview */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <span>Pré-Visualização do WhatsApp</span>
                <span className="text-[10px] text-slate-400">(Como o cliente vai receber)</span>
              </label>

              <button
                onClick={handleCopyLink}
                className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
              >
                {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedLink ? 'Link Copiado!' : 'Copiar Link do Cliente'}</span>
              </button>
            </div>

            {/* Simulated WhatsApp Chat Bubble */}
            <div className="bg-[#e5ddd5] border border-slate-200 rounded-lg p-3 relative overflow-hidden">
              <div className="bg-[#dcf8c6] text-slate-800 rounded-lg rounded-tl-none p-3 text-xs font-sans whitespace-pre-wrap leading-relaxed shadow-xs border border-[#c2e4a8]">
                {messageText}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={handleCopyText}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedText ? 'Mensagem Copiada!' : 'Copiar Texto'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded text-slate-600 hover:text-slate-900 text-xs font-semibold transition-colors cursor-pointer"
            >
              Fechar
            </button>

            <button
              type="button"
              onClick={handleSendWhatsApp}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Abrir WhatsApp & Enviar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
