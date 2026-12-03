import { ServiceOrder, WorkshopSettings, UserAccount } from '../types';
import { INITIAL_SERVICE_ORDERS, DEFAULT_WORKSHOP_SETTINGS, DEMO_USERS } from '../data/initialData';

const STORAGE_KEYS = {
  SERVICE_ORDERS: 'autofix_service_orders_v1',
  WORKSHOP_SETTINGS: 'autofix_workshop_settings_v1',
  CURRENT_USER: 'autofix_current_user_v1',
  LAST_OS_NUMBER: 'autofix_last_os_number_v1',
  DRAFT_OS: 'autofix_draft_os_v1',
};

export * from '../db/database';

// Initializer
export function getSavedServiceOrders(): ServiceOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SERVICE_ORDERS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SERVICE_ORDERS, JSON.stringify(INITIAL_SERVICE_ORDERS));
      return INITIAL_SERVICE_ORDERS;
    }
    return JSON.parse(raw);
  } catch (error) {
    console.error('Error reading service orders:', error);
    return INITIAL_SERVICE_ORDERS;
  }
}

export function saveServiceOrders(orders: ServiceOrder[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SERVICE_ORDERS, JSON.stringify(orders));
  } catch (error) {
    console.error('Error saving service orders:', error);
  }
}

export function getWorkshopSettings(): WorkshopSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WORKSHOP_SETTINGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.WORKSHOP_SETTINGS, JSON.stringify(DEFAULT_WORKSHOP_SETTINGS));
      return DEFAULT_WORKSHOP_SETTINGS;
    }
    return { ...DEFAULT_WORKSHOP_SETTINGS, ...JSON.parse(raw) };
  } catch (error) {
    console.error('Error reading workshop settings:', error);
    return DEFAULT_WORKSHOP_SETTINGS;
  }
}

export function saveWorkshopSettings(settings: WorkshopSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WORKSHOP_SETTINGS, JSON.stringify(settings));
  } catch (error) {
    console.error('Error saving workshop settings:', error);
  }
}

export function getCurrentUser(): UserAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!raw) {
      // Default to demo admin
      return DEMO_USERS[0];
    }
    return JSON.parse(raw);
  } catch {
    return DEMO_USERS[0];
  }
}

export function saveCurrentUser(user: UserAccount | null): void {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  } catch (error) {
    console.error('Error saving current user:', error);
  }
}

export function getNextOSNumber(orders: ServiceOrder[]): number {
  if (!orders || orders.length === 0) return 1001;
  const maxNum = Math.max(...orders.map((o) => o.osNumber || 1000));
  return maxNum + 1;
}

export function getDraftOS(): Partial<ServiceOrder> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DRAFT_OS);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveDraftOS(draft: Partial<ServiceOrder> | null): void {
  try {
    if (draft) {
      localStorage.setItem(STORAGE_KEYS.DRAFT_OS, JSON.stringify(draft));
    } else {
      localStorage.removeItem(STORAGE_KEYS.DRAFT_OS);
    }
  } catch (error) {
    console.error('Error saving draft OS:', error);
  }
}
