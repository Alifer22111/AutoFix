export type OSStatus = 'pendente' | 'em_andamento' | 'aguardando_pecas' | 'concluido' | 'entregue' | 'cancelado';

export interface PartItem {
  id: string;
  name: string;
  code?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface LaborItem {
  id: string;
  description: string;
  mechanic?: string;
  hours?: number;
  price: number;
}

export interface ClientInfo {
  name: string;
  phone?: string;
  document?: string; // CPF or CNPJ
  email?: string;
  address?: string;
}

export interface VehicleInfo {
  carName: string; // Ex: Civic, Onix, Gol, Corolla...
  plate: string;   // Ex: BRA2E19 or ABC-1234
  km?: number | string; // Ex: 45200
  model?: string;
  year?: string;
  fuel?: 'Flex' | 'Gasolina' | 'Etanol' | 'Diesel' | 'Híbrido' | 'Elétrico';
  color?: string;
}

export interface ServiceOrder {
  id: string;
  osNumber: number;
  createdAt: string; // ISO String
  updatedAt: string; // ISO String
  entryDate: string; // YYYY-MM-DD
  expectedDeliveryDate?: string; // YYYY-MM-DD
  completionDate?: string;
  
  status: OSStatus;
  
  client: ClientInfo;
  vehicle: VehicleInfo;
  
  serviceNotes: string; // Observações de serviço / Diagnóstico / Queixa do cliente
  internalNotes?: string;
  
  parts?: PartItem[];
  laborItems: LaborItem[];
  
  totalLabor: number;
  totalParts?: number;
  discountType: 'fixed' | 'percent';
  discountValue: number;
  calculatedDiscount: number;
  totalAmount: number;
  
  paymentMethod?: 'pix' | 'cartao_credito' | 'cartao_debito' | 'dinheiro' | 'boleto' | 'a_prazo' | 'outro';
  paymentStatus?: 'pendente' | 'parcial' | 'pago';
  pixKeyUsed?: string;
  
  mechanicResponsible?: string;
}

export interface WorkshopSettings {
  name: string;
  tradeName: string;
  cnpj: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pixKey: string;
  pixKeyType: 'CPF' | 'CNPJ' | 'Email' | 'Telefone' | 'Aleatória';
  defaultWarrantyDays: number;
  termsAndConditions: string;
  logoUrl?: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'mechanic' | 'receptionist';
  avatarUrl?: string;
}

export interface OSFilterOptions {
  searchQuery: string;
  status: OSStatus | 'all';
  dateRange: 'all' | 'today' | 'this_week' | 'this_month' | 'last_month' | 'custom';
  startDate?: string;
  endDate?: string;
  sortBy: 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc' | 'os_number_desc' | 'client_name';
}

export type NavigationTab = 'dashboard' | 'new_os' | 'os_list' | 'inventory' | 'settings';

export interface Product {
  id: string;
  code: string; // Código / SKU / Referência
  name: string; // Nome da peça
  category: string; // Categoria (Óleos, Freios, Filtros, etc.)
  brand: string; // Fabricante / Marca (Bosch, Fras-le, etc.)
  location?: string; // Prateleira / Localização física
  unit: string; // un, L, kit, jogo, par, m
  costPrice: number; // Preço de custo (R$)
  salePrice: number; // Preço de venda (R$)
  currentStock: number; // Quantidade atual em estoque
  minStock: number; // Estoque mínimo para disparo de alerta
  supplier?: string; // Fornecedor
  notes?: string; // Observações / aplicações
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  productCode?: string;
  type: 'entry' | 'exit' | 'adjustment';
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string; // Motivo da movimentação
  orderId?: string; // Vínculo com OS (opcional)
  unitCost?: number; // Custo unitário da entrada
  userName: string; // Usuário que realizou a operação
  date: string; // ISO
}

export interface DatabaseBackup {
  version: number;
  exportedAt: string;
  products: Product[];
  movements: StockMovement[];
  orders: ServiceOrder[];
  workshopSettings: WorkshopSettings;
  suggestions?: import('./utils/suggestionStore').SuggestionItem[];
}

