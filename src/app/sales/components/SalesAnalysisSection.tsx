'use client'

// Sales Analysis Section: Tabbed chart views (Por Cliente, Por Familia, Mapa de Calor)

import { useState, useMemo } from 'react'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ClientMonthlyChart } from './ClientMonthlyChart'
import { FamilyMonthlyChart } from './FamilyMonthlyChart'
import { ClientHeatmap } from './ClientHeatmap'
import type { SalesAnalysisData } from '@/lib/sales/analysis-data'

const ALL = '__todos__'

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
  const [selectedClient, setSelectedClient] = useState<string>(ALL)
  const [selectedFamily, setSelectedFamily] = useState<string>(ALL)

  // Aggregate all clients into one dataset for "Todos" in client tab
  const allClientsData = useMemo(() => {
    const merged: Array<{ month: number; familia: string; tons: number }> = []
    for (const entries of Object.values(analysisData.clientMonthlyByFamilia)) {
      for (const e of entries) {
        const existing = merged.find((m) => m.month === e.month && m.familia === e.familia)
        if (existing) {
          existing.tons += e.tons
        } else {
          merged.push({ ...e })
        }
      }
    }
    return merged
  }, [analysisData.clientMonthlyByFamilia])

  const allClientsPriorYear = useMemo(() => {
    const merged: Array<{ month: number; tons: number }> = []
    for (const entries of Object.values(analysisData.clientPriorYearMonthly || {})) {
      for (const e of entries) {
        const existing = merged.find((m) => m.month === e.month)
        if (existing) {
          existing.tons += e.tons
        } else {
          merged.push({ ...e })
        }
      }
    }
    return merged
  }, [analysisData.clientPriorYearMonthly])

  // Aggregate all familias into one dataset for "Todos" in family tab
  const allFamiliasData = useMemo(() => {
    const merged: Array<{ month: number; client: string; tons: number; priorYearTons: number }> = []
    for (const entries of Object.values(analysisData.familyMonthlyByClient)) {
      for (const e of entries) {
        const existing = merged.find((m) => m.month === e.month && m.client === e.client)
        if (existing) {
          existing.tons += e.tons
          existing.priorYearTons += e.priorYearTons
        } else {
          merged.push({ ...e })
        }
      }
    }
    // Apply top 5 + Otros collapse
    const clientTotals: Record<string, number> = {}
    for (const e of merged) {
      clientTotals[e.client] = (clientTotals[e.client] || 0) + e.tons
    }
    const top5 = Object.entries(clientTotals)
      .filter(([name]) => name !== 'Otros')
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name)
    const top5Set = new Set(top5)

    const collapsed: typeof merged = []
    const otrosMap: Record<number, { tons: number; priorYearTons: number }> = {}
    for (const e of merged) {
      if (top5Set.has(e.client)) {
        collapsed.push(e)
      } else {
        if (!otrosMap[e.month]) otrosMap[e.month] = { tons: 0, priorYearTons: 0 }
        otrosMap[e.month].tons += e.tons
        otrosMap[e.month].priorYearTons += e.priorYearTons
      }
    }
    for (const [month, totals] of Object.entries(otrosMap)) {
      if (totals.tons > 0 || totals.priorYearTons > 0) {
        collapsed.push({ month: Number(month), client: 'Otros', ...totals })
      }
    }
    return collapsed
  }, [analysisData.familyMonthlyByClient])

  // Aggregate all clients heatmap for "Todos"
  const allClientsHeatmap = useMemo(() => {
    const merged: Array<{ ancho: string; familia: string; tons: number }> = []
    for (const entries of Object.values(analysisData.clientHeatmapData)) {
      for (const e of entries) {
        const existing = merged.find((m) => m.ancho === e.ancho && m.familia === e.familia)
        if (existing) {
          existing.tons += e.tons
        } else {
          merged.push({ ...e })
        }
      }
    }
    return merged
  }, [analysisData.clientHeatmapData])

  const maxHeatmapValue = useMemo(() => {
    let max = 0
    const allData = selectedClient === ALL ? allClientsHeatmap : (analysisData.clientHeatmapData[selectedClient] || [])
    for (const entry of allData) {
      if (entry.tons > max) max = entry.tons
    }
    return max
  }, [analysisData, selectedClient, allClientsHeatmap])

  // Resolve current data based on selection
  const clientChartData = selectedClient === ALL
    ? allClientsData
    : analysisData.clientMonthlyByFamilia[selectedClient]
  const clientPYData = selectedClient === ALL
    ? allClientsPriorYear
    : analysisData.clientPriorYearMonthly?.[selectedClient]
  const clientLabel = selectedClient === ALL ? 'Todos los Clientes' : selectedClient

  const familyChartData = selectedFamily === ALL
    ? allFamiliasData
    : analysisData.familyMonthlyByClient[selectedFamily]
  const familyLabel = selectedFamily === ALL ? 'Todas las Familias' : selectedFamily

  const heatmapData = selectedClient === ALL
    ? allClientsHeatmap
    : analysisData.clientHeatmapData[selectedClient]
  const heatmapLabel = selectedClient === ALL ? 'Todos los Clientes' : selectedClient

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
            <Select value={selectedClient} onValueChange={(v) => setSelectedClient(v || ALL)}>
              <SelectTrigger className="w-72">
                <SelectValue placeholder="Seleccionar cliente" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>Todos</SelectItem>
                  {analysisData.uniqueClients.map((client) => (
                    <SelectItem key={client} value={client}>{client}</SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          {clientChartData && (
            <div>
              <h3 className="text-base font-semibold mb-3 text-slate-700">
                Ventas Mensuales por Familia: {clientLabel}
              </h3>
              <ClientMonthlyChart
                data={clientChartData}
                priorYearData={clientPYData}
                clientName={clientLabel}
              />
            </div>
          )}
        </div>
      )}

      {activeTab === 'family' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-slate-600">Familia:</label>
            <Select value={selectedFamily} onValueChange={(v) => setSelectedFamily(v || ALL)}>
              <SelectTrigger className="w-72">
                <SelectValue placeholder="Seleccionar familia" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>Todas</SelectItem>
                  {analysisData.uniqueFamilias.map((familia) => (
                    <SelectItem key={familia} value={familia}>{familia}</SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          {familyChartData && (
            <div>
              <h3 className="text-base font-semibold mb-3 text-slate-700">
                Ventas por Familia: {familyLabel}
              </h3>
              <FamilyMonthlyChart
                data={familyChartData}
                familyName={familyLabel}
              />
            </div>
          )}
        </div>
      )}

      {activeTab === 'heatmap' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-slate-600">Cliente:</label>
            <Select value={selectedClient} onValueChange={(v) => setSelectedClient(v || ALL)}>
              <SelectTrigger className="w-72">
                <SelectValue placeholder="Seleccionar cliente" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>Todos</SelectItem>
                  {analysisData.uniqueClients.map((client) => (
                    <SelectItem key={client} value={client}>{client}</SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          {heatmapData && (
            <ClientHeatmap
              data={heatmapData}
              clientName={heatmapLabel}
              maxValue={maxHeatmapValue}
            />
          )}
        </div>
      )}
    </div>
  )
}
