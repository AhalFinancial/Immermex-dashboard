'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '@/components/ui/table'
import { ChevronRight, ChevronDown } from 'lucide-react'
import type { FamiliaGroup, PlantProduct, FiscalProduct } from '@/lib/inventory/types'

interface ExpandableTableProps {
  groups: FamiliaGroup<PlantProduct>[] | FamiliaGroup<FiscalProduct>[]
  variant: 'plant' | 'fiscal'
}

export function ExpandableTable({ groups, variant }: ExpandableTableProps) {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  // Toggle expand/collapse for a familia
  const toggleExpand = (familia: string) => {
    const newExpanded = new Set(expandedRows)
    if (newExpanded.has(familia)) {
      newExpanded.delete(familia)
    } else {
      newExpanded.add(familia)
    }
    setExpandedRows(newExpanded)
  }

  // Format TON with 2 decimals
  const formatTON = (value: number): string => {
    return new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)
  }

  // Empty state
  if (groups.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No se encontraron productos con los filtros aplicados.
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[40px]"></TableHead>
          <TableHead>Familia</TableHead>
          <TableHead className="text-right">Total TON</TableHead>
          <TableHead className="text-right">Estancado TON</TableHead>
          <TableHead className="text-right">Productos</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {groups.map((group) => {
          const isExpanded = expandedRows.has(group.familia)
          const isPlant = variant === 'plant'

          return (
            <>
              {/* Summary row */}
              <TableRow key={group.familia}>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => toggleExpand(group.familia)}
                    aria-label={
                      isExpanded
                        ? `Contraer familia ${group.familia}`
                        : `Expandir familia ${group.familia}`
                    }
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </Button>
                </TableCell>
                <TableCell className="font-medium">{group.familia}</TableCell>
                <TableCell className="text-right">{formatTON(group.totalTON)}</TableCell>
                <TableCell className="text-right">{formatTON(group.stagnantTON)}</TableCell>
                <TableCell className="text-right">{group.productCount}</TableCell>
              </TableRow>

              {/* Detail rows (expanded) */}
              {isExpanded && (
                <>
                  {/* Detail header */}
                  <TableRow className="bg-muted/30">
                    <TableCell></TableCell>
                    {isPlant ? (
                      <>
                        <TableHead className="pl-8">Código</TableHead>
                        <TableHead>Producto</TableHead>
                        <TableHead className="text-right">TON</TableHead>
                        <TableHead className="text-right">Ancho</TableHead>
                      </>
                    ) : (
                      <>
                        <TableHead className="pl-8">IMI</TableHead>
                        <TableHead>Proveedor</TableHead>
                        <TableHead>Producto</TableHead>
                        <TableHead className="text-right">TON</TableHead>
                        <TableHead className="text-right">Ancho</TableHead>
                      </>
                    )}
                  </TableRow>

                  {/* Product detail rows */}
                  {group.products.map((product, idx) => {
                    if (isPlant && 'codigo' in product) {
                      return (
                        <TableRow key={`${group.familia}-${product.codigo}-${idx}`} className="bg-muted/30">
                          <TableCell></TableCell>
                          <TableCell className="pl-8">{product.codigo}</TableCell>
                          <TableCell>{product.producto}</TableCell>
                          <TableCell className="text-right">{formatTON(product.ton)}</TableCell>
                          <TableCell className="text-right">{product.ancho}</TableCell>
                        </TableRow>
                      )
                    } else if (!isPlant && 'imi' in product) {
                      return (
                        <TableRow key={`${group.familia}-${product.imi}-${idx}`} className="bg-muted/30">
                          <TableCell></TableCell>
                          <TableCell className="pl-8">{product.imi}</TableCell>
                          <TableCell>{product.proveedor}</TableCell>
                          <TableCell>{product.producto}</TableCell>
                          <TableCell className="text-right">{formatTON(product.ton)}</TableCell>
                          <TableCell className="text-right">{product.ancho}</TableCell>
                        </TableRow>
                      )
                    }
                    return null
                  })}
                </>
              )}
            </>
          )
        })}
      </TableBody>
    </Table>
  )
}
