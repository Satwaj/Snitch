const Pager = ({ page, pages, onChange }) => pages > 1 && (
  <nav aria-label="Pages" className="mt-10 flex items-center justify-between gap-4">
    <button type="button" className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
      Previous
    </button>
    <span className="text-sm text-concrete">Page {page} of {pages}</span>
    <button type="button" className="btn btn-outline btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
      Next
    </button>
  </nav>
)

export default Pager
