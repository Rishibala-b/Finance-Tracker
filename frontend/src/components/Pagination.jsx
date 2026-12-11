import Button from './Button';

/** `page` is zero-based, as in the API. */
export default function Pagination({ page, totalPages, totalElements, onPage }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => onPage(page - 1)}>← Previous</Button>
      <span className="pagination-info">Page {page + 1} of {totalPages} · {totalElements} total</span>
      <Button variant="ghost" size="sm" disabled={page >= totalPages - 1} onClick={() => onPage(page + 1)}>Next →</Button>
    </nav>
  );
}
