'use client'

import { useState, useMemo } from 'react'
import { Folder, File } from 'lucide-react'
import { TreeView, type TreeRenderItemParams, type TreeDataItem } from '@/components/tree-view'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Database } from '@/../types/database.types'

type DimAccount = Database['public']['Functions']['get_account_catalog']['Returns'][0]

interface AccountTreeProps {
  accounts: DimAccount[]
  onEdit: (accountId: number, newType: string) => Promise<void>
}

interface TreeNode extends TreeDataItem {
  account?: DimAccount
}

const ACCOUNT_TYPES = [
  'Activo',
  'Pasivo',
  'Capital',
  'Ingreso',
  'Costo',
  'Gasto',
  'Otro'
]

export default function AccountTree({ accounts, onEdit }: AccountTreeProps) {
  const [editingId, setEditingId] = useState<number | null>(null)
  const [optimisticUpdates, setOptimisticUpdates] = useState<Map<number, string>>(new Map())

  // Build tree structure from flat account list
  const treeData = useMemo(() => {
    const accountMap = new Map<string, TreeNode>()
    const rootNodes: TreeNode[] = []

    // First pass: create all nodes
    accounts.forEach((account) => {
      const displayType = optimisticUpdates.get(account.account_id) || account.account_type || 'Sin Clasificar'
      const needsReviewIndicator = account.needs_review ? ' 🟡' : ''
      const userCorrectedIndicator = account.user_corrected ? ' ✓' : ''

      accountMap.set(account.cuenta_codigo, {
        id: `account-${account.account_id}`,
        name: `${account.cuenta_codigo} - ${account.nombre} (${displayType})${needsReviewIndicator}${userCorrectedIndicator}`,
        icon: account.is_leaf ? File : Folder,
        children: [],
        account
      })
    })

    // Second pass: build hierarchy
    accounts.forEach((account) => {
      const node = accountMap.get(account.cuenta_codigo)
      if (!node) return

      if (account.parent_codigo && accountMap.has(account.parent_codigo)) {
        const parent = accountMap.get(account.parent_codigo)
        parent!.children!.push(node)
      } else {
        rootNodes.push(node)
      }
    })

    return rootNodes
  }, [accounts, optimisticUpdates])

  const handleEdit = async (accountId: number, newType: string | null) => {
    if (!newType) return

    // Optimistic update
    setOptimisticUpdates(prev => new Map(prev).set(accountId, newType))
    setEditingId(null)

    try {
      await onEdit(accountId, newType)
    } catch (err) {
      // Revert on error
      setOptimisticUpdates(prev => {
        const updated = new Map(prev)
        updated.delete(accountId)
        return updated
      })
      console.error('Failed to update account:', err)
    }
  }

  const renderItem = ({ item, level }: TreeRenderItemParams) => {
    const treeNode = item as TreeNode
    const account = treeNode.account
    if (!account) return null

    const isEditing = editingId === account.account_id

    return (
      <div className="flex items-center gap-2 py-1">
        <span className={level === 1 ? 'font-bold' : level === 4 ? 'text-muted-foreground' : ''}>
          {account.cuenta_codigo} - {account.nombre}
        </span>
        {isEditing ? (
          <Select
            value={optimisticUpdates.get(account.account_id) || account.account_type || ''}
            onValueChange={(value: string | null) => handleEdit(account.account_id, value)}
            onOpenChange={(open: boolean) => !open && setEditingId(null)}
          >
            <SelectTrigger className="w-[140px] h-7">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ACCOUNT_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => { e.stopPropagation(); setEditingId(account.account_id) }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); setEditingId(account.account_id) } }}
            className="text-sm px-2 py-0.5 rounded hover:bg-accent cursor-pointer"
          >
            {optimisticUpdates.get(account.account_id) || account.account_type || 'Sin Clasificar'}
          </span>
        )}
        {account.needs_review && (
          <span className="w-2 h-2 rounded-full bg-amber-500" title="Requiere revisión" />
        )}
        {account.user_corrected && (
          <span className="text-green-600 text-xs">✓</span>
        )}
      </div>
    )
  }

  if (treeData.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No hay cuentas para mostrar
      </div>
    )
  }

  return (
    <div className="border rounded-lg p-4">
      <TreeView
        data={treeData}
        defaultNodeIcon={Folder}
        defaultLeafIcon={File}
        expandAll={false}
        renderItem={renderItem}
      />
    </div>
  )
}
