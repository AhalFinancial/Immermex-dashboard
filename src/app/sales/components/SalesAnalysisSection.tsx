'use client'

// Sales Analysis Section: Tabbed chart views (Por Cliente, Por Familia, Mapa de Calor)

import { useState, useMemo } from 'react'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ClientMonthlyChart } from './ClientMonthlyChart'
import { FamilyMonthlyChart } from './FamilyMonthlyChart'
import { ClientHeatmap } from './ClientHeatmap'
import type { SalesAnalysisData } from '@/lib/sales/analysis-data'

interface SalesAnalysisSectionProps {
  analysisData: SalesAnalysisData
}

const TABS = [
  { id: 'client', label: 'Por Cliente' },
  { id: 'family', label: 'Por Familia' },
  { id: 'heatmap', label: 'Mapa de Calor' },
] as const

type TabId = typeof TABS[number]['id']

export function SalesAnalysisSection({ analysisData }: SalesAnalysisSectionProps) {
  const [activeTab, setActiveTab] = useState<TabId>('client')
  const [selectedClient, setSelectedClient] = useState<string>(
    analysisData.uniqueClients[0] || ''
  )
  const [selectedFamily, setSelectedFamily] = useState<string>(
    analysisData.uniqueFamilias[0] || ''
  )

  const maxHeatmapValue = useMemo(() => {
    let max = 0
    for (const client of analysisData.uniqueClients) {
      const clientData = analysisData.clientHeatmapData[client] || []
      for (const entry of clientData) {
        if (entry.tons > max) max = entry.tons
      }
    }
    return max
  }, [analysisData])

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-6">Analisis Detallado de Ventas</h2>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-slate-200 mb-6">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors relative ${
              activeTab === tab.id
                ? 'text-blue-600'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.label}
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'client' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-slate-600">Cliente:</label>
            <Select value={selectedClient} onValueChange={(v) => setSelectedClient(v || '')}>
              <SelectTrigger className="w-72">
                <SelectValue placeholder="Seleccionar cliente" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {analysisData.uniqueClients.map((client) => (
                    <SelectItem key={client} value={client}>{client}</SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          {selectedClient && analysisData.clientMonthlyByFamilia[selectedClient] && (
            <div>
              <h3 className="text-base font-semibold mb-3 text-slate-700">
                Ventas Mensuales por Familia: {selectedClient}
              </h3>
              <ClientMonthlyChart
                data={analysisData.clientMonthlyByFamilia[selectedClient]}
                priorYearData={analysisData.clientPriorYearMonthly?.[selectedClient]}
                clientName={selectedClient}
              />
            </div>
          )}
        </div>
      )}

      {activeTab === 'family' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-slate-600">Familia:</label>
            <Select value={selectedFamily} onValueChange={(v) => setSelectedFamily(v || '')}>
              <SelectTrigger className="w-72">
                <SelectValue placeholder="Seleccionar familia" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {analysisData.uniqueFamilias.map((familia) => (
                    <SelectItem key={familia} value={familia}>{familia}</SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          {selectedFamily && analysisData.familyMonthlyByClient[selectedFamily] && (
            <div>
              <h3 className="text-base font-semibold mb-3 text-slate-700">
                Ventas por Familia: {selectedFamily}
              </h3>
              <FamilyMonthlyChart
                data={analysisData.familyMonthlyByClient[selectedFamily]}
                familyName={selectedFamily}
              />
            </div>
          )}
        </div>
      )}

      {activeTab === 'heatmap' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-slate-600">Cliente:</label>
            <Select value={selectedClient} onValueChange={(v) => setSelectedClient(v || '')}>
              <SelectTrigger className="w-72">
                <SelectValue placeholder="Seleccionar cliente" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {analysisData.uniqueClients.map((client) => (
                    <SelectItem key={client} value={client}>{client}</SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          {selectedClient && analysisData.clientHeatmapData[selectedClient] && (
            <ClientHeatmap
              data={analysisData.clientHeatmapData[selectedClient]}
              clientName={selectedClient}
              maxValue={maxHeatmapValue}
            />
          )}
        </div>
      )}
    </div>
  )
}
