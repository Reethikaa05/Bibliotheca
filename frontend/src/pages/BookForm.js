import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createBook, updateBook, getBook } from '../services/api'
import toast from 'react-hot-toast'

const GENRES   = ['Fiction','Non-Fiction','Science','History','Biography','Fantasy','Mystery','Romance','Thriller','Horror','Self-Help','Technology','Philosophy','Art','Travel','Children','Poetry','Other']
const STATUSES = ['available','borrowed','reserved','maintenance']
const LANGUAGES= ['English','Spanish','French','German','Portuguese','Italian','Japanese','Chinese','Arabic','Russian','Other']
const EMOJIS   = ['📖','📚','📕','📗','📘','📙','🔖','📜','🗺️','⚗️','🔬','🎭','🎨','🌍','🧠','💡','🚀','⚡','🌊','🔮']
const COLORS   = ['#1e3a5f','#2d4a1e','#1a1a2e','#3d2b1f','#1a2a3a','#2a1a3a','#1a3a2a','#3a1a1a','#2a2a1a','#1a2a1a','#3a2a1a','#1a1a3a']

const blank = {
  title: '', author: '', isbn: '', genre: 'Fiction', description: '',
  publishedYear: '', publisher: '', pages: '', language: 'English',
  coverColor: '#1e3a5f', coverEmoji: '📖', status: 'available',
  copies: 1, tags: '', featured: false,
  location: { shelf: '', row: '', section: '' }
}

export default function BookForm() {
  const { id } = useParams()
  const isEdit  = !!id
  const navigate = useNavigate()
  const [form,    setForm]    = useState(blank)
  const [saving,  setSaving]  = useState(false)
  const [loading, setLoading] = useState(isEdit)

  useEffect(() => {
    if (!isEdit) return
    getBook(id).then(book => {
      setForm({
        title:        book.title        || '',
        author:       book.author       || '',
        isbn:         book.isbn         || '',
        genre:        book.genre        || 'Fiction',
        description:  book.description  || '',
        publishedYear:book.publishedYear|| '',
        publisher:    book.publisher    || '',
        pages:        book.pages        || '',
        language:     book.language     || 'English',
        coverColor:   book.coverColor   || '#1e3a5f',
        coverEmoji:   book.coverEmoji   || '📖',
        status:       book.status       || 'available',
        copies:       book.copies       || 1,
        tags:         (book.tags || []).join(', '),
        featured:     book.featured     || false,
        location: {
          shelf:   book.location?.shelf   || '',
          row:     book.location?.row     || '',
          section: book.location?.section || ''
        }
      })
      setLoading(false)
    }).catch(() => { toast.error('Book not found'); navigate('/books') })
  }, [id, isEdit, navigate])

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))
  const setLoc = (key, val) => setForm(f => ({ ...f, location: { ...f.location, [key]: val } }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.author.trim()) return toast.error('Title and Author are required')
    setSaving(true)
    try {
      const payload = {
        ...form,
        tags:         form.tags.split(',').map(t => t.trim()).filter(Boolean),
        copies:       Number(form.copies),
        pages:        form.pages ? Number(form.pages) : undefined,
        publishedYear:form.publishedYear ? Number(form.publishedYear) : undefined,
        availableCopies: isEdit ? undefined : Number(form.copies),
      }
      if (isEdit) {
        await updateBook(id, payload)
        toast.success('Book updated!')
      } else {
        await createBook(payload)
        toast.success('Book added to catalog!')
      }
      navigate('/books')
    } catch (err) {
      toast.error(err.message)
    } finally { setSaving(false) }
  }

  if (loading) return (
    <div className='page-content'><div className='loader-wrap'><div className='spinner'/></div></div>
  )

  return (
    <div className='page-content' style={{ maxWidth: 860 }}>
      <div className='page-header'>
        <div>
          <h1 className='page-title'>{isEdit ? 'Edit Book' : 'Add New Book'}</h1>
          <p className='page-sub'>{isEdit ? 'Update book information' : 'Add a new book to the catalog'}</p>
        </div>
        <button className='btn btn-ghost' onClick={() => navigate(-1)}>← Cancel</button>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20 }}>

          {/* Main Fields */}
          <div>
            <div className='card' style={{ padding: 24, marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', color: 'var(--ink3)', marginBottom: 16 }}>Book Information</div>

              <div className='form-group'>
                <label className='form-label'>Title *</label>
                <input className='input' value={form.title} onChange={e => set('title', e.target.value)} placeholder='e.g. The Great Gatsby' required />
              </div>

              <div className='form-row'>
                <div className='form-group'>
                  <label className='form-label'>Author *</label>
                  <input className='input' value={form.author} onChange={e => set('author', e.target.value)} placeholder='e.g. F. Scott Fitzgerald' required />
                </div>
                <div className='form-group'>
                  <label className='form-label'>ISBN</label>
                  <input className='input' value={form.isbn} onChange={e => set('isbn', e.target.value)} placeholder='10 or 13 digits' />
                </div>
              </div>

              <div className='form-row'>
                <div className='form-group'>
                  <label className='form-label'>Genre</label>
                  <select className='input' value={form.genre} onChange={e => set('genre', e.target.value)}>
                    {GENRES.map(g => <option key={g}>{g}</option>)}
                  </select>
                </div>
                <div className='form-group'>
                  <label className='form-label'>Language</label>
                  <select className='input' value={form.language} onChange={e => set('language', e.target.value)}>
                    {LANGUAGES.map(l => <option key={l}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div className='form-row'>
                <div className='form-group'>
                  <label className='form-label'>Publisher</label>
                  <input className='input' value={form.publisher} onChange={e => set('publisher', e.target.value)} placeholder='e.g. Penguin Books' />
                </div>
                <div className='form-group'>
                  <label className='form-label'>Published Year</label>
                  <input className='input' type='number' value={form.publishedYear} onChange={e => set('publishedYear', e.target.value)} placeholder='e.g. 1925' min='1000' max={new Date().getFullYear()} />
                </div>
              </div>

              <div className='form-row'>
                <div className='form-group'>
                  <label className='form-label'>Pages</label>
                  <input className='input' type='number' value={form.pages} onChange={e => set('pages', e.target.value)} placeholder='e.g. 320' min='1' />
                </div>
                <div className='form-group'>
                  <label className='form-label'>Number of Copies</label>
                  <input className='input' type='number' value={form.copies} onChange={e => set('copies', e.target.value)} min='0' max='99' />
                </div>
              </div>

              <div className='form-group'>
                <label className='form-label'>Description</label>
                <textarea className='input' rows={4} value={form.description} onChange={e => set('description', e.target.value)} placeholder='Brief description of the book…' />
              </div>

              <div className='form-group'>
                <label className='form-label'>Tags (comma-separated)</label>
                <input className='input' value={form.tags} onChange={e => set('tags', e.target.value)} placeholder='classic, fiction, american, roaring-twenties' />
              </div>
            </div>

            {/* Location */}
            <div className='card' style={{ padding: 24 }}>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', color: 'var(--ink3)', marginBottom: 16 }}>Shelf Location</div>
              <div className='form-row-3'>
                <div className='form-group'>
                  <label className='form-label'>Shelf</label>
                  <input className='input' value={form.location.shelf} onChange={e => setLoc('shelf', e.target.value)} placeholder='e.g. A' />
                </div>
                <div className='form-group'>
                  <label className='form-label'>Row</label>
                  <input className='input' value={form.location.row} onChange={e => setLoc('row', e.target.value)} placeholder='e.g. 3' />
                </div>
                <div className='form-group'>
                  <label className='form-label'>Section</label>
                  <input className='input' value={form.location.section} onChange={e => setLoc('section', e.target.value)} placeholder='e.g. Fiction' />
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Preview */}
            <div className='card' style={{ padding: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', color: 'var(--ink3)', marginBottom: 14 }}>Cover Preview</div>
              <div style={{
                aspectRatio: '3/4', background: `linear-gradient(160deg, ${form.coverColor}ee, ${form.coverColor}88)`,
                borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 64, marginBottom: 14, boxShadow: '4px 4px 12px rgba(26,18,8,0.2)'
              }}>
                {form.coverEmoji}
              </div>

              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--ink3)', marginBottom: 8 }}>Spine Color</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                {COLORS.map(c => (
                  <button key={c} type='button' onClick={() => set('coverColor', c)}
                    style={{ width: 24, height: 24, borderRadius: '50%', background: c, cursor: 'pointer', border: form.coverColor === c ? '3px solid var(--gold)' : '2px solid transparent', transition: 'border 0.15s' }} />
                ))}
              </div>

              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--ink3)', marginBottom: 8 }}>Cover Emoji</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {EMOJIS.map(e => (
                  <button key={e} type='button' onClick={() => set('coverEmoji', e)}
                    style={{ width: 32, height: 32, borderRadius: 6, fontSize: 16, cursor: 'pointer', background: form.coverEmoji === e ? 'var(--gold-dim)' : 'var(--paper2)', border: form.coverEmoji === e ? '1px solid rgba(200,150,12,0.4)' : '1px solid var(--border)', transition: 'all 0.15s' }}>
                    {e}
                  </button>
                ))}
              </div>
            </div>

            {/* Status & Options */}
            <div className='card' style={{ padding: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', color: 'var(--ink3)', marginBottom: 14 }}>Status & Options</div>
              <div className='form-group'>
                <label className='form-label'>Status</label>
                <select className='input' value={form.status} onChange={e => set('status', e.target.value)}>
                  {STATUSES.map(s => <option key={s} value={s} style={{ textTransform: 'capitalize' }}>{s}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                <input type='checkbox' id='featured' checked={form.featured} onChange={e => set('featured', e.target.checked)}
                  style={{ accentColor: 'var(--gold)', width: 16, height: 16 }} />
                <label htmlFor='featured' style={{ fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>⭐ Featured book</label>
              </div>
            </div>

            {/* Submit */}
            <button type='submit' className='btn btn-ink' disabled={saving} style={{ justifyContent: 'center', padding: '12px' }}>
              {saving ? 'Saving…' : isEdit ? '✓ Update Book' : '+ Add to Catalog'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
