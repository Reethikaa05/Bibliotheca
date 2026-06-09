import { useState, useCallback, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getBooks, deleteBook } from '../services/api'
import toast from 'react-hot-toast'

const GENRES   = ['All','Fiction','Non-Fiction','Science','History','Biography','Fantasy','Mystery','Romance','Thriller','Horror','Self-Help','Technology','Philosophy','Art','Travel','Children','Poetry','Other']
const STATUSES = ['All','available','borrowed','reserved','maintenance']
const SORTS    = [
  { label: 'Newest',        value: '-createdAt'    },
  { label: 'Title A–Z',    value: 'title'          },
  { label: 'Author A–Z',   value: 'author'         },
  { label: 'Top Rated',    value: '-rating'        },
  { label: 'Most Borrowed',value: '-borrowedCount' },
  { label: 'Year ↑',       value: 'publishedYear'  },
  { label: 'Year ↓',       value: '-publishedYear' },
]

function BookCard({ book, onDelete }) {
  const navigate = useNavigate()
  const stars = '★'.repeat(Math.round(book.rating || 0)) + '☆'.repeat(5 - Math.round(book.rating || 0))

  return (
    <div className='book-card' style={{ animationDelay: `${Math.random() * 0.2}s` }}>
      <div className='book-spine' style={{ background: book.coverColor || 'var(--gold)' }} />
      <div className='book-cover' style={{ background: `linear-gradient(160deg, ${book.coverColor || '#1a1208'}dd, ${book.coverColor || '#1a1208'}88)` }}>
        <span style={{ fontSize: 56, position: 'relative', zIndex: 1 }}>{book.coverEmoji || '📖'}</span>
        <div className='book-cover-overlay' />
        <div className='book-cover-actions'>
          <button className='btn btn-sm' style={{ background: 'rgba(255,255,255,0.9)', color: '#1a1208', padding: '4px 10px', fontSize: 11 }}
            onClick={e => { e.stopPropagation(); navigate(`/books/${book._id}`) }}>View</button>
          <button className='btn btn-sm' style={{ background: 'rgba(255,255,255,0.9)', color: '#1a1208', padding: '4px 10px', fontSize: 11 }}
            onClick={e => { e.stopPropagation(); navigate(`/books/${book._id}/edit`) }}>Edit</button>
        </div>
      </div>
      <div className='book-body' onClick={() => navigate(`/books/${book._id}`)}>
        <div className='book-genre'>{book.genre}</div>
        <div className='book-title'>{book.title}</div>
        <div className='book-author'>{book.author}{book.publishedYear ? ` · ${book.publishedYear}` : ''}</div>
        <div className='book-meta'>
          <div className='stars' style={{ color: 'var(--gold)' }}>{stars}
            <span style={{ color: 'var(--ink3)', marginLeft: 4 }}>({book.ratingsCount || 0})</span>
          </div>
          <span className={`badge badge-${book.status}`}>{book.status}</span>
        </div>
      </div>
    </div>
  )
}

export default function BooksPage() {
  const [books,   setBooks]   = useState([])
  const [total,   setTotal]   = useState(0)
  const [pages,   setPages]   = useState(1)
  const [page,    setPage]    = useState(1)
  const [loading, setLoading] = useState(true)
  const [q,       setQ]       = useState('')
  const [genre,   setGenre]   = useState('All')
  const [status,  setStatus]  = useState('All')
  const [sort,    setSort]    = useState('-createdAt')
  const [view,    setView]    = useState('grid') // 'grid' | 'list'
  const [searchInput, setSearchInput] = useState('')

  const load = useCallback(async (resetPage = false) => {
    const p = resetPage ? 1 : page
    if (resetPage) setPage(1)
    setLoading(true)
    try {
      const res = await getBooks({ q, genre: genre === 'All' ? '' : genre, status: status === 'All' ? '' : status, sort, page: p, limit: 18 })
      setBooks(res.books || [])
      setTotal(res.total || 0)
      setPages(res.pages || 1)
    } catch (err) { toast.error(err.message) }
    finally { setLoading(false) }
  }, [q, genre, status, sort, page])

  useEffect(() => { load(true) }, [q, genre, status, sort]) // eslint-disable-line
  useEffect(() => { load() },    [page])                    // eslint-disable-line

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setQ(searchInput), 350)
    return () => clearTimeout(t)
  }, [searchInput])

  const handleDelete = async (bookId, title, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete "${title}"?`)) return
    try {
      await deleteBook(bookId)
      toast.success('Book deleted')
      load(true)
    } catch (err) { toast.error(err.message) }
  }

  return (
    <div className='page-content'>
      <div className='page-header'>
        <div>
          <h1 className='page-title'>Book Catalog</h1>
          <p className='page-sub'>{total.toLocaleString()} books in the collection</p>
        </div>
        <Link to='/books/new' className='btn btn-ink'>+ Add Book</Link>
      </div>

      {/* Filters */}
      <div className='filters-bar'>
        <div className='search-wrap'>
          <span className='search-icon'>🔍</span>
          <input className='search-input' placeholder='Search title, author, description…'
            value={searchInput} onChange={e => setSearchInput(e.target.value)} />
        </div>
        <select className='input' style={{ width: 140 }} value={genre} onChange={e => setGenre(e.target.value)}>
          {GENRES.map(g => <option key={g}>{g}</option>)}
        </select>
        <select className='input' style={{ width: 130 }} value={status} onChange={e => setStatus(e.target.value)}>
          {STATUSES.map(s => <option key={s}>{s === 'All' ? 'All Status' : s}</option>)}
        </select>
        <select className='input' style={{ width: 150 }} value={sort} onChange={e => setSort(e.target.value)}>
          {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <div style={{ display: 'flex', gap: 4, marginLeft: 'auto' }}>
          <button className={`btn btn-sm ${view === 'grid' ? 'btn-ink' : 'btn-ghost'}`} onClick={() => setView('grid')}>⊞</button>
          <button className={`btn btn-sm ${view === 'list' ? 'btn-ink' : 'btn-ghost'}`} onClick={() => setView('list')}>☰</button>
        </div>
      </div>

      {/* Genre chips */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
        {GENRES.slice(0, 10).map(g => (
          <button key={g} onClick={() => setGenre(g)}
            style={{ padding: '3px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-ui)', border: '1px solid', transition: 'all 0.15s',
              background: genre === g ? 'var(--ink)' : 'transparent',
              color:      genre === g ? 'var(--paper)' : 'var(--ink3)',
              borderColor: genre === g ? 'var(--ink)' : 'var(--border2)' }}>
            {g}
          </button>
        ))}
      </div>

      {loading ? (
        <div className='loader-wrap'><div className='spinner'/><div className='loader-text'>QUERYING MONGODB…</div></div>
      ) : books.length === 0 ? (
        <div className='empty-state'>
          <div className='empty-icon'>📭</div>
          <div className='empty-title'>No books found</div>
          <div className='empty-sub'>Try adjusting your search or filters</div>
          <Link to='/books/new' className='btn btn-ink' style={{ marginTop: 12 }}>Add First Book</Link>
        </div>
      ) : view === 'grid' ? (
        <div className='books-grid'>
          {books.map(book => <BookCard key={book._id} book={book} onDelete={handleDelete} />)}
        </div>
      ) : (
        <div className='card'>
          <div className='table-wrap'>
            <table className='data-table'>
              <thead>
                <tr><th>Book</th><th>Author</th><th>Genre</th><th>Year</th><th>Copies</th><th>Rating</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {books.map(book => (
                  <tr key={book._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 20 }}>{book.coverEmoji}</span>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{book.title}</div>
                          {book.isbn && <div style={{ fontSize: 10, color: 'var(--ink3)', fontFamily: 'var(--font-mono)' }}>{book.isbn}</div>}
                        </div>
                      </div>
                    </td>
                    <td className='td-muted'>{book.author}</td>
                    <td><span className='badge badge-available' style={{ background: 'var(--gold-dim)', color: 'var(--gold)', borderColor: 'rgba(200,150,12,0.25)' }}>{book.genre}</span></td>
                    <td className='td-muted'>{book.publishedYear || '—'}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{book.availableCopies}/{book.copies}</td>
                    <td style={{ color: 'var(--gold)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>★ {book.rating || 0}</td>
                    <td><span className={`badge badge-${book.status}`}>{book.status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <Link to={`/books/${book._id}`}      className='btn btn-ghost btn-icon btn-sm'>👁</Link>
                        <Link to={`/books/${book._id}/edit`} className='btn btn-ghost btn-icon btn-sm'>✎</Link>
                        <button className='btn btn-rust btn-icon btn-sm' onClick={e => handleDelete(book._id, book.title, e)}>✕</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className='pagination'>
          <button className='page-btn' onClick={() => setPage(1)} disabled={page === 1}>«</button>
          <button className='page-btn' onClick={() => setPage(p => p - 1)} disabled={page === 1}>‹</button>
          {Array.from({ length: Math.min(7, pages) }, (_, i) => {
            const p = Math.max(1, Math.min(pages - 6, page - 3)) + i
            return <button key={p} className={`page-btn${p === page ? ' active' : ''}`} onClick={() => setPage(p)}>{p}</button>
          })}
          <button className='page-btn' onClick={() => setPage(p => p + 1)} disabled={page >= pages}>›</button>
          <button className='page-btn' onClick={() => setPage(pages)} disabled={page >= pages}>»</button>
          <span style={{ fontSize: 12, color: 'var(--ink3)', marginLeft: 8, fontFamily: 'var(--font-mono)' }}>{total} total</span>
        </div>
      )}
    </div>
  )
}
