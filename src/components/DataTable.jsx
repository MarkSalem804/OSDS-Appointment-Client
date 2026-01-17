import { useState, useMemo, Fragment } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender,
} from "@tanstack/react-table";
import { Search, ChevronUp, ChevronDown } from "lucide-react";

/**
 * Reusable DataTable Component using TanStack Table
 *
 * @param {Array} data - Array of data objects to display
 * @param {Array} columns - Array of column configuration objects
 * @param {Function} renderActions - Optional function to render action buttons for each row
 * @param {boolean} loading - Loading state
 * @param {string} searchPlaceholder - Placeholder text for search input
 * @param {Function} onSearch - Optional callback for search
 * @param {boolean} pagination - Enable/disable pagination (default: true)
 * @param {number} rowsPerPageOptions - Options for rows per page (default: [5, 10, 25, 50])
 * @param {boolean} sortable - Enable/disable sorting (default: true)
 * @param {string} emptyMessage - Message to display when no data
 * @param {string} className - Additional CSS classes
 * @param {Function} renderExpandedRow - Optional function to render expanded row details
 * @param {Function} isRowExpanded - Optional function to check if a row is expanded
 */
export default function DataTable({
  data = [],
  columns = [],
  renderActions,
  loading = false,
  searchPlaceholder = "Search...",
  onSearch,
  pagination = true,
  rowsPerPageOptions = [5, 10, 25, 50],
  sortable = true,
  emptyMessage = "No data available",
  className = "",
  renderExpandedRow,
  isRowExpanded,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sorting, setSorting] = useState([]);
  const [globalFilter, setGlobalFilter] = useState("");

  // Transform columns to TanStack Table format
  const tableColumns = useMemo(() => {
    const transformedColumns = columns.map((col) => ({
      id: col.id || col.accessor,
      accessorKey:
        typeof col.accessor === "function" ? undefined : col.accessor,
      accessorFn: typeof col.accessor === "function" ? col.accessor : undefined,
      header: col.label,
      cell: col.render
        ? ({ row }) => col.render(row.original)
        : ({ getValue }) => {
            const value = getValue();
            return value != null ? String(value) : "";
          },
      enableSorting: sortable && col.sortable !== false,
    }));

    // Check if actions column already exists
    const hasActionsColumn = transformedColumns.some(
      (col) => col.id === "actions"
    );

    // Add actions column if renderActions is provided and it doesn't already exist
    if (renderActions && !hasActionsColumn) {
      transformedColumns.push({
        id: "actions",
        header: "Actions",
        cell: ({ row }) => renderActions(row.original),
        enableSorting: false,
      });
    }

    return transformedColumns;
  }, [columns, renderActions, sortable]);

  // Custom filter function
  const filterFn = useMemo(() => {
    if (onSearch) {
      return (row, columnId, filterValue) => {
        return onSearch(row.original, filterValue.toLowerCase());
      };
    }
    return undefined; // Use default global filter
  }, [onSearch]);

  const table = useReactTable({
    data,
    columns: tableColumns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: pagination ? getPaginationRowModel() : undefined,
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: filterFn,
    state: {
      sorting,
      globalFilter: onSearch ? searchTerm : globalFilter,
    },
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });

  // Handle search
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    if (!onSearch) {
      setGlobalFilter(value);
    }
    table.setPageIndex(0); // Reset to first page on search
  };

  return (
    <div className={`w-full max-w-full overflow-hidden ${className}`}>
      {/* Search Bar */}
      {(onSearch || searchPlaceholder) && (
        <div className="mb-3 sm:mb-4 relative">
          <Search className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={onSearch ? searchTerm : globalFilter}
            onChange={handleSearchChange}
            className="w-full pl-8 sm:pl-10 pr-3 sm:pr-4 py-1.5 sm:py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
      )}

      {/* Table Container with horizontal scroll */}
      <div
        className="w-full border border-gray-200 rounded-lg bg-white"
        style={{
          overflowX: "auto",
          overflowY: "visible",
          maxWidth: "100%",
          width: "100%",
          WebkitOverflowScrolling: "touch",
          scrollbarWidth: "thin",
          scrollbarColor: "#888 #f1f1f1",
        }}
      >
        <style>{`
          div[style*="overflow-x: auto"]::-webkit-scrollbar {
            height: 12px;
            display: block;
          }
          div[style*="overflow-x: auto"]::-webkit-scrollbar-track {
            background: #f1f1f1;
            border-radius: 6px;
            margin: 2px;
          }
          div[style*="overflow-x: auto"]::-webkit-scrollbar-thumb {
            background: #888;
            border-radius: 6px;
          }
          div[style*="overflow-x: auto"]::-webkit-scrollbar-thumb:hover {
            background: #555;
          }
        `}</style>
        <table className="w-full" style={{ minWidth: "800px", width: "100%" }}>
          {/* Table Header */}
          <thead className="bg-gradient-to-r from-purple-600 to-purple-700 border-b border-purple-800">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className={`px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-semibold text-white whitespace-nowrap ${
                      header.id === "actions" ? "w-[1%] text-right" : ""
                    } ${
                      header.column.getCanSort() && sortable
                        ? "cursor-pointer select-none hover:bg-purple-800 transition-colors"
                        : ""
                    }`}
                    onClick={
                      header.column.getCanSort() && sortable
                        ? header.column.getToggleSortingHandler()
                        : undefined
                    }
                  >
                    <div className="flex items-center gap-1 sm:gap-2">
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                      {header.column.getCanSort() && sortable && (
                        <span className="flex flex-col flex-shrink-0">
                          {header.column.getIsSorted() === "asc" ? (
                            <ChevronUp className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                          ) : header.column.getIsSorted() === "desc" ? (
                            <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                          ) : (
                            <div className="flex flex-col -space-y-1">
                              <ChevronUp className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-purple-200" />
                              <ChevronDown className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-purple-200" />
                            </div>
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td
                  colSpan={tableColumns.length}
                  className="px-4 py-8 sm:py-12 text-center"
                >
                  <div className="flex flex-col items-center gap-2">
                    <div className="loading loading-spinner loading-md text-purple-600"></div>
                    <span className="text-xs sm:text-sm text-gray-500">
                      Loading...
                    </span>
                  </div>
                </td>
              </tr>
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={tableColumns.length}
                  className="px-4 py-8 sm:py-12 text-center text-xs sm:text-sm text-gray-500"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => {
                const isExpanded = isRowExpanded
                  ? isRowExpanded(row.original)
                  : false;
                return (
                  <Fragment key={row.id}>
                    <tr className="hover:bg-gray-50 transition-colors">
                      {row.getVisibleCells().map((cell) => (
                        <td
                          key={cell.id}
                          className={`px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-xs sm:text-sm text-gray-700 ${
                            cell.column.id === "actions"
                              ? "w-[1%] text-right whitespace-nowrap"
                              : ""
                          }`}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </td>
                      ))}
                    </tr>
                    {isExpanded && renderExpandedRow && (
                      <tr className="bg-gray-50">
                        <td
                          colSpan={tableColumns.length}
                          className="px-2 sm:px-3 md:px-4 py-3 sm:py-4"
                        >
                          {renderExpandedRow(row.original)}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination &&
        !loading &&
        table.getFilteredRowModel().rows.length > 0 && (
          <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 border-t border-gray-200 pt-3 sm:pt-4">
            <div className="flex items-center gap-2 w-full sm:w-auto justify-center sm:justify-start">
              <span className="text-xs sm:text-sm text-gray-700 whitespace-nowrap">
                Rows per page:
              </span>
              <select
                value={table.getState().pagination.pageSize}
                onChange={(e) => {
                  table.setPageSize(Number(e.target.value));
                }}
                className="px-2 sm:px-3 py-1.5 border border-gray-300 rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                {rowsPerPageOptions.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 w-full sm:w-auto">
              <span className="text-xs sm:text-sm text-gray-700 whitespace-nowrap">
                {table.getState().pagination.pageIndex *
                  table.getState().pagination.pageSize +
                  1}
                -
                {Math.min(
                  (table.getState().pagination.pageIndex + 1) *
                    table.getState().pagination.pageSize,
                  table.getFilteredRowModel().rows.length
                )}{" "}
                of {table.getFilteredRowModel().rows.length}
              </span>
              <div className="flex items-center gap-1 flex-wrap justify-center">
                <button
                  onClick={() => table.setPageIndex(0)}
                  disabled={!table.getCanPreviousPage()}
                  className="px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  First
                </button>
                <button
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                  className="px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  Previous
                </button>
                <button
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                  className="px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  Next
                </button>
                <button
                  onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                  disabled={!table.getCanNextPage()}
                  className="px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  Last
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
