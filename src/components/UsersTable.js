'use client';

import { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import styles from '@/styles/UsersTable.module.css';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Eye, Pencil, Search, Trash2 } from 'lucide-react';

export default function UsersTable({ users, onEdit, onDelete, onManagePassword }) {
  const [sorting, setSorting] = useState([]);
  const [filtering, setFiltering] = useState('');
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  const columns = useMemo(
    () => [
      {
        accessorKey: 'name',
        header: 'Nama',
        cell: (info) => {
          const name = info.getValue() || 'User';
          return <div className={styles.userCell}><span>{name.charAt(0).toUpperCase()}</span><strong>{name}</strong></div>;
        },
      },
      {
        accessorKey: 'email',
        header: 'Email',
        cell: (info) => info.getValue(),
      },
      {
        accessorKey: 'role',
        header: 'Role',
        cell: (info) => {
          const role = info.getValue();
          return (
            <span className={`${styles.badge} ${styles[role]}`}>
              {role}
            </span>
          );
        },
      },
      {
        accessorKey: 'isActive',
        header: 'Status',
        cell: (info) => {
          const isActive = info.getValue();
          return (
            <span
              className={`${styles.badge} ${
                isActive ? styles.active : styles.inactive
              }`}
            >
              {isActive ? 'Aktif' : 'Nonaktif'}
            </span>
          );
        },
      },
      {
        id: 'password',
        header: 'Password',
        enableSorting: false,
        cell: (info) => {
          const user = info.row.original;
          return (
            <button
              type="button"
              className={styles.passwordBtn}
              onClick={() => onManagePassword(user)}
              title="Lihat status dan ubah password"
            >
              <Eye size={14} /> {user.passwordConfigured ? '••••••' : 'Belum diatur'}
            </button>
          );
        },
      },
      {
        accessorKey: 'createdAt',
        header: 'Terdaftar',
        cell: (info) => {
          const date = new Date(info.getValue());
          return date.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
        },
      },
      {
        id: 'actions',
        header: 'Aksi',
        cell: (info) => {
          const user = info.row.original;
          return (
            <div className={styles.actions}>
              <button
                className={styles.editBtn}
                onClick={() => onEdit(user)}
              >
                <Pencil size={14} /> Edit
              </button>
              <button
                className={styles.deleteBtn}
                onClick={() => onDelete(user)}
              >
                <Trash2 size={14} /> Hapus
              </button>
            </div>
          );
        },
      },
    ],
    [onEdit, onDelete, onManagePassword]
  );

  const table = useReactTable({
    data: users,
    columns,
    state: {
      sorting,
      globalFilter: filtering,
      pagination,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setFiltering,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className={styles.tableContainer}>
      <div className={styles.searchContainer}>
        <Search size={17} />
        <input
          type="text"
          placeholder="Cari user (nama, email, role)..."
          value={filtering}
          onChange={(e) => setFiltering(e.target.value)}
          className={styles.searchInput}
        />
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className={
                      header.column.getCanSort() ? styles.sortable : ''
                    }
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                    {header.column.getIsSorted() && (
                      <span className={styles.sortIcon}>
                        {header.column.getIsSorted() === 'asc' ? ' ↑' : ' ↓'}
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.pagination}>
        <button
          onClick={() => table.setPageIndex(0)}
          disabled={!table.getCanPreviousPage()}
          className={styles.paginationBtn}
        >
          <ChevronsLeft size={16} />
        </button>
        <button
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          className={styles.paginationBtn}
        >
          <ChevronLeft size={16} />
        </button>
        <span className={styles.pageInfo}>
          Halaman{' '}
          <strong>
            {table.getState().pagination.pageIndex + 1} dari{' '}
            {table.getPageCount()}
          </strong>
        </span>
        <button
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          className={styles.paginationBtn}
        >
          <ChevronRight size={16} />
        </button>
        <button
          onClick={() => table.setPageIndex(table.getPageCount() - 1)}
          disabled={!table.getCanNextPage()}
          className={styles.paginationBtn}
        >
          <ChevronsRight size={16} />
        </button>
        <select
          value={table.getState().pagination.pageSize}
          onChange={(e) => {
            table.setPageSize(Number(e.target.value));
          }}
          className={styles.pageSizeSelect}
        >
          {[5, 10, 20, 50].map((pageSize) => (
            <option key={pageSize} value={pageSize}>
              Tampilkan {pageSize}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
