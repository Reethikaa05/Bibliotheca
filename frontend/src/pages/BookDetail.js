import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useAsync } from '../hooks/useAsync'
import { getBook, deleteBook, rateBook } from '../services/api'
import toast from 'react-hot-toast'

export default function BookDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: book, loading, error, refetch } = useAsync(() => getBook(id), [id])
  const [userRating, setUserRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [ratingDone, setRatingDone] = useState(false)

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${book.title}"?`)) return
    try {
      await deleteBook(id)
      toast.success('Book deleted')
      navigate('/books')
    } catch (err) { toast.error(err.message) }
  }

  const handleRate = async (r) => {
    if (ratingDone) return
    setUserRating(r)
    try {
      await rateBook(id, r)
      toast.success(`Rated ${r} star${r > 1 ? 's' : ''}!`)
      setRatingDone(true)
      refetch()
    } catch (err) { toast.error(err.message) }
  }

  if (loading) return (
    <div className='page-content'><div className='loader-wrap'><div className='spinner'/><div className='loader-text'>LOADING…</div></div></div>
  )
  if (error || !book) return (
    <div className='page-content'>
      <div className='empty-state'>
        <div className='empty-icon'>📭</div>
        <div className='empty-title'>Book not found</div>
        <Link to='/books' className='btn btn-ink' style={{ marginTop: 12 }}>← Back to Catalog</Link>
      </div>
    </div>
  )

  const stars = [1,2,3,4,5]
  const displayRating = hoverRating || userRating

  return (
    <div className='page-content' style={{ maxWidth: 960 }}>
      {/* Breadcrumb */}
      <div style={{ marginBottom: 20, fontSize: 13, color: 'var(--ink3)' }}>
        <Link to='/books' style={{ color: 'var(--ink3)', textDecoration: 'none' }}>Catalog</Link>
        <span style={{ margin: '0 8px' }}>›</span>
        <span style={{ color: 'var(--ink)' }}>{book.title}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 36 }}>
        {/* Book Cover */}
        <div>
          <div style={{
            aspectRatio: '3/4',
            background: `linear-gradient(160deg, ${book.coverColor || '#1a1208'}ee, ${book.coverColor || '#1a1208'}99)`,
            borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 80, boxShadow: '6px 6px 20px rgba(26,18,8,0.3)', marginBottom: 16,
            border: '1px solid rgba(255,255,255,0.05)'
          }}>
            {book.coverEmoji || '📖'}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Link to={`/books/${id}/edit`} className='btn btn-ink' style={{ justifyContent: 'center' }}>✎ Edit Book</Link>
            <Link to='/borrows' className='btn btn-teal' style={{ justifyContent: 'center' }}>📤 Checkout</Link>
            <button className='btn btn-rust' style={{ justifyContent: 'center' }} onClick={handleDelete}>🗑 Delete</button>
          </div>

          {/* Availability */}
          <div style={{ marginTop: 16, padding: '12px 14px', background: 'var(--paper2)', borderRadius: 8, border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--ink3)', marginBottom: 8 }}>Availability</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
              <span>Available</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--teal)', fontWeight: 600 }}>{book.availableCopies}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
              <span>Total Copies</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{book.copies}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>Times Borrowed</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--gold)', fontWeight: 600 }}>{book.borrowedCount || 0}</span>
            </div>
            <div style={{ marginTop: 10 }}>
              <span className={`badge badge-${book.status}`}>{book.status}</span>
            </div>
          </div>
        </div>

        {/* Book Info */}
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            <span className='badge badge-available' style={{ background: 'var(--gold-dim)', color: 'var(--gold)', borderColor: 'rgba(200,150,12,0.25)' }}>{book.genre}</span>
            {book.featured && <span className='badge badge-premium'>⭐ Featured</span>}
          </div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 700, lineHeight: 1.1, color: 'var(--ink)', marginBottom: 8 }}>
            {book.title}
          </h1>

          <p style={{ fontSize: 18, color: 'var(--ink3)', fontFamily: 'var(--font-body)', fontStyle: 'italic', marginBottom: 16 }}>
            by {book.author}
            {book.publishedYear ? ` · ${book.publishedYear}` : ''}
            {book.publisher ? ` · ${book.publisher}` : ''}
          </p>

          {/* Rating display */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 2 }}>
              {stars.map(s => (
                <span key={s} style={{ fontSize: 20, color: s <= (book.rating || 0) ? 'var(--gold)' : 'var(--paper3)', cursor: 'pointer' }}>★</span>
              ))}
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--gold)', fontWeight: 600 }}>{book.rating || 0}</span>
            <span style={{ fontSize: 13, color: 'var(--ink3)' }}>({(book.ratingsCount || 0).toLocaleString()} ratings)</span>
          </div>

          {/* Description */}
          {book.description && (
            <p style={{ fontSize: 16, lineHeight: 1.8, color: 'var(--ink)', fontFamily: 'var(--font-body)', marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
              {book.description}
            </p>
          )}

          {/* Details grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 24px', marginBottom: 24 }}>
            {[
              ['ISBN',      book.isbn      || '—'],
              ['Pages',     book.pages     || '—'],
              ['Language',  book.language  || '—'],
              ['Publisher', book.publisher || '—'],
              ['Shelf',     book.location?.shelf   || '—'],
              ['Section',   book.location?.section || '—'],
            ].map(([label, value]) => (
              <div key={label}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', color: 'var(--ink3)', marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: 14, fontWeight: 500, fontFamily: label === 'ISBN' ? 'var(--font-mono)' : 'var(--font-ui)' }}>{value}</div>
              </div>
            ))}
          </div>

          {/* Tags */}
          {book.tags?.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', color: 'var(--ink3)', marginBottom: 8 }}>Tags</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {book.tags.map(t => (
                  <span key={t} style={{ padding: '3px 10px', borderRadius: 20, fontSize: 12, background: 'var(--paper2)', border: '1px solid var(--border)', color: 'var(--ink3)' }}>
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Rate this book */}
          <div style={{ padding: '16px 18px', background: 'var(--paper2)', borderRadius: 8, border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>
              {ratingDone ? '✅ Thanks for rating!' : 'Rate this book'}
            </div>
            {!ratingDone && (
              <div style={{ display: 'flex', gap: 4 }}>
                {stars.map(s => (
                  <button key={s}
                    onMouseEnter={() => setHoverRating(s)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => handleRate(s)}
                    style={{ fontSize: 26, background: 'none', border: 'none', cursor: 'pointer', color: s <= displayRating ? 'var(--gold)' : 'var(--paper3)', transition: 'color 0.1s, transform 0.1s', transform: s <= displayRating ? 'scale(1.2)' : 'scale(1)' }}>
                    ★
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
