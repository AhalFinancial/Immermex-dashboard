import { fetchAccountCatalog, fetchAccountStats } from './actions'
import CatalogClient from './CatalogClient'

export default async function CatalogPage() {
  const [accounts, stats] = await Promise.all([
    fetchAccountCatalog(),
    fetchAccountStats()
  ])

  return <CatalogClient accounts={accounts} stats={stats} />
}
