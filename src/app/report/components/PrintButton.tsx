'use client'

export function PrintButton() {
  return (
    <button
      onClick={() => {
        if (typeof window !== 'undefined') {
          window.print()
        }
      }}
      className="no-print inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
    >
      Imprimir
    </button>
  )
}
