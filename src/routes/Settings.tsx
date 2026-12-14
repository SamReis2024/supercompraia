import { useState } from 'react';
import { Settings as SettingsIcon, Shield, Download, Trash2, Globe, Bell, Palette } from 'lucide-react';
import { useSettings, useUpdateSettings, useExportData, useDeleteData } from '../hooks';
import { Settings as SettingsType } from '../types';

const defaultSettings: Partial<SettingsType> = {
  currency: 'BRL',
  theme: 'system',
  budgetPeriod: 'monthly',
  notifications: true,
  privacy: {
    autoDelete: false,
    deleteAfterDays: 30
  }
};

export default function Settings() {
  const { data: settings } = useSettings();
  const updateSettings = useUpdateSettings();
  const exportData = useExportData();
  const deleteData = useDeleteData();
  const [activeTab, setActiveTab] = useState<'general' | 'privacy' | 'export'>('general');

  const currentSettings = settings || defaultSettings;

  const handleCurrencyChange = (currency: 'BRL' | 'USD' | 'EUR') => {
    updateSettings.mutate({ ...currentSettings, currency });
  };

  const handleNotificationsChange = (enabled: boolean) => {
    updateSettings.mutate({ ...currentSettings, notifications: enabled });
  };

  const handlePrivacyChange = (autoDelete: boolean, days: number) => {
    updateSettings.mutate({
      ...currentSettings,
      privacy: { autoDelete, deleteAfterDays: days }
    });
  };

  const handleExport = () => {
    exportData.mutate();
  };

  const handleDelete = async () => {
    if (window.confirm(
      'ATENÇÃO: Isso excluirá TODOS os seus dados permanentemente!\n\n' +
      'Esta ação não pode ser desfeita e inclui:\n' +
      '- Todos os produtos adicionados\n' +
      '- Histórico de compras\n' +
      '- Orçamento atual\n' +
      '- Configurações\n\n' +
      'Tem certeza que deseja continuar?'
    )) {
      await deleteData.mutate();
    }
  };

  if (!settings) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-900">Configurações</h2>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          Carregando...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900">Configurações</h2>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex space-x-1 mb-4">
          {(['general', 'privacy', 'export'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg transition-colors ${
                activeTab === tab
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {tab === 'general' && 'Geral'}
              {tab === 'privacy' && 'Privacidade'}
              {tab === 'export' && 'Exportar'}
            </button>
          ))}
        </div>

        {/* General Tab */}
        {activeTab === 'general' && (
          <div className="space-y-4">
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                <Globe className="w-4 h-4" />
                Moeda
              </label>
              <select
                value={currentSettings.currency}
                onChange={(e) => handleCurrencyChange(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="BRL">Real Brasileiro (R$)</option>
                <option value="USD">Dólar Americano (US$)</option>
                <option value="EUR">Euro (€)</option>
              </select>
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                <Palette className="w-4 h-4" />
                Período do orçamento
              </label>
              <select
                value={currentSettings.budgetPeriod}
                onChange={(e) => updateSettings.mutate({ ...currentSettings, budgetPeriod: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="weekly">Semanal</option>
                <option value="monthly">Mensal</option>
                <option value="custom">Personalizado</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">Notificações</label>
              </div>
              <button
                onClick={() => handleNotificationsChange(!currentSettings.notifications)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  currentSettings.notifications ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full transition-transform ${
                    currentSettings.notifications ? 'translate-x-5 bg-white' : 'translate-x-1 bg-gray-400'
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        {/* Privacy Tab */}
        {activeTab === 'privacy' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Proteção de dados</p>
                <p className="text-sm text-gray-600">
                  Suas informações são armazenadas localmente no seu dispositivo
                </p>
              </div>
              <Shield className="w-5 h-5 text-green-600" />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                <Bell className="w-4 h-4" />
                Limpeza automática
              </label>

              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">
                  {currentSettings.privacy?.autoDelete ? 'Ativado' : 'Desativado'}
                </span>
                <button
                  onClick={() => handlePrivacyChange(
                    !currentSettings.privacy?.autoDelete,
                    currentSettings.privacy?.deleteAfterDays || 30
                  )}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    currentSettings.privacy?.autoDelete ? 'bg-green-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full transition-transform ${
                      currentSettings.privacy?.autoDelete ? 'translate-x-5 bg-white' : 'translate-x-1 bg-gray-400'
                    }`}
                  />
                </button>
              </div>

              {currentSettings.privacy?.autoDelete && (
                <div>
                  <select
                    value={currentSettings.privacy.deleteAfterDays}
                    onChange={(e) => handlePrivacyChange(
                      true,
                      parseInt(e.target.value)
                    )}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    {[7, 14, 30, 60, 90].map(days => (
                      <option key={days} value={days}>
                        Excluir após {days} dias
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Export Tab */}
        {activeTab === 'export' && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-2">Exportar dados</h4>
              <p className="text-sm text-gray-600 mb-3">
                Exporte todos os seus dados para um arquivo JSON. Útil para backup ou migração.
              </p>
              <button
                onClick={handleExport}
                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
              >
                Gerar arquivo de exportação
              </button>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h4 className="font-medium text-red-900 mb-2">Excluir todos os dados</h4>
              <p className="text-sm text-red-700 mb-3">
                Esta ação excluirá permanentemente todas as suas informações.
              </p>
              <button
                onClick={handleDelete}
                className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700"
              >
                Excluir e remover tudo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}