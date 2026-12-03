import React, { useState, useMemo, useRef } from 'react';
import { 
  Package, 
  Plus, 
  Search, 
  ArrowDownRight, 
  ArrowUpRight, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Edit2, 
  Trash2, 
  History, 
  Download, 
  Upload, 
  Database, 
  X, 
  Boxes, 
  TrendingUp, 
  FileSpreadsheet,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight,
  Filter
} from 'lucide-react';
import { Product, StockMovement, UserAccount, ServiceOrder, WorkshopSettings } from '../types';
import { 
  PRODUCT_CATEGORIES, 
  PRODUCT_UNITS 
} from '../data/initialData';
import { 
  getStoredProducts, 
  getStoredMovements, 
  saveOrUpdateProduct, 
  deleteStoredProduct, 
  recordStockMovement, 
  computeInventoryStats,
  downloadDatabaseBackupFile,
  importFullDatabaseBackup 
} from '../db/database';
import { formatCurrency, formatNumber, formatDateTime } from '../utils/formatters';
import { SmartAutocompleteInput } from './SmartAutocompleteInput';
import { learnSuggestion } from '../utils/suggestionStore';


interface InventoryManagerProps {
  currentUser: UserAccount;
  orders: ServiceOrder[];
  workshopSettings: WorkshopSettings;
  onRefreshOrders?: () => void;
  onNavigateToNewOS?: () => void;
}

export const InventoryManager: React.FC<InventoryManagerProps> = ({
  currentUser,
  orders,
  workshopSettings,
  onRefreshOrders,
  onNavigateToNewOS,
}) => {
  // State from local storage/database
  const [products, setProducts] = useState<Product[]>(() => getStoredProducts());
  const [movements, setMovements] = useState<StockMovement[]>(() => getStoredMovements());

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'healthy' | 'low' | 'out'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'stock_asc' | 'stock_desc' | 'cost_desc' | 'sale_desc'>('name');

  // Modals state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [movementProduct, setMovementProduct] = useState<Product | null>(null);
  const [movementType, setMovementType] = useState<'entry' | 'exit' | 'adjustment'>('entry');
  const [movementQty, setMovementQty] = useState<number>(1);
  const [movementReason, setMovementReason] = useState<string>('');
  const [movementUnitCost, setMovementUnitCost] = useState<string>('');

  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyFilterProduct, setHistoryFilterProduct] = useState<string>('all');

  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [backupStatusMessage, setBackupStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state for creating/editing product
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    category: PRODUCT_CATEGORIES[0] as string,
    brand: '',
    location: '',
    unit: 'un',
    costPrice: '',
    salePrice: '',
    currentStock: '',
    minStock: '5',
    supplier: '',
    notes: '',
  });

  // Calculate live stats
  const stats = useMemo(() => computeInventoryStats(products), [products]);

  // Filtered and sorted products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch = 
        !query || 
        p.name.toLowerCase().includes(query) || 
        p.code.toLowerCase().includes(query) || 
        p.brand.toLowerCase().includes(query) ||
        (p.location && p.location.toLowerCase().includes(query));

      const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;

      let matchesStatus = true;
      if (statusFilter === 'out') {
        matchesStatus = p.currentStock <= 0;
      } else if (statusFilter === 'low') {
        matchesStatus = p.currentStock > 0 && p.currentStock <= p.minStock;
      } else if (statusFilter === 'healthy') {
        matchesStatus = p.currentStock > p.minStock;
      }

      return matchesSearch && matchesCategory && matchesStatus;
    }).sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'stock_asc') return a.currentStock - b.currentStock;
      if (sortBy === 'stock_desc') return b.currentStock - a.currentStock;
      if (sortBy === 'cost_desc') return (b.costPrice || 0) - (a.costPrice || 0);
      if (sortBy === 'sale_desc') return (b.salePrice || 0) - (a.salePrice || 0);
      return 0;
    });
  }, [products, searchQuery, selectedCategory, statusFilter, sortBy]);

  // Open modal for new product
  const handleOpenNewProduct = () => {
    setEditingProduct(null);
    setFormData({
      code: '',
      name: '',
      category: PRODUCT_CATEGORIES[0],
      brand: '',
      location: '',
      unit: 'un',
      costPrice: '',
      salePrice: '',
      currentStock: '0',
      minStock: '5',
      supplier: '',
      notes: '',
    });
    setProductModalOpen(true);
  };

  // Open modal for editing product
  const handleOpenEditProduct = (p: Product) => {
    setEditingProduct(p);
    setFormData({
      code: p.code,
      name: p.name,
      category: p.category,
      brand: p.brand,
      location: p.location || '',
      unit: p.unit || 'un',
      costPrice: String(p.costPrice || ''),
      salePrice: String(p.salePrice || ''),
      currentStock: String(p.currentStock || '0'),
      minStock: String(p.minStock || '5'),
      supplier: p.supplier || '',
      notes: p.notes || '',
    });
    setProductModalOpen(true);
  };

  // Submit product create/edit
  const handleSaveProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    const costNum = parseFloat(formData.costPrice.replace(',', '.')) || 0;
    const saleNum = parseFloat(formData.salePrice.replace(',', '.')) || 0;
    const stockNum = parseFloat(formData.currentStock) || 0;
    const minNum = parseFloat(formData.minStock) || 0;

    const productToSave: Product = {
      id: editingProduct ? editingProduct.id : `prod-${Date.now()}`,
      code: formData.code.trim().toUpperCase() || `SKU-${Date.now().toString().slice(-6)}`,
      name: formData.name.trim(),
      category: formData.category,
      brand: formData.brand.trim() || 'Genérica',
      location: formData.location.trim() || undefined,
      unit: formData.unit,
      costPrice: costNum,
      salePrice: saleNum,
      currentStock: stockNum,
      minStock: minNum,
      supplier: formData.supplier.trim() || undefined,
      notes: formData.notes.trim() || undefined,
      createdAt: editingProduct ? editingProduct.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updated = saveOrUpdateProduct(productToSave);
    setProducts(updated);
    setProductModalOpen(false);

    // Auto-learn piece/product into smart suggestion store
    learnSuggestion('parts', productToSave.name, {
      secondaryText: productToSave.brand ? `${productToSave.brand} (${productToSave.code})` : productToSave.code,
      extraValue: productToSave.salePrice > 0 ? productToSave.salePrice : undefined,
    });


    // If new product with initial stock > 0, record movement
    if (!editingProduct && stockNum > 0) {
      const res = recordStockMovement({
        productId: productToSave.id,
        type: 'entry',
        quantity: stockNum,
        reason: 'Cadastro inicial de estoque',
        unitCost: costNum,
        userName: currentUser.name,
      });
      setProducts(res.products);
      setMovements(res.movements);
    }
  };

  // Delete product
  const handleDeleteProduct = (p: Product) => {
    if (window.confirm(`Tem certeza que deseja excluir "${p.name}" (${p.code}) do catálogo de peças?`)) {
      const updated = deleteStoredProduct(p.id);
      setProducts(updated);
    }
  };

  // Open fast movement modal
  const handleOpenMovementModal = (product?: Product, defaultType: 'entry' | 'exit' = 'entry') => {
    setMovementProduct(product || (products.length > 0 ? products[0] : null));
    setMovementType(defaultType);
    setMovementQty(1);
    setMovementReason(defaultType === 'entry' ? 'Reposição de estoque / Compra' : 'Consumo em serviço / Aplicação');
    setMovementUnitCost(product ? String(product.costPrice) : '');
    setMovementModalOpen(true);
  };

  // Submit fast movement
  const handleSaveMovementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementProduct || movementQty <= 0) return;

    try {
      const unitCostNum = movementUnitCost ? parseFloat(movementUnitCost.replace(',', '.')) : undefined;

      const res = recordStockMovement({
        productId: movementProduct.id,
        type: movementType,
        quantity: Number(movementQty),
        reason: movementReason.trim() || (movementType === 'entry' ? 'Entrada' : 'Saída'),
        unitCost: unitCostNum,
        userName: currentUser.name,
      });

      setProducts(res.products);
      setMovements(res.movements);
      setMovementModalOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao registrar movimentação.');
    }
  };

  // Export inventory to CSV / Excel format
  const handleExportCSV = () => {
    const headers = [
      'Código/SKU',
      'Nome da Peça',
      'Categoria',
      'Fabricante/Marca',
      'Localização',
      'Unidade',
      'Estoque Atual',
      'Estoque Mínimo',
      'Preço Custo (R$)',
      'Preço Venda (R$)',
      'Valor Total Custo (R$)',
      'Valor Total Venda (R$)',
      'Status',
    ];

    const rows = products.map((p) => {
      let status = 'Normal';
      if (p.currentStock <= 0) status = 'Esgotado';
      else if (p.currentStock <= p.minStock) status = 'Estoque Baixo';

      return [
        `"${p.code}"`,
        `"${p.name.replace(/"/g, '""')}"`,
        `"${p.category}"`,
        `"${p.brand}"`,
        `"${p.location || ''}"`,
        `"${p.unit}"`,
        p.currentStock,
        p.minStock,
        p.costPrice.toFixed(2),
        p.salePrice.toFixed(2),
        (p.currentStock * p.costPrice).toFixed(2),
        (p.currentStock * p.salePrice).toFixed(2),
        `"${status}"`,
      ].join(';');
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `estoque_autofix_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Handle Backup Import
  const handleFileSelectForImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      if (window.confirm('Atenção: A restauração substituirá os dados atuais pelo arquivo importado. Deseja continuar?')) {
        const result = importFullDatabaseBackup(content);
        if (result.success) {
          setBackupStatusMessage({ type: 'success', text: result.message });
          setProducts(getStoredProducts());
          setMovements(getStoredMovements());
          if (onRefreshOrders) onRefreshOrders();
        } else {
          setBackupStatusMessage({ type: 'error', text: result.message });
        }
      }
    };
    reader.readAsText(file);
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Boxes className="w-6 h-6 text-blue-600" />
              <span>Controle de Estoque & Peças</span>
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
              Banco de Dados Ativo
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Cadastre peças de reposição, acompanhe o saldo em tempo real, registre entradas/saídas e evite faltas na oficina.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            onClick={() => setBackupModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition-colors"
            title="Backup e Restauração do Banco de Dados"
          >
            <Database className="w-4 h-4 text-slate-600" />
            <span>Banco de Dados</span>
          </button>

          <button
            onClick={() => setHistoryModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition-colors"
            title="Ver histórico de movimentações"
          >
            <History className="w-4 h-4 text-slate-600" />
            <span>Movimentações</span>
          </button>

          <button
            onClick={() => handleOpenMovementModal()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Entrada / Saída</span>
          </button>

          <button
            onClick={handleOpenNewProduct}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Peça</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total SKUs / Units */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Itens em Estoque</span>
            <Package className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 font-mono tabular-nums">
              {formatNumber(stats.totalUnits)}
            </span>
            <span className="text-xs text-slate-500 font-medium">unidades</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {stats.totalSkus} modelos / códigos cadastrados
          </p>
        </div>

        {/* Invested Cost Value */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Valor em Custo</span>
            <TrendingUp className="w-4 h-4 text-slate-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 font-mono tabular-nums">
              {formatCurrency(stats.totalCostValue)}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Capital total investido em peças
          </p>
        </div>

        {/* Projected Sales Revenue */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Potencial de Venda</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700 font-mono tabular-nums">
              {formatCurrency(stats.totalSaleValue)}
            </span>
          </div>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">
            Lucro projetado: {formatCurrency(stats.potentialProfit)}
          </p>
        </div>

        {/* Reposition Alerts */}
        <div className={`p-4 rounded-xl border shadow-xs transition-colors ${
          stats.lowStockCount > 0 || stats.outOfStockCount > 0
            ? 'bg-amber-50/70 border-amber-300'
            : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Alertas de Reposição</span>
            <AlertTriangle className={`w-4 h-4 ${
              stats.lowStockCount > 0 || stats.outOfStockCount > 0 ? 'text-amber-600' : 'text-slate-400'
            }`} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black font-mono tabular-nums ${
              stats.outOfStockCount > 0 ? 'text-rose-600' : stats.lowStockCount > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}>
              {stats.lowStockCount + stats.outOfStockCount}
            </span>
            <span className="text-xs text-slate-600 font-medium">itens críticos</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {stats.outOfStockCount > 0 && <span className="text-rose-600 font-bold">{stats.outOfStockCount} esgotado(s) · </span>}
            {stats.lowStockCount} abaixo do mínimo
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar peça por nome, código SKU, fabricante ou prateleira..."
            className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-slate-900 placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Controls */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value="all">Todas as Categorias</option>
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          {/* Status Segmented Buttons */}
          <div className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                statusFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos ({products.length})
            </button>
            <button
              onClick={() => setStatusFilter('healthy')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                statusFilter === 'healthy'
                  ? 'bg-white text-emerald-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              OK ({stats.healthyCount})
            </button>
            <button
              onClick={() => setStatusFilter('low')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                statusFilter === 'low'
                  ? 'bg-white text-amber-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Baixo ({stats.lowStockCount})
            </button>
            <button
              onClick={() => setStatusFilter('out')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                statusFilter === 'out'
                  ? 'bg-white text-rose-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Zerado ({stats.outOfStockCount})
            </button>
          </div>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value="name">Ordenar: Nome (A-Z)</option>
            <option value="stock_asc">Menor Saldo Primeiro</option>
            <option value="stock_desc">Maior Saldo Primeiro</option>
            <option value="sale_desc">Maior Preço de Venda</option>
            <option value="cost_desc">Maior Preço de Custo</option>
          </select>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold shadow-xs transition-colors"
            title="Exportar tabela de estoque para Excel / CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Main Products Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">Nenhuma peça ou produto encontrado</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
              {searchQuery || selectedCategory !== 'all' || statusFilter !== 'all'
                ? 'Tente ajustar os filtros ou a busca para localizar o item desejado.'
                : 'Cadastre a primeira peça no estoque da sua oficina para começar a controlar entradas e saídas.'}
            </p>
            <button
              onClick={handleOpenNewProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar Nova Peça Agora</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Código / SKU</th>
                  <th className="py-3 px-4">Peça & Detalhes</th>
                  <th className="py-3 px-4">Categoria & Marca</th>
                  <th className="py-3 px-4 text-right">Preço Custo</th>
                  <th className="py-3 px-4 text-right">Preço Venda</th>
                  <th className="py-3 px-4 text-center">Saldo em Estoque</th>
                  <th className="py-3 px-4 text-center">Mínimo</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const isOut = p.currentStock <= 0;
                  const isLow = p.currentStock > 0 && p.currentStock <= p.minStock;
                  const marginPercent = p.costPrice > 0 ? (((p.salePrice - p.costPrice) / p.costPrice) * 100).toFixed(0) : '0';

                  return (
                    <tr 
                      key={p.id}
                      className={`hover:bg-slate-50/90 transition-colors ${
                        isOut ? 'bg-rose-50/20' : isLow ? 'bg-amber-50/20' : ''
                      }`}
                    >
                      {/* Code / SKU */}
                      <td className="py-3 px-4 font-mono font-bold text-slate-800 whitespace-nowrap">
                        <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200 text-[11px]">
                          {p.code}
                        </span>
                      </td>

                      {/* Product Name & Location */}
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900 text-xs sm:text-sm">{p.name}</p>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          {p.location && (
                            <span className="font-medium text-slate-600">
                              Local: <strong className="text-slate-800">{p.location}</strong>
                            </span>
                          )}
                          {p.supplier && (
                            <span>· Forn: {p.supplier}</span>
                          )}
                        </div>
                      </td>

                      {/* Category & Brand */}
                      <td className="py-3 px-4 text-slate-600">
                        <p className="font-semibold text-slate-800">{p.category}</p>
                        <p className="text-[11px] text-slate-500">{p.brand}</p>
                      </td>

                      {/* Cost Price */}
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {formatCurrency(p.costPrice)}
                      </td>

                      {/* Sale Price */}
                      <td className="py-3 px-4 text-right">
                        <p className="font-bold text-slate-900 font-mono tabular-nums">
                          {formatCurrency(p.salePrice)}
                        </p>
                        <span className="text-[10px] text-emerald-600 font-medium">
                          +{marginPercent}% margem
                        </span>
                      </td>

                      {/* Current Stock */}
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <span className={`font-mono tabular-nums font-black text-sm px-2.5 py-0.5 rounded-full ${
                            isOut
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : isLow
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          }`}>
                            {p.currentStock} {p.unit}
                          </span>
                        </div>
                        {isOut ? (
                          <p className="text-[10px] font-bold text-rose-600 mt-0.5">Esgotado</p>
                        ) : isLow ? (
                          <p className="text-[10px] font-bold text-amber-600 mt-0.5">Estoque Baixo</p>
                        ) : null}
                      </td>

                      {/* Minimum Stock */}
                      <td className="py-3 px-4 text-center font-mono tabular-nums text-slate-500">
                        {p.minStock} {p.unit}
                      </td>

                      {/* Row Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {/* Fast Entry Button */}
                          <button
                            onClick={() => handleOpenMovementModal(p, 'entry')}
                            className="p-1.5 text-emerald-700 hover:bg-emerald-100 rounded-md transition-colors"
                            title="Lançar Entrada de Estoque"
                          >
                            <ArrowUpRight className="w-4 h-4" />
                          </button>

                          {/* Fast Exit Button */}
                          <button
                            onClick={() => handleOpenMovementModal(p, 'exit')}
                            className="p-1.5 text-amber-700 hover:bg-amber-100 rounded-md transition-colors"
                            title="Lançar Saída de Estoque"
                          >
                            <ArrowDownRight className="w-4 h-4" />
                          </button>

                          {/* Edit Button */}
                          <button
                            onClick={() => handleOpenEditProduct(p)}
                            className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md transition-colors"
                            title="Editar Dados da Peça"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Delete Button */}
                          <button
                            onClick={() => handleDeleteProduct(p)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                            title="Excluir Peça"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* ========================================================= */}
      {/* MODAL 1: CADASTRO / EDIÇÃO DE PRODUTO                      */}
      {/* ========================================================= */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-base">
                  {editingProduct ? 'Editar Peça / Produto' : 'Cadastrar Nova Peça no Estoque'}
                </h3>
              </div>
              <button
                onClick={() => setProductModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveProductSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* SKU Code */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Código / SKU *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: OIL-5W30-SYN"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 uppercase font-mono font-semibold focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>

                {/* Name with Smart Autocomplete */}
                <div className="sm:col-span-2">
                  <SmartAutocompleteInput
                    category="parts"
                    label="Nome da Peça / Produto"
                    required
                    placeholder="Ex: Pastilha de Freio Dianteiro, Filtro de Óleo..."
                    value={formData.name}
                    onChange={(val) => setFormData((prev) => ({ ...prev, name: val }))}
                    onSelectSuggestion={(sug) => {
                      const updates: Partial<typeof formData> = { name: sug.text };
                      if (sug.secondaryText && !formData.brand) {
                        const brandClean = sug.secondaryText.split('(')[0].trim();
                        updates.brand = brandClean;
                      }
                      if (sug.extraValue !== undefined && sug.extraValue > 0 && (!formData.salePrice || formData.salePrice === '0')) {
                        updates.salePrice = String(sug.extraValue);
                      }
                      setFormData((prev) => ({ ...prev, ...updates }));
                    }}
                    inputClassName="font-semibold"
                  />
                </div>
              </div>


              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Category */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Categoria *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Brand / Fabricante */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Marca / Fabricante *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Bosch, Fras-le, Mobil"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>

                {/* Unit */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Unidade de Medida
                  </label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  >
                    {PRODUCT_UNITS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Pricing & Stock values */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider pb-1 border-b border-slate-200 flex items-center justify-between">
                  <span>Valores & Quantidades em Estoque</span>
                  {formData.costPrice && formData.salePrice && (
                    <span className="text-emerald-700 lowercase font-medium">
                      Margem estimada:{' '}
                      <strong>
                        {((((parseFloat(formData.salePrice.replace(',', '.')) || 0) - (parseFloat(formData.costPrice.replace(',', '.')) || 0)) / (parseFloat(formData.costPrice.replace(',', '.')) || 1)) * 100).toFixed(1)}%
                      </strong>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {/* Cost Price */}
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Preço de Custo (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0,00"
                      value={formData.costPrice}
                      onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-semibold focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Sale Price */}
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Preço de Venda (R$) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      placeholder="0,00"
                      value={formData.salePrice}
                      onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Current Stock */}
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Saldo em Estoque
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="0"
                      value={formData.currentStock}
                      onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Min Stock */}
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Estoque Mínimo (Alerta)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="5"
                      value={formData.minStock}
                      onChange={(e) => setFormData({ ...formData, minStock: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Physical Location & Supplier */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Localização na Oficina / Prateleira
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Prateleira B2, Gaveteiro 4"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Fornecedor Principal
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Distribuidora SP Auto Peças"
                    value={formData.supplier}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Observações Técnicas / Aplicação Veicular
                </label>
                <textarea
                  rows={2}
                  placeholder="Ex: Compatível com Civic 2.0 (2016-2022) e Corolla 2.0. Utilizar chave 14mm."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-lg font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs transition-colors"
                >
                  {editingProduct ? 'Salvar Alterações' : 'Cadastrar Peça'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: LANÇAMENTO RÁPIDO DE ENTRADA OU SAÍDA           */}
      {/* ========================================================= */}
      {movementModalOpen && movementProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className={`flex items-center justify-between px-6 py-4 text-white ${
              movementType === 'entry' ? 'bg-emerald-700' : movementType === 'exit' ? 'bg-amber-700' : 'bg-blue-700'
            }`}>
              <div className="flex items-center gap-2">
                {movementType === 'entry' ? (
                  <ArrowUpRight className="w-5 h-5" />
                ) : movementType === 'exit' ? (
                  <ArrowDownRight className="w-5 h-5" />
                ) : (
                  <RefreshCw className="w-5 h-5" />
                )}
                <h3 className="font-bold text-base">
                  {movementType === 'entry' 
                    ? 'Lançar Entrada de Estoque' 
                    : movementType === 'exit' 
                    ? 'Lançar Saída de Estoque' 
                    : 'Ajuste de Inventário'}
                </h3>
              </div>
              <button
                onClick={() => setMovementModalOpen(false)}
                className="text-white/80 hover:text-white p-1 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMovementSubmit} className="p-6 space-y-4 text-xs">
              {/* Product Selector / Confirmation */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Selecione a Peça / Produto
                </label>
                <select
                  value={movementProduct.id}
                  onChange={(e) => {
                    const found = products.find((p) => p.id === e.target.value);
                    if (found) {
                      setMovementProduct(found);
                      setMovementUnitCost(String(found.costPrice));
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-semibold focus:ring-2 focus:ring-blue-500"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.code}] {p.name} (Saldo: {p.currentStock} {p.unit})
                    </option>
                  ))}
                </select>
              </div>

              {/* Movement Type Radio */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tipo de Operação
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMovementType('entry');
                      setMovementReason('Compra de reposição / NF-e');
                    }}
                    className={`py-2 px-3 rounded-lg border text-center font-bold transition-all ${
                      movementType === 'entry'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    + Entrada
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMovementType('exit');
                      setMovementReason('Consumo em serviço / Aplicação');
                    }}
                    className={`py-2 px-3 rounded-lg border text-center font-bold transition-all ${
                      movementType === 'exit'
                        ? 'bg-amber-50 border-amber-500 text-amber-800 ring-2 ring-amber-500'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    - Saída
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMovementType('adjustment');
                      setMovementReason('Balanço / Ajuste de contagem física');
                    }}
                    className={`py-2 px-3 rounded-lg border text-center font-bold transition-all ${
                      movementType === 'adjustment'
                        ? 'bg-blue-50 border-blue-500 text-blue-800 ring-2 ring-blue-500'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    = Ajuste
                  </button>
                </div>
              </div>

              {/* Quantity and New Projected Balance */}
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {movementType === 'adjustment' ? 'Novo Saldo Real:' : 'Quantidade a Movimentar:'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={movementQty}
                    onChange={(e) => setMovementQty(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex flex-col justify-center">
                  <span className="text-[11px] text-slate-500 font-medium">Saldo Resultante:</span>
                  <div className="text-sm font-black font-mono tabular-nums text-slate-900 mt-0.5">
                    {movementProduct.currentStock}{' '}
                    <span className="text-slate-400">→</span>{' '}
                    <span className={movementType === 'entry' ? 'text-emerald-700' : 'text-slate-900'}>
                      {movementType === 'entry'
                        ? movementProduct.currentStock + Number(movementQty)
                        : movementType === 'exit'
                        ? Math.max(0, movementProduct.currentStock - Number(movementQty))
                        : Number(movementQty)}{' '}
                      {movementProduct.unit}
                    </span>
                  </div>
                </div>
              </div>

              {/* Unit Cost (Only for entry) */}
              {movementType === 'entry' && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Custo Unitário da Compra (R$) - Opcional
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={String(movementProduct.costPrice)}
                    value={movementUnitCost}
                    onChange={(e) => setMovementUnitCost(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-mono focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Se preenchido, atualizará o preço de custo padrão da peça no sistema.
                  </p>
                </div>
              )}

              {/* Reason */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Motivo / Observação / Referência *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Compra NF-e 4920, Aplicação na OS #1002, Quebra"
                  value={movementReason}
                  onChange={(e) => setMovementReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setMovementModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-lg font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 text-white rounded-lg font-bold shadow-xs transition-colors ${
                    movementType === 'entry'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : movementType === 'exit'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  Confirmar Movimentação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: HISTÓRICO DE MOVIMENTAÇÕES DE ESTOQUE            */}
      {/* ========================================================= */}
      {historyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-base">Histórico de Auditoria de Estoque</h3>
              </div>
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-500" />
                <span className="font-bold text-slate-700">Filtrar por Peça:</span>
                <select
                  value={historyFilterProduct}
                  onChange={(e) => setHistoryFilterProduct(e.target.value)}
                  className="py-1 px-2.5 bg-white border border-slate-300 rounded-md font-medium text-slate-800"
                >
                  <option value="all">Todas as Peças ({movements.length} registros)</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
                  ))}
                </select>
              </div>

              <span className="text-[11px] text-slate-500">
                Total de registros: {movements.length}
              </span>
            </div>

            <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100 text-xs">
              {movements
                .filter((m) => historyFilterProduct === 'all' || m.productId === historyFilterProduct)
                .map((m) => {
                  return (
                    <div key={m.id} className="p-3.5 hover:bg-slate-50/80 flex items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          m.type === 'entry'
                            ? 'bg-emerald-100 text-emerald-700'
                            : m.type === 'exit'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {m.type === 'entry' ? (
                            <ArrowUpRight className="w-4 h-4" />
                          ) : m.type === 'exit' ? (
                            <ArrowDownRight className="w-4 h-4" />
                          ) : (
                            <RefreshCw className="w-4 h-4" />
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-sm">{m.productName}</span>
                            {m.productCode && (
                              <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                                {m.productCode}
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600 mt-0.5">{m.reason}</p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                            <span>{formatDateTime(m.date)}</span>
                            <span>·</span>
                            <span>Por: <strong>{m.userName}</strong></span>
                            {m.unitCost && m.unitCost > 0 ? (
                              <>
                                <span>·</span>
                                <span>Custo: {formatCurrency(m.unitCost)}</span>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className={`font-mono font-black text-sm block ${
                          m.type === 'entry'
                            ? 'text-emerald-700'
                            : m.type === 'exit'
                            ? 'text-rose-700'
                            : 'text-blue-700'
                        }`}>
                          {m.type === 'entry' ? `+${m.quantity}` : m.type === 'exit' ? `-${m.quantity}` : `=${m.quantity}`}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {m.previousStock} → {m.newStock}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors"
              >
                Fechar Histórico
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: BACKUP & RESTAURAÇÃO DO BANCO DE DADOS           */}
      {/* ========================================================= */}
      {backupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-base">Banco de Dados & Backup</h3>
              </div>
              <button
                onClick={() => {
                  setBackupModalOpen(false);
                  setBackupStatusMessage(null);
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl">
                <p className="font-bold text-blue-900">Armazenamento Local Persistente</p>
                <p className="text-blue-700 mt-1 leading-relaxed text-[11px]">
                  Todos os produtos, ordens de serviço, clientes, dados de veículos e histórico de estoque são salvos automaticamente no seu navegador.
                </p>
              </div>

              {backupStatusMessage && (
                <div className={`p-3 rounded-lg border text-xs font-semibold ${
                  backupStatusMessage.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                  {backupStatusMessage.text}
                </div>
              )}

              {/* Action 1: Export Backup */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">Exportar Backup Completo</h4>
                    <p className="text-[11px] text-slate-500">
                      Baixe um arquivo seguro <code className="bg-slate-200 px-1 py-0.5 rounded text-[10px]">.json</code> contendo todo o estoque, ordens e cadastros da oficina.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    downloadDatabaseBackupFile(orders, workshopSettings);
                    setBackupStatusMessage({ type: 'success', text: 'Backup baixado com sucesso!' });
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors shadow-xs"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar Backup do Banco de Dados (.JSON)</span>
                </button>
              </div>

              {/* Action 2: Import Backup */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">Restaurar Banco de Dados</h4>
                  <p className="text-[11px] text-slate-500">
                    Selecione um arquivo de backup previamente exportado para recuperar todas as informações.
                  </p>
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".json"
                  onChange={handleFileSelectForImport}
                  className="hidden"
                />

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg transition-colors shadow-xs"
                >
                  <Upload className="w-4 h-4" />
                  <span>Selecionar Arquivo .JSON para Restaurar</span>
                </button>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setBackupModalOpen(false);
                    setBackupStatusMessage(null);
                  }}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-lg transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
