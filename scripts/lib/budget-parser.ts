// Budget Excel parser - stub for Task 1, will be implemented in Task 2
export function parseBudgetFile(filePath: string, year?: number) {
  return {
    scenarios: [],
    targets: [],
    summary: {
      year: year || 2026,
      scenarioCount: 0,
      metricNames: [],
    },
  }
}
