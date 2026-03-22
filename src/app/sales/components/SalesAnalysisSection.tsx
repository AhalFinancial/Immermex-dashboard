'use client'

// Sales Analysis Section: Tabbed chart views (Por Cliente, Por Familia, Mapa de Calor)

import { useState, useMemo } from 'react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ClientMonthlyChart } from './ClientMonthlyChart'
import { FamilyMonthlyChart } from './FamilyMonthlyChart'
import { ClientHeatmap } from './ClientHeatmap'
import type { SalesAnalysisData } from '@/lib/sales/analysis-data'

interface SalesAnalysisSectionProps {
  analysisData: SalesAnalysisData
}

export function SalesAnalysisSection({ analysisData }: SalesAnalysisSectionProps) {
  const [selectedClient, setSelectedClient] = useState<string>(
    analysisData.uniqueClients[0] || ''
  )
  const [selectedFamily, setSelectedFamily] = useState<string>(
    analysisData.uniqueFamilias[0] || ''
  )

  // Compute max value for heatmap intensity scaling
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
      <h2 className="text-xl font-bold mb-4">Analisis Detallado de Ventas</h2>

      <Tabs defaultValue="client" className="space-y-4">
        <TabsList variant="line">
          <TabsTrigger value="client">Por Cliente</TabsTrigger>
          <TabsTrigger value="family">Por Familia</TabsTrigger>
          <TabsTrigger value="heatmap">Mapa de Calor</TabsTrigger>
        </TabsList>

        {/* Tab 1: Por Cliente */}
        <TabsContent value="client" className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium">Cliente:</label>
            <Select value={selectedClient} onValueChange={(value) => setSelectedClient(value || '')}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Seleccionar cliente" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {analysisData.uniqueClients.map((client) => (
                    <SelectItem key={client} value={client}>
                      {client}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          {selectedClient && analysisData.clientMonthlyByAncho[selectedClient] && (
            <ClientMonthlyChart
              data={analysisData.clientMonthlyByAncho[selectedClient]}
              clientName={selectedClient}
            />
          )}
        </TabsContent>

        {/* Tab 2: Por Familia */}
        <TabsContent value="family" className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium">Familia:</label>
            <Select value={selectedFamily} onValueChange={(value) => setSelectedFamily(value || '')}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Seleccionar familia" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {analysisData.uniqueFamilias.map((familia) => (
                    <SelectItem key={familia} value={familia}>
                      {familia}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          {selectedFamily && analysisData.familyMonthlyByClient[selectedFamily] && (
            <FamilyMonthlyChart
              data={analysisData.familyMonthlyByClient[selectedFamily]}
              familyName={selectedFamily}
            />
          )}
        </TabsContent>

        {/* Tab 3: Mapa de Calor */}
        <TabsContent value="heatmap" className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium">Cliente:</label>
            <Select value={selectedClient} onValueChange={(value) => setSelectedClient(value || '')}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Seleccionar cliente" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {analysisData.uniqueClients.map((client) => (
                    <SelectItem key={client} value={client}>
                      {client}
                    </SelectItem>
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
        </TabsContent>
      </Tabs>
    </div>
  )
}
