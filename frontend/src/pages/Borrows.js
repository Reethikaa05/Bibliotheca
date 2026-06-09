import { useState, useCallback, useEffect } from 'react'
import { getBorrows, getBooks, getMembers, createBorrow, returnBook, renewBook } from '../services/api'
import { format, formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

const STATUSES = ['All','active','overdue','returned']

function CheckoutModal({ onClose, onSaved }) {
  const [books,   setBooks]   = useState([])
  const [members, setMembers] = useState([])
  const [form,    setForm]    = useState({ bookId:'', memberId:'', dueDate:'', notes:'' })
  const [saving,  setSaving]  = useState(false)

  useEffect(() => {
    Promise.all([
      getBooks({ status:'available', limit:50 }),
      getMembers({ status:'active', limit:50 })
    ]).then(([b, m]) => { setBooks(b.books||[]); setMembers(m.members||[]) })
  }, [])

  // Default due date: 14 days from now
  useEffect(() => {
    const d = new Date(); d.setDate(d.getDate()+14)
    setForm(f => ({ ...f, dueDate: d.toISOString().split('T')[0] }))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.bookId || !form.memberId) return toast.error('Select both a book and a member')
    setSaving(true)
    try {
      await createBorrow(form)
      toast.success('Book checked out successfully!')
      onSaved(); onClose()
    } catch (err) { toast.error(err.message) }
    finally { setSaving(false) }
  }

  return (
    <div className='modal-backdrop' onClick={onClose}>
      <div className='modal' onClick={e=>e.stopPropagation()}>
        <div className='modal-title'>📤 Check Out Book</div>
        <form onSubmit={handleSubmit}>
          <div className='form-group'>
            <label className='form-label'>Book *</label>
            <select className='input' value={form.bookId} onChange={e=>setForm({...form,bookId:e.target.value})} required>
              <option value=''>Select available book…</option>
              {books.map(b=>(
                <option key={b._id} value={b._id}>{b.coverEmoji} {b.title} — {b.author} ({b.availableCopies} available)</option>
              ))}
            </select>
          </div>
          <div className='form-group'>
            <label className='form-label'>Member *</label>
            <select className='input' value={form.memberId} onChange={e=>setForm({...form,memberId:e.target.value})} required>
              <option value=''>Select member…</option>
              {members.map(m=>(
                <option key={m._id} value={m._id}>{m.name} — {m.membershipId} ({m.membershipType})</option>
              ))}
            </select>
          </div>
          <div className='form-row'>
            <div className='form-group'>
              <label className='form-label'>Due Date *</label>
              <input className='input' type='date' value={form.dueDate} onChange={e=>setForm({...form,dueDate:e.target.value})} required min={new Date().toISOString().split('T')[0]} />
            </div>
            <div className='form-group'>
              <label className='form-label'>Notes</label>
              <input className='input' value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder='Optional notes…' />
            </div>
          </div>
          <div className='modal-footer'>
            <button type='button' className='btn btn-ghost' onClick={onClose}>Cancel</button>
            <button type='submit' className='btn btn-ink' disabled={saving}>{saving?'Checking out…':'✓ Check Out'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function BorrowsPage() {
  const [borrows, setBorrows] = useState([])
  const [total,   setTotal]   = useState(0)
  const [pages,   setPages]   = useState(1)
  const [page,    setPage]    = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusF, setStatusF] = useState('All')
  const [modal,   setModal]   = useState(false)
  const [acting,  setActing]  = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getBorrows({ status: statusF==='All'?'':statusF, page, limit:15 })
      setBorrows(res.borrows||[]); setTotal(res.total||0); setPages(res.pages||1)
    } catch (err) { toast.error(err.message) }
    finally { setLoading(false) }
  }, [statusF, page])

  useEffect(() => { load() }, [load])

  const handleReturn = async (borrowId, title) => {
    if (!window.confirm(`Return "${title}"?`)) return
    setActing(borrowId)
    try { await returnBook(borrowId); toast.success('Book returned!'); load() }
    catch (err) { toast.error(err.message) }
    finally { setActing(null) }
  }

  const handleRenew = async (borrowId) => {
    setActing(borrowId)
    try {
      const res = await renewBook(borrowId)
      toast.success(`Renewed! New due date: ${format(new Date(res.newDueDate),'MMM d, yyyy')}`)
      load()
    } catch (err) { toast.error(err.message) }
    finally { setActing(null) }
  }

  const statusCounts = borrows.reduce((acc, b) => { acc[b.status] = (acc[b.status]||0)+1; return acc }, {})

  return (
    <div className='page-content'>
      <div className='page-header'>
        <div>
          <h1 className='page-title'>Circulation</h1>
          <p className='page-sub'>Manage checkouts, returns and renewals</p>
        </div>
        <button className='btn btn-ink' onClick={()=>setModal(true)}>📤 Check Out Book</button>
      </div>

      {/* Quick stats */}
      <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12, marginBottom:20}}>
        {[
          {label:'Active Loans',  value:total, color:'var(--teal)', icon:'📤'},
          {label:'Overdue',       value:borrows.filter(b=>b.status==='overdue').length, color:'var(--rust)', icon:'⚠️'},
          {label:'Returned Today',value:borrows.filter(b=>b.status==='returned').length, color:'var(--ink)', icon:'✅'},
        ].map((s,i)=>(
          <div key={i} className='stat-card' style={{borderTopColor:s.color, padding:'14px 18px'}}>
            <div className='stat-icon' style={{fontSize:20, marginBottom:6}}>{s.icon}</div>
            <div className='stat-value' style={{fontSize:24}}>{s.value}</div>
            <div className='stat-label'>{s.label}</div>
          </div>
        ))}
      </div>

      <div className='card'>
        {/* Filters */}
        <div className='filters-bar' style={{borderRadius:'var(--radius) var(--radius) 0 0'}}>
          {STATUSES.map(s=>(
            <button key={s} onClick={()=>{setStatusF(s);setPage(1)}}
              className={`btn btn-sm ${statusF===s?'btn-ink':'btn-ghost'}`}
              style={{textTransform:'capitalize'}}>
              {s==='All'?'All Loans':s}
            </button>
          ))}
          <button className='btn btn-ghost btn-sm' style={{marginLeft:'auto'}} onClick={load}>↻ Refresh</button>
        </div>

        {loading ? (
          <div className='loader-wrap'><div className='spinner'/><div className='loader-text'>QUERYING MONGODB…</div></div>
        ) : borrows.length===0 ? (
          <div className='empty-state'>
            <div className='empty-icon'>📋</div>
            <div className='empty-title'>No circulation records</div>
            <div className='empty-sub'>Check out a book to get started</div>
            <button className='btn btn-ink' style={{marginTop:12}} onClick={()=>setModal(true)}>Check Out Book</button>
          </div>
        ) : (
          <>
            <div className='table-wrap'>
              <table className='data-table'>
                <thead>
                  <tr><th>Book</th><th>Member</th><th>Borrowed</th><th>Due Date</th><th>Status</th><th>Renewals</th><th>Fine</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {borrows.map(b=>{
                    const isOverdue  = b.status==='overdue'
                    const isReturned = b.status==='returned'
                    const dueDate    = b.dueDate ? new Date(b.dueDate) : null
                    const dueStr     = dueDate ? format(dueDate,'MMM d, yyyy') : '—'
                    const dueDist    = dueDate && !isReturned ? formatDistanceToNow(dueDate, {addSuffix:true}) : null
                    return (
                      <tr key={b._id}>
                        <td>
                          <div style={{display:'flex',alignItems:'center',gap:8}}>
                            <span style={{fontSize:20}}>{b.book?.coverEmoji||'📖'}</span>
                            <div>
                              <div style={{fontWeight:600, fontSize:13, maxWidth:160, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{b.book?.title}</div>
                              <div style={{fontSize:11, color:'var(--ink3)'}}>{b.book?.author}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{fontWeight:500, fontSize:13}}>{b.member?.name}</div>
                          <div className='td-mono' style={{fontSize:10}}>{b.member?.membershipId}</div>
                        </td>
                        <td className='td-muted' style={{fontSize:11}}>
                          {b.borrowedAt ? format(new Date(b.borrowedAt),'MMM d, yyyy') : '—'}
                        </td>
                        <td>
                          <div style={{fontSize:12, color: isOverdue ? 'var(--rust)' : 'var(--ink)', fontFamily:'var(--font-mono)', fontWeight: isOverdue ? 700 : 400}}>{dueStr}</div>
                          {dueDist && <div style={{fontSize:10, color: isOverdue ? 'var(--rust)' : 'var(--ink3)'}}>{dueDist}</div>}
                        </td>
                        <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
                        <td style={{fontFamily:'var(--font-mono)', fontSize:12, color:'var(--ink3)'}}>{b.renewalCount||0}/2</td>
                        <td style={{fontFamily:'var(--font-mono)', fontSize:12, color: b.fine>0 ? 'var(--rust)' : 'var(--ink3)', fontWeight: b.fine>0 ? 700 : 400}}>
                          {b.fine > 0 ? `$${b.fine.toFixed(2)}` : '—'}
                        </td>
                        <td>
                          {!isReturned ? (
                            <div style={{display:'flex',gap:4}}>
                              <button className='btn btn-teal btn-sm' disabled={acting===b._id} onClick={()=>handleReturn(b._id, b.book?.title)}>
                                {acting===b._id ? '…' : '↩ Return'}
                              </button>
                              {(b.renewalCount||0) < 2 && (
                                <button className='btn btn-ghost btn-sm' disabled={acting===b._id} onClick={()=>handleRenew(b._id)}>
                                  🔄 Renew
                                </button>
                              )}
                            </div>
                          ) : (
                            <span style={{fontSize:11, color:'var(--ink3)'}}>
                              {b.returnedAt ? format(new Date(b.returnedAt),'MMM d') : 'Returned'}
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {pages>1 && (
              <div className='pagination'>
                <span style={{fontSize:12,color:'var(--ink3)',marginRight:8,fontFamily:'var(--font-mono)'}}>{total} records</span>
                <button className='page-btn' onClick={()=>setPage(1)} disabled={page===1}>«</button>
                <button className='page-btn' onClick={()=>setPage(p=>p-1)} disabled={page===1}>‹</button>
                {Array.from({length:Math.min(5,pages)},(_,i)=>Math.max(1,Math.min(pages-4,page-2))+i).map(p=>(
                  <button key={p} className={`page-btn${p===page?' active':''}`} onClick={()=>setPage(p)}>{p}</button>
                ))}
                <button className='page-btn' onClick={()=>setPage(p=>p+1)} disabled={page>=pages}>›</button>
                <button className='page-btn' onClick={()=>setPage(pages)} disabled={page>=pages}>»</button>
              </div>
            )}
          </>
        )}
      </div>

      {modal && <CheckoutModal onClose={()=>setModal(false)} onSaved={load} />}
    </div>
  )
}
