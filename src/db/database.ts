import { Product, StockMovement, ServiceOrder, WorkshopSettings, DatabaseBackup } from '../types';
import { 
  INITIAL_PRODUCTS, 
  INITIAL_MOVEMENTS, 
  INITIAL_SERVICE_ORDERS, 
  DEFAULT_WORKSHOP_SETTINGS 
} from '../data/initialData';
import { 
  getAllSuggestions, 
  saveAllSuggestions, 
  wipeAllSuggestions 
} from '../utils/suggestionStore';


const DB_KEYS = {
  PRODUCTS: 'autofix_products_v1',
  MOVEMENTS: 'autofix_stock_movements_v1',
  SERVICE_ORDERS: 'autofix_service_orders_v1',
  WORKSHOP_SETTINGS: 'autofix_workshop_settings_v1',
  CURRENT_USER: 'autofix_current_user_v1',
  LAST_OS_NUMBER: 'autofix_last_os_number_v1',
  DRAFT_OS: 'autofix_draft_os_v1',
};

// ==========================================
// PRODUCTS & INVENTORY DATABASE API
// ==========================================

export function getStoredProducts(): Product[] {
  try {
    const raw = localStorage.getItem(DB_KEYS.PRODUCTS);
    if (!raw) {
      localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
      return INITIAL_PRODUCTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_PRODUCTS;
  } catch (err) {
    console.error('Error reading stored products:', err);
    return INITIAL_PRODUCTS;
  }
}

export function saveStoredProducts(products: Product[]): void {
  try {
    localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify(products));
  } catch (err) {
    console.error('Error saving products:', err);
  }
}

export function saveOrUpdateProduct(product: Product): Product[] {
  const products = getStoredProducts();
  const exists = products.some((p) => p.id === product.id);
  const now = new Date().toISOString();
  
  let updated: Product[];
  if (exists) {
    updated = products.map((p) => (p.id === product.id ? { ...product, updatedAt: now } : p));
  } else {
    const newProduct: Product = {
      ...product,
      id: product.id || `prod-${Date.now()}`,
      createdAt: product.createdAt || now,
      updatedAt: now,
    };
    updated = [newProduct, ...products];
  }
  
  saveStoredProducts(updated);
  return updated;
}

export function deleteStoredProduct(productId: string): Product[] {
  const products = getStoredProducts();
  const updated = products.filter((p) => p.id !== productId);
  saveStoredProducts(updated);
  return updated;
}

// ==========================================
// STOCK MOVEMENTS DATABASE API
// ==========================================

export function getStoredMovements(): StockMovement[] {
  try {
    const raw = localStorage.getItem(DB_KEYS.MOVEMENTS);
    if (!raw) {
      localStorage.setItem(DB_KEYS.MOVEMENTS, JSON.stringify(INITIAL_MOVEMENTS));
      return INITIAL_MOVEMENTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_MOVEMENTS;
  } catch (err) {
    console.error('Error reading stored stock movements:', err);
    return INITIAL_MOVEMENTS;
  }
}

export function saveStoredMovements(movements: StockMovement[]): void {
  try {
    localStorage.setItem(DB_KEYS.MOVEMENTS, JSON.stringify(movements));
  } catch (err) {
    console.error('Error saving stock movements:', err);
  }
}

export interface RecordMovementParams {
  productId: string;
  type: 'entry' | 'exit' | 'adjustment';
  quantity: number;
  reason: string;
  orderId?: string;
  unitCost?: number;
  userName: string;
}

export function recordStockMovement(params: RecordMovementParams): {
  products: Product[];
  movements: StockMovement[];
  updatedProduct: Product | null;
  movement: StockMovement;
} {
  const products = getStoredProducts();
  const movements = getStoredMovements();
  const product = products.find((p) => p.id === params.productId);

  if (!product) {
    throw new Error(`Produto não encontrado (ID: ${params.productId})`);
  }

  const previousStock = product.currentStock;
  let newStock = previousStock;

  if (params.type === 'entry') {
    newStock = previousStock + Math.abs(params.quantity);
  } else if (params.type === 'exit') {
    newStock = Math.max(0, previousStock - Math.abs(params.quantity));
  } else if (params.type === 'adjustment') {
    newStock = Math.max(0, params.quantity);
  }

  const now = new Date().toISOString();

  // Create movement record
  const movement: StockMovement = {
    id: `mov-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    productId: product.id,
    productName: product.name,
    productCode: product.code,
    type: params.type,
    quantity: params.quantity,
    previousStock,
    newStock,
    reason: params.reason || (params.type === 'entry' ? 'Entrada manual' : 'Saída manual'),
    orderId: params.orderId,
    unitCost: params.unitCost ?? product.costPrice,
    userName: params.userName || 'Sistema',
    date: now,
  };

  // Update product
  const updatedProduct: Product = {
    ...product,
    currentStock: newStock,
    costPrice: params.type === 'entry' && params.unitCost && params.unitCost > 0 ? params.unitCost : product.costPrice,
    updatedAt: now,
  };

  const updatedProducts = products.map((p) => (p.id === product.id ? updatedProduct : p));
  const updatedMovements = [movement, ...movements];

  saveStoredProducts(updatedProducts);
  saveStoredMovements(updatedMovements);

  return {
    products: updatedProducts,
    movements: updatedMovements,
    updatedProduct,
    movement,
  };
}

// ==========================================
// INVENTORY STATS & COMPUTED METRICS
// ==========================================

export interface InventoryStats {
  totalSkus: number;
  totalUnits: number;
  totalCostValue: number;
  totalSaleValue: number;
  potentialProfit: number;
  lowStockCount: number;
  outOfStockCount: number;
  healthyCount: number;
}

export function computeInventoryStats(products: Product[]): InventoryStats {
  let totalUnits = 0;
  let totalCostValue = 0;
  let totalSaleValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let healthyCount = 0;

  for (const p of products) {
    const qty = Math.max(0, p.currentStock || 0);
    totalUnits += qty;
    totalCostValue += qty * (p.costPrice || 0);
    totalSaleValue += qty * (p.salePrice || 0);

    if (qty <= 0) {
      outOfStockCount++;
    } else if (qty <= p.minStock) {
      lowStockCount++;
    } else {
      healthyCount++;
    }
  }

  const potentialProfit = Math.max(0, totalSaleValue - totalCostValue);

  return {
    totalSkus: products.length,
    totalUnits,
    totalCostValue,
    totalSaleValue,
    potentialProfit,
    lowStockCount,
    outOfStockCount,
    healthyCount,
  };
}

// ==========================================
// FULL DATABASE BACKUP & RESTORATION
// ==========================================

export function exportFullDatabase(orders: ServiceOrder[], settings: WorkshopSettings): DatabaseBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    products: getStoredProducts(),
    movements: getStoredMovements(),
    orders,
    workshopSettings: settings,
    suggestions: getAllSuggestions(),
  };
}

export function downloadDatabaseBackupFile(orders: ServiceOrder[], settings: WorkshopSettings): void {
  const data = exportFullDatabase(orders, settings);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  a.href = url;
  a.download = `autofix_backup_${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importFullDatabaseBackup(backupJsonString: string): {
  success: boolean;
  message: string;
  backup?: DatabaseBackup;
} {
  try {
    const data = JSON.parse(backupJsonString);
    if (!data || typeof data !== 'object') {
      return { success: false, message: 'Arquivo de backup inválido.' };
    }

    if (Array.isArray(data.products)) {
      saveStoredProducts(data.products);
    }
    if (Array.isArray(data.movements)) {
      saveStoredMovements(data.movements);
    }
    if (Array.isArray(data.orders)) {
      localStorage.setItem(DB_KEYS.SERVICE_ORDERS, JSON.stringify(data.orders));
    }
    if (data.workshopSettings) {
      localStorage.setItem(DB_KEYS.WORKSHOP_SETTINGS, JSON.stringify(data.workshopSettings));
    }
    if (Array.isArray(data.suggestions)) {
      saveAllSuggestions(data.suggestions);
    }

    return {
      success: true,
      message: 'Banco de dados restaurado com sucesso!',
      backup: data,
    };
  } catch (err) {
    return {
      success: false,
      message: `Erro ao processar arquivo: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

// ==========================================
// SYSTEM RESET / WIPE ALL DATA
// ==========================================

export const BLANK_WORKSHOP_SETTINGS: WorkshopSettings = {
  name: '',
  tradeName: 'Minha Oficina',
  cnpj: '',
  phone: '',
  whatsapp: '',
  email: '',
  address: '',
  city: '',
  state: '',
  pixKey: '',
  pixKeyType: 'CNPJ',
  defaultWarrantyDays: 90,
  termsAndConditions: 'Garantia de 90 dias para mão de obra conforme Código de Defesa do Consumidor.',
};

/**
 * Apaga completamente todos os registros do sistema:
 * - Ordens de Serviço (0 ordens)
 * - Produtos em estoque (0 peças)
 * - Histórico de movimentações (0 logs)
 * - Rascunhos e contadores
 * - Sugestões dinâmicas memorizadas
 * - Restaura dados da oficina em branco para preenchimento
 */
export function wipeAllDatabaseToBlank(): WorkshopSettings {
  try {
    // 1. Limpa Produtos e Estoque
    localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify([]));
    localStorage.setItem(DB_KEYS.MOVEMENTS, JSON.stringify([]));

    // 2. Limpa Ordens de Serviço
    localStorage.setItem(DB_KEYS.SERVICE_ORDERS, JSON.stringify([]));

    // 3. Limpa Rascunhos e Contadores
    localStorage.removeItem(DB_KEYS.DRAFT_OS);
    localStorage.removeItem(DB_KEYS.LAST_OS_NUMBER);

    // 4. Limpa Sugestões e Memória Pré-escrita
    wipeAllSuggestions();

    // 5. Reseta Dados da Oficina
    localStorage.setItem(DB_KEYS.WORKSHOP_SETTINGS, JSON.stringify(BLANK_WORKSHOP_SETTINGS));

    return BLANK_WORKSHOP_SETTINGS;
  } catch (err) {
    console.error('Erro ao reiniciar banco de dados:', err);
    return BLANK_WORKSHOP_SETTINGS;
  }
}


