import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { Button, Select } from '@/components/ui'
import { cn } from '@/lib/cn'
import { getActiveLocale } from '@/lib/formatters'

interface PaginationProps {
  currentPage: number
  totalItems: number
  itemsPerPage: number
  onPageChange: (page: number) => void
  onItemsPerPageChange: (itemsPerPage: number) => void
}

export default function Pagination({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
}: Readonly<PaginationProps>) {
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startItem = (currentPage - 1) * itemsPerPage + 1
  const endItem = Math.min(currentPage * itemsPerPage, totalItems)

  return (
    <div className="border-t border-[var(--hairline-1)] px-panel py-3">
      <div className="flex items-center justify-between flex-wrap gap-4">
        {/* Items per page */}
        <div className="flex w-full items-center justify-center gap-2 sm:w-auto">
          <span className="text-sm text-text-tertiary">Show</span>
          <Select
            value={itemsPerPage}
            onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
            options={[10, 25, 50, 100].map((value) => ({
              value: String(value),
              label: String(value),
            }))}
            className="w-20"
            aria-label="Transactions per page"
          />
          <span className="text-sm text-text-tertiary">per page</span>
        </div>

        {/* Page info -- hidden on the narrowest phones to keep the controls roomy */}
        <div className="hidden sm:block text-sm text-text-tertiary">
          Showing <span className="font-medium text-foreground">{startItem.toLocaleString(getActiveLocale())}</span> to{' '}
          <span className="font-medium text-foreground">{endItem.toLocaleString(getActiveLocale())}</span> of{' '}
          <span className="font-medium text-foreground">{totalItems.toLocaleString(getActiveLocale())}</span>{' '}
          {totalItems === 1 ? 'transaction' : 'transactions'}
        </div>

        {/* Compact position label for narrow phones. */}
        <div className="w-full text-center text-xs text-text-tertiary sm:hidden">
          Page <span className="font-medium text-foreground">{currentPage}</span> of{' '}
          <span className="font-medium text-foreground">{totalPages.toLocaleString(getActiveLocale())}</span>
        </div>

        {/* Pagination controls */}
        <div className="flex w-full items-center justify-center sm:w-auto sm:gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
            aria-label="First page"
            className="p-0 text-text-tertiary disabled:opacity-30"
          >
            <ChevronsLeft className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            aria-label="Previous page"
            className="p-0 text-text-tertiary disabled:opacity-30"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>

          <div className="flex items-center sm:gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum
              if (totalPages <= 5) {
                pageNum = i + 1
              } else if (currentPage <= 3) {
                pageNum = i + 1
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i
              } else {
                pageNum = currentPage - 2 + i
              }

              return (
                <Button
                  key={pageNum}
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onPageChange(pageNum)}
                  aria-current={currentPage === pageNum ? 'page' : undefined}
                  className={cn(
                    'px-2 sm:px-3',
                    Math.abs(pageNum - currentPage) > 1 && 'hidden min-[400px]:inline-flex',
                    currentPage === pageNum
                      ? 'bg-app-blue/20 text-app-blue'
                      : 'text-muted-foreground',
                  )}
                >
                  {pageNum}
                </Button>
              )
            })}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            aria-label="Next page"
            className="p-0 text-text-tertiary disabled:opacity-30"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
            aria-label="Last page"
            className="p-0 text-text-tertiary disabled:opacity-30"
          >
            <ChevronsRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  )
}
