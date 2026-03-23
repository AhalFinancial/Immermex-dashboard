// Chart Color Palette
// Centralized color constants for all Recharts components

export const CHART_COLORS = {
  // Time-series line colors
  actual: '#3b82f6', // blue-500
  prior_year: '#94a3b8', // slate-400
  budget: '#22c55e', // green-500

  // Area fill colors (with opacity)
  actual_fill: 'rgba(59, 130, 246, 0.1)',
  budget_fill: 'rgba(34, 197, 94, 0.1)',

  // Chart infrastructure
  grid: '#e2e8f0', // slate-200
  axis: '#64748b', // slate-500

  // Delta colors
  positive: '#22c55e', // green-500
  negative: '#ef4444', // red-500
  neutral: '#94a3b8', // slate-400

  // Multi-line margin series
  gross: '#f59e0b', // amber-500
  operating: '#10b981', // emerald-500
  ebitda: '#8b5cf6', // violet-500
  net: '#06b6d4', // cyan-500

  // Heatmap intensity scale (5 levels)
  heatmap_0: 'rgba(59, 130, 246, 0.05)', // lightest
  heatmap_25: 'rgba(59, 130, 246, 0.25)',
  heatmap_50: 'rgba(59, 130, 246, 0.50)',
  heatmap_75: 'rgba(59, 130, 246, 0.75)',
  heatmap_100: 'rgba(59, 130, 246, 1.0)', // darkest
} as const
