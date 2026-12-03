import React, { useState, useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ServiceOrder, WorkshopSettings, UserAccount, OSStatus, NavigationTab } from './types';
import { 
  getSavedServiceOrders, 
  saveServiceOrders, 
  getWorkshopSettings, 
  saveWorkshopSettings, 
  getCurrentUser, 
  saveCurrentUser, 
  getNextOSNumber,
  getStoredProducts,
  computeInventoryStats,
  wipeAllDatabaseToBlank
} from './utils/storage';
import { AuthScreen } from './components/AuthScreen';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { ServiceOrderForm } from './components/ServiceOrderForm';
import { ServiceOrderList } from './components/ServiceOrderList';
import { InventoryManager } from './components/InventoryManager';
import { WhatsAppShareModal } from './components/WhatsAppShareModal';
import { ClientPublicViewModal } from './components/ClientPublicViewModal';
import { WorkshopSettingsModal } from './components/WorkshopSettingsModal';

export default function App() {
  // App state
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => getCurrentUser());
  const [workshopSettings, setWorkshopSettings] = useState<WorkshopSettings>(() => getWorkshopSettings());
  const [orders, setOrders] = useState<ServiceOrder[]>(() => getSavedServiceOrders());
  
  // Navigation & Modals
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');
  const [editingOrder, setEditingOrder] = useState<ServiceOrder | null>(null);
  const [whatsAppModalOrder, setWhatsAppModalOrder] = useState<ServiceOrder | null>(null);
  const [clientViewOrder, setClientViewOrder] = useState<ServiceOrder | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  
  // Inventory alert status for Navbar
  const [stockAlertCount, setStockAlertCount] = useState<number>(() => {
    const stats = computeInventoryStats(getStoredProducts());
    return stats.lowStockCount + stats.outOfStockCount;
  });

  const refreshStockAlerts = () => {
    const stats = computeInventoryStats(getStoredProducts());
    setStockAlertCount(stats.lowStockCount + stats.outOfStockCount);
  };

  // Check URL query for public client view link (e.g. ?view_os=os-1001)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const viewOsId = urlParams.get('view_os');
    if (viewOsId) {
      const found = orders.find((o) => o.id === viewOsId || String(o.osNumber) === viewOsId);
      if (found) {
        setClientViewOrder(found);
      }
    }
  }, [orders]);

  // Synchronize orders to storage whenever orders update
  const handleSaveOrder = (orderToSave: ServiceOrder) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === orderToSave.id);
      let updated: ServiceOrder[];
      if (exists) {
        updated = prev.map((o) => (o.id === orderToSave.id ? orderToSave : o));
      } else {
        updated = [orderToSave, ...prev];
      }
      saveServiceOrders(updated);
      return updated;
    });
  };

  const handleUpdateStatus = (orderId: string, newStatus: OSStatus) => {
    setOrders((prev) => {
      const updated = prev.map((o) => (o.id === orderId ? { ...o, status: newStatus, updatedAt: new Date().toISOString() } : o));
      saveServiceOrders(updated);
      return updated;
    });
  };

  const handleDeleteOrder = (orderId: string) => {
    setOrders((prev) => {
      const updated = prev.filter((o) => o.id !== orderId);
      saveServiceOrders(updated);
      return updated;
    });
    if (editingOrder?.id === orderId) {
      setEditingOrder(null);
    }
  };

  const handleDuplicateOrder = (order: ServiceOrder) => {
    const nextNum = getNextOSNumber(orders);
    const duplicated: ServiceOrder = {
      ...order,
      id: `os-${Date.now()}`,
      osNumber: nextNum,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      entryDate: new Date().toISOString().split('T')[0],
      expectedDeliveryDate: undefined,
      completionDate: undefined,
      status: 'pendente',
    };
    handleSaveOrder(duplicated);
    setEditingOrder(duplicated);
    setCurrentTab('new_os');
  };

  const handleEditOrder = (order: ServiceOrder) => {
    setEditingOrder(order);
    setCurrentTab('new_os');
  };

  const handleNewOS = () => {
    setEditingOrder(null);
    setCurrentTab('new_os');
  };

  const handleSaveSettings = (newSettings: WorkshopSettings) => {
    setWorkshopSettings(newSettings);
    saveWorkshopSettings(newSettings);
  };

  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  const handleResetAllData = () => {
    const cleanSettings = wipeAllDatabaseToBlank();
    setOrders([]);
    setWorkshopSettings(cleanSettings);
    setStockAlertCount(0);
    setEditingOrder(null);
    setCurrentTab('dashboard');
    setResetSuccessMessage('Sistema reiniciado com sucesso! Todas as Ordens, Peças e Dados foram zerados.');
    setTimeout(() => {
      setResetSuccessMessage(null);
    }, 7000);
  };

  const handleLogin = (user: UserAccount) => {
    setCurrentUser(user);
    saveCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    saveCurrentUser(null);
  };

  // If user is not logged in, render the Auth/Login screen
  if (!currentUser) {
    return <AuthScreen onLogin={handleLogin} />;
  }

  const pendingCount = orders.filter((o) => o.status === 'pendente').length;
  const nextNumber = getNextOSNumber(orders);

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-slate-800 flex flex-col selection:bg-blue-600 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          refreshStockAlerts();
          if (tab === 'settings') {
            setSettingsModalOpen(true);
          } else {
            if (tab === 'new_os' && currentTab !== 'new_os') {
              setEditingOrder(null);
            }
            setCurrentTab(tab);
          }
        }}
        pendingCount={pendingCount}
        lowStockCount={stockAlertCount}
        currentUser={currentUser}
        workshopSettings={workshopSettings}
        onLogout={handleLogout}
      />

      {/* Main Container Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        {resetSuccessMessage && (
          <div className="mb-4 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs px-4 py-3 rounded-lg flex items-center justify-between shadow-xs animate-in fade-in duration-200">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <p className="font-bold text-emerald-950">Sistema Zerado com Sucesso</p>
                <p className="text-emerald-800 text-[11px]">{resetSuccessMessage}</p>
              </div>
            </div>
            <button
              onClick={() => setResetSuccessMessage(null)}
              className="text-emerald-700 hover:text-emerald-950 font-bold p-1 rounded hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {currentTab === 'dashboard' && (
          <Dashboard
            orders={orders}
            workshopSettings={workshopSettings}
            onNewOS={handleNewOS}
            onEditOS={handleEditOrder}
            onOpenWhatsApp={(o) => setWhatsAppModalOrder(o)}
            onOpenClientView={(o) => setClientViewOrder(o)}
            onViewAllOrders={() => setCurrentTab('os_list')}
            onUpdateStatus={handleUpdateStatus}
          />
        )}

        {currentTab === 'new_os' && (
          <ServiceOrderForm
            key={editingOrder ? editingOrder.id : 'new-form'}
            initialOrder={editingOrder}
            onSave={handleSaveOrder}
            onOpenWhatsAppModal={(o) => setWhatsAppModalOrder(o)}
            onOpenClientView={(o) => setClientViewOrder(o)}
            workshopSettings={workshopSettings}
            nextOSNumber={nextNumber}
          />
        )}

        {currentTab === 'os_list' && (
          <ServiceOrderList
            orders={orders}
            workshopSettings={workshopSettings}
            onNewOS={handleNewOS}
            onEditOS={handleEditOrder}
            onOpenWhatsApp={(o) => setWhatsAppModalOrder(o)}
            onOpenClientView={(o) => setClientViewOrder(o)}
            onDuplicateOS={handleDuplicateOrder}
            onDeleteOS={handleDeleteOrder}
            onUpdateStatus={handleUpdateStatus}
          />
        )}

        {currentTab === 'inventory' && (
          <InventoryManager
            currentUser={currentUser}
            orders={orders}
            workshopSettings={workshopSettings}
            onRefreshOrders={() => setOrders(getSavedServiceOrders())}
            onNavigateToNewOS={handleNewOS}
          />
        )}
      </main>

      {/* High Density Status Footer */}
      <footer className="no-print bg-white border-t border-slate-200 text-xs text-slate-500 py-2.5 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-700">{workshopSettings.tradeName || workshopSettings.name}</span>
            <span className="text-slate-300">•</span>
            <span>AutoFix Pro v2.4</span>
            <span className="text-slate-300">•</span>
            <span className="text-emerald-600 font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
              Sistema Online & Sincronizado
            </span>
          </div>
          <div className="flex items-center gap-3 text-slate-400">
            <span>Ordens Totais: <strong className="text-slate-700">{orders.length}</strong></span>
            <span>Pendentes: <strong className="text-amber-600">{pendingCount}</strong></span>
          </div>
        </div>
      </footer>

      {/* WhatsApp Share / Auto Send Modal */}
      <WhatsAppShareModal
        order={whatsAppModalOrder}
        workshopSettings={workshopSettings}
        isOpen={Boolean(whatsAppModalOrder)}
        onClose={() => setWhatsAppModalOrder(null)}
      />

      {/* Public Client Digital Invoice View Modal */}
      <ClientPublicViewModal
        order={clientViewOrder}
        workshopSettings={workshopSettings}
        isOpen={Boolean(clientViewOrder)}
        onClose={() => {
          setClientViewOrder(null);
          // clean URL query if needed
          if (window.location.search.includes('view_os')) {
            window.history.replaceState({}, '', window.location.pathname);
          }
        }}
      />

      {/* Workshop Settings Modal */}
      <WorkshopSettingsModal
        settings={workshopSettings}
        orders={orders}
        onSave={handleSaveSettings}
        onResetAll={handleResetAllData}
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
      />
    </div>
  );
}
