import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, 
  Phone, 
  MapPin, 
  QrCode, 
  ShieldCheck, 
  Save, 
  Check, 
  X,
  Sparkles,
  AlertTriangle,
  Trash2,
  Download,
  RotateCcw,
  Search,
  Plus,
  Users,
  Car,
  Wrench,
  Package,
  UserCheck,
  RefreshCw,
  Clock
} from 'lucide-react';
import { WorkshopSettings, ServiceOrder } from '../types';
import { downloadDatabaseBackupFile } from '../utils/storage';
import { 
  getAllSuggestions, 
  removeSuggestion, 
  clearCategorySuggestions, 
  resetSuggestionsToDefault, 
  learnSuggestion,
  SuggestionCategory, 
  SuggestionItem 
} from '../utils/suggestionStore';
import { formatCurrency } from '../utils/formatters';

interface WorkshopSettingsModalProps {
  settings: WorkshopSettings;
  orders: ServiceOrder[];
  onSave: (newSettings: WorkshopSettings) => void;
  onResetAll: () => void;
  isOpen: boolean;
  onClose: () => void;
}

type SettingsTab = 'workshop' | 'suggestions' | 'danger';

const CATEGORY_TABS: { id: SuggestionCategory | 'all'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'all', label: 'Todas', icon: Sparkles },
  { id: 'clients', label: 'Clientes', icon: Users },
  { id: 'vehicles', label: 'Veículos', icon: Car },
  { id: 'services', label: 'Mão de Obra', icon: Wrench },
  { id: 'parts', label: 'Peças', icon: Package },
  { id: 'mechanics', label: 'Mecânicos', icon: UserCheck },
];

export const WorkshopSettingsModal: React.FC<WorkshopSettingsModalProps> = ({
  settings,
  orders,
  onSave,
  onResetAll,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<SettingsTab>('workshop');
  const [formData, setFormData] = useState<WorkshopSettings>({ ...settings });
  const [savedSuccess, setSavedSuccess] = useState(false);
  
  // Danger zone state
  const [confirmInput, setConfirmInput] = useState('');
  const [backupDownloaded, setBackupDownloaded] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Suggestions state
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>(() => getAllSuggestions());
  const [selectedCategory, setSelectedCategory] = useState<SuggestionCategory | 'all'>('all');
  const [suggestionSearch, setSuggestionSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTermCategory, setNewTermCategory] = useState<SuggestionCategory>('services');
  const [newTermText, setNewTermText] = useState('');
  const [newTermSecondary, setNewTermSecondary] = useState('');
  const [newTermPrice, setNewTermPrice] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Reload suggestions whenever tab changes
  useEffect(() => {
    if (activeTab === 'suggestions') {
      setSuggestions(getAllSuggestions());
    }
  }, [activeTab]);

  const handleDownloadBackup = () => {
    downloadDatabaseBackupFile(orders, formData);
    setBackupDownloaded(true);
    setTimeout(() => setBackupDownloaded(false), 4000);
  };

  const handleConfirmReset = () => {
    if (confirmInput.trim().toUpperCase() !== 'ZERAR') return;
    setIsResetting(true);
    setTimeout(() => {
      onResetAll();
      setIsResetting(false);
      onClose();
    }, 500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 800);
  };

  // Filtered suggestions
  const filteredSuggestions = useMemo(() => {
    return suggestions.filter((item) => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const q = suggestionSearch.toLowerCase().trim();
      const matchesSearch = 
        !q ||
        item.text.toLowerCase().includes(q) ||
        (item.secondaryText && item.secondaryText.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [suggestions, selectedCategory, suggestionSearch]);

  // Delete single suggestion
  const handleDeleteItem = (id: string, text: string) => {
    const updated = removeSuggestion(id);
    setSuggestions(updated);
    setActionFeedback(`Termo "${text}" removido com sucesso.`);
    setTimeout(() => setActionFeedback(null), 3000);
  };

  // Clear selected category
  const handleClearCategory = (cat: SuggestionCategory) => {
    const label = CATEGORY_TABS.find((c) => c.id === cat)?.label || cat;
    if (window.confirm(`Deseja apagar todos os termos memorizados da categoria "${label}"?`)) {
      const updated = clearCategorySuggestions(cat);
      setSuggestions(updated);
      setActionFeedback(`Todos os termos de "${label}" foram apagados.`);
      setTimeout(() => setActionFeedback(null), 3000);
    }
  };

  // Restore factory suggestions
  const handleRestoreDefaults = () => {
    if (window.confirm('Deseja restaurar a lista padrão de termos e serviços pré-escritos?')) {
      const restored = resetSuggestionsToDefault();
      setSuggestions(restored);
      setActionFeedback('Sugestões padrão restauradas com sucesso!');
      setTimeout(() => setActionFeedback(null), 3000);
    }
  };

  // Add new term manually
  const handleAddNewTerm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTermText.trim()) return;

    const priceNum = newTermPrice ? parseFloat(newTermPrice.replace(',', '.')) : undefined;
    const updated = learnSuggestion(newTermCategory, newTermText.trim(), {
      secondaryText: newTermSecondary.trim() || undefined,
      extraValue: priceNum && priceNum > 0 ? priceNum : undefined,
    });

    setSuggestions(updated);
    setNewTermText('');
    setNewTermSecondary('');
    setNewTermPrice('');
    setShowAddForm(false);
    setActionFeedback('Novo termo adicionado com sucesso!');
    setTimeout(() => setActionFeedback(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Configurações do Sistema & Oficina
              </h2>
              <p className="text-[11px] text-slate-500">
                Dados da empresa, termos inteligentes pré-escritos e reinicialização
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-slate-200 bg-slate-100/70 px-4 pt-2 gap-1 overflow-x-auto text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('workshop')}
            className={`flex items-center gap-1.5 px-3 py-2 font-bold border-b-2 rounded-t-lg transition-colors cursor-pointer ${
              activeTab === 'workshop'
                ? 'border-blue-600 bg-white text-blue-700 shadow-xs'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Dados da Oficina</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('suggestions')}
            className={`flex items-center gap-1.5 px-3 py-2 font-bold border-b-2 rounded-t-lg transition-colors cursor-pointer relative ${
              activeTab === 'suggestions'
                ? 'border-amber-500 bg-white text-amber-700 shadow-xs'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Termos & Sugestões Pré-escritas</span>
            <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-1">
              {suggestions.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('danger')}
            className={`flex items-center gap-1.5 px-3 py-2 font-bold border-b-2 rounded-t-lg transition-colors cursor-pointer ${
              activeTab === 'danger'
                ? 'border-rose-600 bg-white text-rose-700 shadow-xs'
                : 'border-transparent text-slate-600 hover:text-rose-700 hover:bg-slate-200/60'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            <span>Reiniciar do Zero</span>
          </button>
        </div>

        {/* Tab 1: Dados da Oficina */}
        {activeTab === 'workshop' && (
          <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nome Fantasia
                </label>
                <input
                  type="text"
                  required
                  value={formData.tradeName}
                  onChange={(e) => setFormData({ ...formData, tradeName: e.target.value })}
                  placeholder="AutoFix Pro"
                  className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Razão Social
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Oficina Mecânica Silva LTDA"
                  className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  CNPJ / CPF
                </label>
                <input
                  type="text"
                  value={formData.cnpj}
                  onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })}
                  placeholder="00.000.000/0001-00"
                  className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  WhatsApp (para mensagens)
                </label>
                <input
                  type="text"
                  value={formData.whatsapp}
                  onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                  placeholder="(11) 98765-4321"
                  className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Telefone Fixo
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="(11) 3333-4444"
                  className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Endereço Completo da Oficina
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Av. dos Bandeirantes, 1500 - Bairro, Cidade - SP"
                className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* PIX */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
              <div className="flex items-center gap-1.5 text-slate-800 font-bold">
                <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                <span>Chave PIX da Oficina (impressa nas O.S.)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <select
                    value={formData.pixKeyType}
                    onChange={(e) => setFormData({ ...formData, pixKeyType: e.target.value as any })}
                    className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value="CNPJ">CNPJ</option>
                    <option value="CPF">CPF</option>
                    <option value="Celular">Celular</option>
                    <option value="E-mail">E-mail</option>
                    <option value="Aleatória">Chave Aleatória</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    value={formData.pixKey}
                    onChange={(e) => setFormData({ ...formData, pixKey: e.target.value })}
                    placeholder="Cole aqui a chave PIX da oficina"
                    className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Garantia & Termos */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Garantia Padrão (Dias)
                </label>
                <input
                  type="number"
                  value={formData.defaultWarrantyDays}
                  onChange={(e) => setFormData({ ...formData, defaultWarrantyDays: parseInt(e.target.value) || 90 })}
                  className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block font-semibold text-slate-700 mb-1">
                  Termo de Garantia e Condições
                </label>
                <input
                  type="text"
                  value={formData.termsAndConditions}
                  onChange={(e) => setFormData({ ...formData, termsAndConditions: e.target.value })}
                  placeholder="Garantia de 90 dias para mão de obra conforme CDC."
                  className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-xs cursor-pointer active:scale-95 transition-all"
              >
                {savedSuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-white" />
                    <span>Configurações Salvas!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Salvar Dados</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Termos Pré-Escritos & Sugestões */}
        {activeTab === 'suggestions' && (
          <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
            {/* Feedback notification */}
            {actionFeedback && (
              <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium flex items-center gap-2 animate-in fade-in">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{actionFeedback}</span>
              </div>
            )}

            {/* Top Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Gerenciar Sugestões Pré-escritas Dinâmicas</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  O sistema aprende nomes automaticamente conforme você utiliza. Aqui você visualiza, pesquisa, adiciona ou remove termos.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold cursor-pointer transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddForm ? 'Fechar Cadastro' : 'Novo Termo'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestoreDefaults}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer transition-colors"
                  title="Restaurar banco com termos sugeridos padrão"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                  <span>Restaurar Padrões</span>
                </button>
              </div>
            </div>

            {/* Quick Add Form */}
            {showAddForm && (
              <form onSubmit={handleAddNewTerm} className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-lg space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-900">Cadastrar Novo Termo Pré-escrito</span>
                  <span className="text-[10px] text-amber-700">Ficará imediatamente disponível no autocompletar</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Categoria *</label>
                    <select
                      value={newTermCategory}
                      onChange={(e) => setNewTermCategory(e.target.value as SuggestionCategory)}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800"
                    >
                      <option value="services">Serviços / Mão de Obra</option>
                      <option value="vehicles">Veículos / Modelos</option>
                      <option value="clients">Clientes</option>
                      <option value="parts">Peças & Itens</option>
                      <option value="mechanics">Mecânicos</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nome / Termo Principal *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Alinhamento e Balanceamento, José Ferreira..."
                      value={newTermText}
                      onChange={(e) => setNewTermText(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Informação Secundária (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Placa, Telefone, Marca ou SKU"
                      value={newTermSecondary}
                      onChange={(e) => setNewTermSecondary(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Preço / Valor Sugerido R$ (opcional)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0,00"
                      value={newTermPrice}
                      onChange={(e) => setNewTermPrice(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-3 py-1 text-slate-600 hover:text-slate-800 font-medium"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded font-bold transition-colors cursor-pointer"
                  >
                    Salvar Termo
                  </button>
                </div>
              </form>
            )}

            {/* Category Filter Pills & Search */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
              {/* Category Pills */}
              <div className="flex flex-wrap items-center gap-1">
                {CATEGORY_TABS.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = selectedCategory === cat.id;
                  const count = cat.id === 'all' 
                    ? suggestions.length 
                    : suggestions.filter((s) => s.category === cat.id).length;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{cat.label}</span>
                      <span className={`text-[10px] px-1 rounded-full ${isSelected ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Pesquisar termo..."
                  value={suggestionSearch}
                  onChange={(e) => setSuggestionSearch(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded pl-8 pr-2.5 py-1 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Suggestions Table / List */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                <span>{filteredSuggestions.length} termo(s) encontrado(s)</span>
                {selectedCategory !== 'all' && filteredSuggestions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleClearCategory(selectedCategory as SuggestionCategory)}
                    className="text-rose-600 hover:text-rose-800 font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Limpar esta categoria</span>
                  </button>
                )}
              </div>

              {filteredSuggestions.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-slate-700">Nenhum termo encontrado</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Os termos são gravados automaticamente quando você preenche os formulários ou adiciona manualmente.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
                  {filteredSuggestions.map((item) => {
                    const categoryConfig = CATEGORY_TABS.find((c) => c.id === item.category);
                    const CategoryIcon = categoryConfig?.icon || Sparkles;

                    return (
                      <div
                        key={item.id}
                        className="px-3.5 py-2 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-6 h-6 rounded bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0" title={categoryConfig?.label}>
                            <CategoryIcon className="w-3.5 h-3.5" />
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 truncate">
                                {item.text}
                              </span>
                              <span className="text-[10px] uppercase font-bold text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded shrink-0">
                                {categoryConfig?.label || item.category}
                              </span>
                            </div>
                            {item.secondaryText && (
                              <p className="text-[11px] text-slate-500 truncate">
                                {item.secondaryText}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          {item.extraValue !== undefined && item.extraValue > 0 && (
                            <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[11px]">
                              {formatCurrency(item.extraValue)}
                            </span>
                          )}

                          <span className="flex items-center gap-1 text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded font-medium">
                            <Clock className="w-2.5 h-2.5 text-slate-400" />
                            {item.usageCount}x usado
                          </span>

                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id, item.text)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Remover termo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Danger Zone (Reiniciar do Zero) */}
        {activeTab === 'danger' && (
          <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
            <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-950 space-y-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <h3 className="font-bold text-sm text-rose-900">
                  Zona de Perigo: Reiniciar Sistema do Zero
                </h3>
              </div>
              <p className="text-[11px] text-rose-800 leading-relaxed">
                Esta ação apagará permanentemente todas as Ordens de Serviço (0 O.S.), o catálogo de peças e estoque (0 produtos), históricos de movimentação e também os termos pré-escritos memorizados. Os dados cadastrais da oficina serão restaurados em branco.
              </p>
            </div>

            {/* Passo 1: Salvar Backup */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-800">Passo 1: Salvar cópia de segurança (Recomendado)</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Baixe um arquivo JSON com todas as ordens, estoque e termos atuais antes de zerar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-medium cursor-pointer active:scale-95 transition-transform"
                >
                  {backupDownloaded ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Backup Baixado!</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>Baixar Backup</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Passo 2: Digitar ZERAR */}
            <div className="bg-rose-50/70 border border-rose-200 rounded-lg p-3.5 space-y-2.5">
              <label className="block font-bold text-rose-950">
                Passo 2: Digite <span className="font-mono bg-rose-100 text-rose-800 px-1 py-0.5 rounded font-black">ZERAR</span> para confirmar:
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value.toUpperCase())}
                  placeholder="Digite ZERAR para confirmar"
                  className="flex-1 bg-white border border-rose-300 rounded px-3 py-1.5 text-rose-900 font-mono font-bold tracking-wider placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:border-rose-500"
                />
                <button
                  type="button"
                  disabled={confirmInput.trim().toUpperCase() !== 'ZERAR' || isResetting}
                  onClick={handleConfirmReset}
                  className="flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-300 text-white font-bold shadow-xs cursor-pointer disabled:cursor-not-allowed transition-all"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
                  <span>{isResetting ? 'Zerando...' : 'Zerar Tudo e Recomeçar'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
