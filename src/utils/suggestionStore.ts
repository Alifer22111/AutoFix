/**
 * Sistema de Autoaprendizado e Gerenciamento de Sugestões Pré-escritas Dinâmicas
 * Categorias: Clientes, Veículos, Mão de Obra/Serviços, Peças e Mecânicos
 */

export type SuggestionCategory = 'clients' | 'vehicles' | 'services' | 'parts' | 'mechanics';

export interface SuggestionItem {
  id: string;
  category: SuggestionCategory;
  text: string;
  secondaryText?: string; // ex: Placa, Telefone, Marca, CPF
  extraValue?: number;     // ex: Preço sugerido
  usageCount: number;
  lastUsedAt: string;
}

const STORAGE_KEY = 'autofix_dynamic_suggestions_v1';

// Termos padrão pré-cadastrados para enriquecer a experiência inicial da oficina
const DEFAULT_SUGGESTIONS: SuggestionItem[] = [
  // Mecânicos
  { id: 'mec-1', category: 'mechanics', text: 'Marcos Silva', usageCount: 15, lastUsedAt: '2026-10-30T00:00:00.000Z' },
  { id: 'mec-2', category: 'mechanics', text: 'Carlos Eduardo', usageCount: 12, lastUsedAt: '2026-10-30T00:00:00.000Z' },
  { id: 'mec-3', category: 'mechanics', text: 'André Santos', usageCount: 8, lastUsedAt: '2026-10-29T00:00:00.000Z' },
  { id: 'mec-4', category: 'mechanics', text: 'Lucas Ferreira', usageCount: 5, lastUsedAt: '2026-10-28T00:00:00.000Z' },

  // Mão de Obra e Serviços
  { id: 'srv-1', category: 'services', text: 'Revisão Geral e Diagnóstico Computadorizado', extraValue: 150, usageCount: 20, lastUsedAt: '2026-10-30T00:00:00.000Z' },
  { id: 'srv-2', category: 'services', text: 'Troca de Óleo do Motor e Filtros', extraValue: 80, usageCount: 25, lastUsedAt: '2026-10-30T00:00:00.000Z' },
  { id: 'srv-3', category: 'services', text: 'Substituição das Pastilhas e Discos de Freio', extraValue: 120, usageCount: 18, lastUsedAt: '2026-10-29T00:00:00.000Z' },
  { id: 'srv-4', category: 'services', text: 'Alinhamento 3D e Balanceamento das 4 Rodas', extraValue: 100, usageCount: 22, lastUsedAt: '2026-10-29T00:00:00.000Z' },
  { id: 'srv-5', category: 'services', text: 'Limpeza e Equalização de Bicos Injetores', extraValue: 140, usageCount: 14, lastUsedAt: '2026-10-28T00:00:00.000Z' },
  { id: 'srv-6', category: 'services', text: 'Troca do Kit de Correia Dentada e Tensor', extraValue: 250, usageCount: 9, lastUsedAt: '2026-10-27T00:00:00.000Z' },
  { id: 'srv-7', category: 'services', text: 'Higienização e Carga de Gás do Ar Condicionado', extraValue: 180, usageCount: 11, lastUsedAt: '2026-10-26T00:00:00.000Z' },
  { id: 'srv-8', category: 'services', text: 'Substituição de Amortecedores e Batentes Dianteiros', extraValue: 160, usageCount: 7, lastUsedAt: '2026-10-25T00:00:00.000Z' },

  // Veículos (Modelos comuns e referências)
  { id: 'veh-1', category: 'vehicles', text: 'Chevrolet Onix 1.0 Flex', secondaryText: 'Chevrolet', usageCount: 19, lastUsedAt: '2026-10-30T00:00:00.000Z' },
  { id: 'veh-2', category: 'vehicles', text: 'Hyundai HB20 1.0 Sense', secondaryText: 'Hyundai', usageCount: 16, lastUsedAt: '2026-10-30T00:00:00.000Z' },
  { id: 'veh-3', category: 'vehicles', text: 'Fiat Strada 1.3 Firefly', secondaryText: 'Fiat', usageCount: 14, lastUsedAt: '2026-10-29T00:00:00.000Z' },
  { id: 'veh-4', category: 'vehicles', text: 'Volkswagen Gol 1.6 MSI', secondaryText: 'Volkswagen', usageCount: 15, lastUsedAt: '2026-10-29T00:00:00.000Z' },
  { id: 'veh-5', category: 'vehicles', text: 'Toyota Corolla 2.0 Altis', secondaryText: 'Toyota', usageCount: 12, lastUsedAt: '2026-10-28T00:00:00.000Z' },
  { id: 'veh-6', category: 'vehicles', text: 'Honda Civic 2.0 EXL', secondaryText: 'Honda', usageCount: 10, lastUsedAt: '2026-10-27T00:00:00.000Z' },
  { id: 'veh-7', category: 'vehicles', text: 'Jeep Renegade 1.3 Turbo', secondaryText: 'Jeep', usageCount: 9, lastUsedAt: '2026-10-26T00:00:00.000Z' },
  { id: 'veh-8', category: 'vehicles', text: 'Ford Ka 1.0 Ti-VCT', secondaryText: 'Ford', usageCount: 8, lastUsedAt: '2026-10-25T00:00:00.000Z' },

  // Peças e Componentes
  { id: 'prt-1', category: 'parts', text: 'Óleo Sintético 5W30 1L', secondaryText: 'Lubrax / Castrol', extraValue: 48, usageCount: 28, lastUsedAt: '2026-10-30T00:00:00.000Z' },
  { id: 'prt-2', category: 'parts', text: 'Filtro de Óleo do Motor', secondaryText: 'Tecfil / Mann', extraValue: 35, usageCount: 26, lastUsedAt: '2026-10-30T00:00:00.000Z' },
  { id: 'prt-3', category: 'parts', text: 'Jogo de Pastilhas de Freio Dianteiro', secondaryText: 'Fras-le / Cobreq', extraValue: 145, usageCount: 19, lastUsedAt: '2026-10-29T00:00:00.000Z' },
  { id: 'prt-4', category: 'parts', text: 'Filtro de Combustível Flex', secondaryText: 'Fram / Bosch', extraValue: 32, usageCount: 17, lastUsedAt: '2026-10-29T00:00:00.000Z' },
  { id: 'prt-5', category: 'parts', text: 'Filtro de Cabine (Ar Condicionado)', secondaryText: 'Tecfil', extraValue: 42, usageCount: 15, lastUsedAt: '2026-10-28T00:00:00.000Z' },
  { id: 'prt-6', category: 'parts', text: 'Fluido de Freio DOT 4 500ml', secondaryText: 'Varga / Bosch', extraValue: 38, usageCount: 14, lastUsedAt: '2026-10-27T00:00:00.000Z' },
  { id: 'prt-7', category: 'parts', text: 'Vela de Ignição Green (Jogo 4 un)', secondaryText: 'NGK', extraValue: 120, usageCount: 11, lastUsedAt: '2026-10-26T00:00:00.000Z' },
  { id: 'prt-8', category: 'parts', text: 'Correia Poly-V / Dentada', secondaryText: 'Continental / Gates', extraValue: 85, usageCount: 9, lastUsedAt: '2026-10-25T00:00:00.000Z' },

  // Clientes frequentes cadastrados
  { id: 'cli-1', category: 'clients', text: 'Rodrigo Albuquerque', secondaryText: '(11) 98765-4321', usageCount: 8, lastUsedAt: '2026-10-30T00:00:00.000Z' },
  { id: 'cli-2', category: 'clients', text: 'Mariana Costa Pereira', secondaryText: '(11) 99123-4567', usageCount: 6, lastUsedAt: '2026-10-29T00:00:00.000Z' },
  { id: 'cli-3', category: 'clients', text: 'Transportadora Silva & Cia Ltda', secondaryText: '12.345.678/0001-90', usageCount: 10, lastUsedAt: '2026-10-28T00:00:00.000Z' },
  { id: 'cli-4', category: 'clients', text: 'Felipe Mendes Souza', secondaryText: '(11) 97654-3210', usageCount: 5, lastUsedAt: '2026-10-27T00:00:00.000Z' },
];

/**
 * Lê todos os termos salvos
 */
export function getAllSuggestions(): SuggestionItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SUGGESTIONS));
      return DEFAULT_SUGGESTIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_SUGGESTIONS;
  } catch (err) {
    console.error('Erro ao ler sugestões pré-escritas:', err);
    return DEFAULT_SUGGESTIONS;
  }
}

/**
 * Salva a lista de sugestões
 */
export function saveAllSuggestions(items: SuggestionItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.error('Erro ao salvar sugestões:', err);
  }
}

/**
 * Retorna sugestões filtradas por categoria ordenadas por frequência de uso e recência
 */
export function getSuggestionsByCategory(category: SuggestionCategory): SuggestionItem[] {
  const all = getAllSuggestions();
  return all
    .filter((item) => item.category === category)
    .sort((a, b) => {
      if (b.usageCount !== a.usageCount) {
        return b.usageCount - a.usageCount;
      }
      return new Date(b.lastUsedAt).getTime() - new Date(a.lastUsedAt).getTime();
    });
}

/**
 * Normaliza string para busca sem acentos e minúscula
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Busca sugestões com filtro de texto em tempo real
 */
export function querySuggestions(
  category: SuggestionCategory,
  query: string,
  limit: number = 8
): SuggestionItem[] {
  const list = getSuggestionsByCategory(category);
  const normalizedQuery = normalizeText(query);

  if (!normalizedQuery) {
    return list.slice(0, limit);
  }

  return list
    .filter((item) => {
      const matchMain = normalizeText(item.text).includes(normalizedQuery);
      const matchSec = item.secondaryText ? normalizeText(item.secondaryText).includes(normalizedQuery) : false;
      return matchMain || matchSec;
    })
    .slice(0, limit);
}

/**
 * Memoriza/aprende automaticamente um termo usado no formulário
 */
export function learnSuggestion(
  category: SuggestionCategory,
  text: string,
  extra?: { secondaryText?: string; extraValue?: number }
): SuggestionItem[] {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length < 2) return getAllSuggestions();

  const all = getAllSuggestions();
  const normalizedNew = normalizeText(trimmed);

  const existingIndex = all.findIndex(
    (item) => item.category === category && normalizeText(item.text) === normalizedNew
  );

  const now = new Date().toISOString();

  if (existingIndex >= 0) {
    // Atualiza termo existente com novo uso e dados atualizados
    const current = all[existingIndex];
    all[existingIndex] = {
      ...current,
      usageCount: current.usageCount + 1,
      lastUsedAt: now,
      secondaryText: extra?.secondaryText?.trim() || current.secondaryText,
      extraValue: extra?.extraValue !== undefined && extra.extraValue > 0 ? extra.extraValue : current.extraValue,
    };
  } else {
    // Insere novo termo aprendido
    const newItem: SuggestionItem = {
      id: `sug-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      category,
      text: trimmed,
      secondaryText: extra?.secondaryText?.trim() || undefined,
      extraValue: extra?.extraValue !== undefined && extra.extraValue > 0 ? extra.extraValue : undefined,
      usageCount: 1,
      lastUsedAt: now,
    };
    all.unshift(newItem);
  }

  saveAllSuggestions(all);
  return all;
}

/**
 * Remove um termo salvo específico
 */
export function removeSuggestion(id: string): SuggestionItem[] {
  const all = getAllSuggestions();
  const updated = all.filter((item) => item.id !== id);
  saveAllSuggestions(updated);
  return updated;
}

/**
 * Limpa todos os termos de uma categoria específica
 */
export function clearCategorySuggestions(category: SuggestionCategory): SuggestionItem[] {
  const all = getAllSuggestions();
  const updated = all.filter((item) => item.category !== category);
  saveAllSuggestions(updated);
  return updated;
}

/**
 * Restaura sugestões de fábrica
 */
export function resetSuggestionsToDefault(): SuggestionItem[] {
  saveAllSuggestions(DEFAULT_SUGGESTIONS);
  return DEFAULT_SUGGESTIONS;
}

/**
 * Limpa todas as sugestões (banco zerado)
 */
export function wipeAllSuggestions(): void {
  saveAllSuggestions([]);
}
