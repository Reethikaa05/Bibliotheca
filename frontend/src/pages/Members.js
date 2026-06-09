import { useState, useEffect, useCallback } from 'react'
import { getMembers, createMember, updateMember, deleteMember } from '../services/api'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

const TYPES    = ['All','basic','premium','student','senior']
const STATUSES = ['All','active','suspended','expired']

const blankForm = { name:'', email:'', phone:'', membershipType:'basic', status:'active', address:'' }

function MemberModal({ member, onClose, onSaved }) {
  const [form, setForm] = useState(member
    ? { name:member.name, email:member.email, phone:member.phone||'', membershipType:member.membershipType, status:member.status, address:member.address||'' }
    : blankForm)
  const [saving, setSaving] = useState(false)
  const isEdit = !!member

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.name || !form.email) return toast.error('Name and email are required')
    setSaving(true)
    try {
      isEdit ? await updateMember(member._id, form) : await createMember(form)
      toast.success(isEdit ? 'Member updated!' : 'Member added!')
      onSaved(); onClose()
    } catch (err) { toast.error(err.message) }
    finally { setSaving(false) }
  }

  return (
    <div className='modal-backdrop' onClick={onClose}>
      <div className='modal' onClick={e => e.stopPropagation()}>
        <div className='modal-title'>{isEdit ? `Edit — ${member.name}` : 'Add New Member'}</div>
        <form onSubmit={handleSave}>
          <div className='form-row'>
            <div className='form-group'>
              <label className='form-label'>Full Name *</label>
              <input className='input' value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder='Jane Doe' required />
            </div>
            <div className='form-group'>
              <label className='form-label'>Email *</label>
              <input className='input' type='email' value={form.email} onChange={e => setForm({...form, email:e.target.value})} placeholder='jane@email.com' required />
            </div>
          </div>
          <div className='form-row'>
            <div className='form-group'>
              <label className='form-label'>Phone</label>
              <input className='input' value={form.phone} onChange={e => setForm({...form, phone:e.target.value})} placeholder='555-0100' />
            </div>
            <div className='form-group'>
              <label className='form-label'>Membership Type</label>
              <select className='input' value={form.membershipType} onChange={e => setForm({...form, membershipType:e.target.value})}>
                {TYPES.slice(1).map(t => <option key={t} value={t} style={{textTransform:'capitalize'}}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div className='form-row'>
            <div className='form-group'>
              <label className='form-label'>Status</label>
              <select className='input' value={form.status} onChange={e => setForm({...form, status:e.target.value})}>
                {STATUSES.slice(1).map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className='form-group'>
              <label className='form-label'>Address</label>
              <input className='input' value={form.address} onChange={e => setForm({...form, address:e.target.value})} placeholder='123 Main St' />
            </div>
          </div>
          <div className='modal-footer'>
            <button type='button' className='btn btn-ghost' onClick={onClose}>Cancel</button>
            <button type='submit' className='btn btn-ink' disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Update Member' : 'Add Member'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function MembersPage() {
  const [members, setMembers] = useState([])
  const [total,   setTotal]   = useState(0)
  const [page,    setPage]    = useState(1)
  const [pages,   setPages]   = useState(1)
  const [loading, setLoading] = useState(true)
  const [q,       setQ]       = useState('')
  const [qInput,  setQInput]  = useState('')
  const [typeF,   setTypeF]   = useState('All')
  const [statusF, setStatusF] = useState('All')
  const [modal,   setModal]   = useState(null) // null | 'add' | member

  useEffect(() => {
    const t = setTimeout(() => setQ(qInput), 350)
    return () => clearTimeout(t)
  }, [qInput])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getMembers({ q, status: statusF === 'All' ? '' : statusF, type: typeF === 'All' ? '' : typeF, page, limit: 15 })
      setMembers(res.members || []); setTotal(res.total || 0); setPages(res.pages || 1)
    } catch (err) { toast.error(err.message) }
    finally { setLoading(false) }
  }, [q, statusF, typeF, page])

  useEffect(() => { load() }, [load])

  const handleDelete = async (m) => {
    if (!window.confirm(`Remove ${m.name} from membership?`)) return
    try { await deleteMember(m._id); toast.success('Member removed'); load() }
    catch (err) { toast.error(err.message) }
  }

  const TIER_COLORS = { platinum:'var(--gold)', gold:'#d4af37', silver:'#9aa5b4', bronze:'#c8956a' }

  return (
    <div className='page-content'>
      <div className='page-header'>
        <div>
          <h1 className='page-title'>Members</h1>
          <p className='page-sub'>{total} registered members</p>
        </div>
        <button className='btn btn-ink' onClick={() => setModal('add')}>+ Add Member</button>
      </div>

      {/* Summary */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20 }}>
        {TYPES.slice(1).map(t => {
          const count = members.filter(m => m.membershipType === t).length
          return (
            <div key={t} className='stat-card' style={{ borderTopColor: TIER_COLORS[t] || 'var(--ink)', padding:'14px 16px' }}>
              <div className='stat-value' style={{ fontSize:22 }}>{count}</div>
              <div className='stat-label' style={{ textTransform:'capitalize' }}>{t}</div>
            </div>
          )
        })}
      </div>

      <div className='card'>
        {/* Filters */}
        <div className='filters-bar' style={{ borderRadius:'var(--radius) var(--radius) 0 0' }}>
          <div className='search-wrap'>
            <span className='search-icon'>🔍</span>
            <input className='search-input' placeholder='Search name, email, ID…' value={qInput} onChange={e => setQInput(e.target.value)} />
          </div>
          <select className='input' style={{width:130}} value={typeF}   onChange={e=>{setTypeF(e.target.value);setPage(1)}}>
            {TYPES.map(t=><option key={t}>{t==='All'?'All Types':t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
          </select>
          <select className='input' style={{width:130}} value={statusF} onChange={e=>{setStatusF(e.target.value);setPage(1)}}>
            {STATUSES.map(s=><option key={s}>{s==='All'?'All Status':s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
          </select>
          <button className='btn btn-ghost btn-sm' onClick={load}>↻ Refresh</button>
        </div>

        {loading ? (
          <div className='loader-wrap'><div className='spinner'/><div className='loader-text'>QUERYING MONGODB…</div></div>
        ) : members.length === 0 ? (
          <div className='empty-state'>
            <div className='empty-icon'>👥</div>
            <div className='empty-title'>No members found</div>
            <button className='btn btn-ink' style={{marginTop:12}} onClick={()=>setModal('add')}>Add First Member</button>
          </div>
        ) : (
          <>
            <div className='table-wrap'>
              <table className='data-table'>
                <thead>
                  <tr><th>Member</th><th>ID</th><th>Type</th><th>Status</th><th>Books Out</th><th>Total Borrowed</th><th>Joined</th><th>Expires</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {members.map(m => (
                    <tr key={m._id}>
                      <td>
                        <div style={{display:'flex',alignItems:'center',gap:10}}>
                          <div style={{width:32,height:32,borderRadius:'50%',background:`linear-gradient(135deg,var(--gold),#c8960c)`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,fontWeight:700,color:'#fff',flexShrink:0}}>
                            {m.name[0].toUpperCase()}
                          </div>
                          <div>
                            <div style={{fontWeight:600,fontSize:13}}>{m.name}</div>
                            <div style={{fontSize:11,color:'var(--ink3)'}}>{m.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className='td-mono'>{m.membershipId}</td>
                      <td><span className={`badge badge-${m.membershipType}`} style={{textTransform:'capitalize'}}>{m.membershipType}</span></td>
                      <td><span className={`badge badge-${m.status}`} style={{textTransform:'capitalize'}}>{m.status}</span></td>
                      <td style={{fontFamily:'var(--font-mono)',fontSize:12,color:'var(--gold)'}}>{m.booksCheckedOut?.length || 0}</td>
                      <td style={{fontFamily:'var(--font-mono)',fontSize:12}}>{m.totalBorrowed || 0}</td>
                      <td className='td-muted' style={{fontSize:11}}>{m.joinedAt ? format(new Date(m.joinedAt),'MMM d, yyyy') : '—'}</td>
                      <td className='td-muted' style={{fontSize:11}}>{m.expiresAt ? format(new Date(m.expiresAt),'MMM d, yyyy') : '—'}</td>
                      <td>
                        <div style={{display:'flex',gap:4}}>
                          <button className='btn btn-ghost btn-icon btn-sm' title='Edit'   onClick={()=>setModal(m)}>✎</button>
                          <button className='btn btn-rust  btn-icon btn-sm' title='Delete' onClick={()=>handleDelete(m)}>✕</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pages > 1 && (
              <div className='pagination'>
                <span style={{fontSize:12,color:'var(--ink3)',marginRight:8,fontFamily:'var(--font-mono)'}}>{total} members</span>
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

      {modal && (
        <MemberModal
          member={modal === 'add' ? null : modal}
          onClose={()=>setModal(null)}
          onSaved={load}
        />
      )}
    </div>
  )
}
