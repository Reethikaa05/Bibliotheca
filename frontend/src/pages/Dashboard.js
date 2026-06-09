import { Link } from 'react-router-dom'
import { useAsync } from '../hooks/useAsync'
import { getBookStats, getBorrows } from '../services/api'

const GENRE_COLORS = {
  Fiction:'#1e3a5f', 'Non-Fiction':'#3d2b1f', Science:'#0a2a1a',
  History:'#2a1a0a', Biography:'#1a1a3a', Fantasy:'#1a0a2a',
  Mystery:'#2a0a0a', Technology:'#0a1a2a', Philosophy:'#2a2a0a',
  'Self-Help':'#3a1a0a', Other:'#2a2a2a'
}

function StatCard({ icon, label, value, color, delay }) {
  return (
    <div className='stat-card' style={{ borderTopColor: color, animationDelay: delay }}>
      <div className='stat-icon'>{icon}</div>
      <div className='stat-value'>{typeof value === 'number' ? value.toLocaleString() : value}</div>
      <div className='stat-label'>{label}</div>
    </div>
  )
}

function GenreBar({ name, count, max }) {
  const pct = Math.round((count / max) * 100)
  const color = GENRE_COLORS[name] || '#2a2a2a'
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom: 4, fontSize: 12 }}>
        <span style={{ fontWeight: 600, color: 'var(--ink)' }}>{name}</span>
        <span style={{ color: 'var(--ink3)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>{count}</span>
      </div>
      <div style={{ height: 6, background: 'var(--paper3)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color === '#1e3a5f' ? 'var(--gold)' : 'var(--ink)', borderRadius: 4, transition: 'width 1s ease', opacity: 0.7 + (pct / 300) }} />
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { data: stats, loading: statsLoading } = useAsync(getBookStats)
  const { data: borrowsData } = useAsync(() => getBorrows({ status: 'overdue', limit: 5 }))

  if (statsLoading) return (
    <div className='page-content'>
      <div className='loader-wrap'><div className='spinner'/><div className='loader-text'>QUERYING MONGODB…</div></div>
    </div>
  )

  const s = stats || {}
  const maxGenreCount = Math.max(...(s.byGenre || []).map(g => g.count), 1)

  return (
    <div className='page-content'>
      <div className='page-header'>
        <div>
          <h1 className='page-title'>Library Dashboard</h1>
          <p className='page-sub'>Real-time statistics from MongoDB aggregations</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to='/books/new'   className='btn btn-ink'>+ Add Book</Link>
          <Link to='/members/new' className='btn btn-ghost'>+ Add Member</Link>
        </div>
      </div>

      {/* KPI Stats */}
      <div className='stats-grid'>
        <StatCard icon='📚' label='Total Books'      value={s.totalBooks    || 0} color='var(--gold)'  delay='0.05s' />
        <StatCard icon='📋' label='Total Copies'     value={s.totalCopies   || 0} color='var(--ink)'   delay='0.10s' />
        <StatCard icon='✅' label='Available'        value={s.availableCount|| 0} color='var(--teal)'  delay='0.15s' />
        <StatCard icon='📤' label='On Loan'          value={s.borrowedCount || 0} color='var(--gold2)' delay='0.20s' />
        <StatCard icon='⚠️' label='Overdue'          value={borrowsData?.total || '—'} color='var(--rust)'  delay='0.25s' />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr', gap: 16, marginBottom: 20 }}>

        {/* Genre breakdown — from MongoDB $group aggregation */}
        <div className='card' style={{ padding: '20px 22px' }}>
          <div style={{ fontFamily:'var(--font-display)', fontSize: 18, fontWeight: 600, marginBottom: 16, color: 'var(--ink)' }}>
            By Genre
            <span style={{ fontSize: 10, color: 'var(--ink3)', fontFamily: 'var(--font-ui)', fontWeight: 400, marginLeft: 8, letterSpacing: '1px', textTransform: 'uppercase' }}>$group agg</span>
          </div>
          {(s.byGenre || []).slice(0, 8).map(g => (
            <GenreBar key={g._id} name={g._id} count={g.count} max={maxGenreCount} />
          ))}
        </div>

        {/* Top Rated Books */}
        <div className='card' style={{ padding: '20px 22px' }}>
          <div style={{ fontFamily:'var(--font-display)', fontSize: 18, fontWeight: 600, marginBottom: 16 }}>
            Top Rated
            <span style={{ fontSize: 10, color: 'var(--ink3)', fontFamily: 'var(--font-ui)', fontWeight: 400, marginLeft: 8, letterSpacing: '1px', textTransform: 'uppercase' }}>$sort -rating</span>
          </div>
          {(s.topRated || []).map((book, i) => (
            <Link key={book._id} to={`/books/${book._id}`}
              style={{ display:'flex', alignItems:'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)', textDecoration: 'none', transition: 'opacity 0.15s' }}
              onMouseEnter={e => e.currentTarget.style.opacity = '0.7'}
              onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
              <span style={{ fontSize: 20 }}>{book.coverEmoji}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{book.title}</div>
                <div style={{ fontSize: 11, color: 'var(--ink3)' }}>{book.author}</div>
              </div>
              <div style={{ fontSize: 11, color: 'var(--gold)', fontFamily: 'var(--font-mono)', flexShrink: 0 }}>
                ★ {book.rating}
              </div>
            </Link>
          ))}
        </div>

        {/* Most Borrowed */}
        <div className='card' style={{ padding: '20px 22px' }}>
          <div style={{ fontFamily:'var(--font-display)', fontSize: 18, fontWeight: 600, marginBottom: 16 }}>
            Most Borrowed
            <span style={{ fontSize: 10, color: 'var(--ink3)', fontFamily: 'var(--font-ui)', fontWeight: 400, marginLeft: 8, letterSpacing: '1px', textTransform: 'uppercase' }}>$sort -borrowedCount</span>
          </div>
          {(s.mostBorrowed || []).map((book, i) => (
            <div key={book._id} style={{ display:'flex', alignItems:'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--paper2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--gold)', flexShrink: 0, fontFamily: 'var(--font-mono)' }}>
                {i + 1}
              </div>
              <span style={{ fontSize: 18 }}>{book.coverEmoji}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{book.title}</div>
                <div style={{ fontSize: 11, color: 'var(--ink3)' }}>{book.genre}</div>
              </div>
              <div style={{ fontSize: 11, color: 'var(--teal)', fontFamily: 'var(--font-mono)', flexShrink: 0 }}>
                {book.borrowedCount}×
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Overdue Alert */}
      {borrowsData?.borrows?.length > 0 && (
        <div style={{ background: 'var(--rust-dim)', border: '1px solid rgba(192,74,26,0.2)', borderRadius: 'var(--radius)', padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600, color: 'var(--rust)' }}>
              ⚠️ Overdue Books ({borrowsData.total})
            </div>
            <Link to='/borrows?status=overdue' className='btn btn-rust btn-sm'>View All</Link>
          </div>
          <div className='table-wrap'>
            <table className='data-table'>
              <thead><tr><th>Book</th><th>Member</th><th>Due Date</th><th>Fine</th><th>Action</th></tr></thead>
              <tbody>
                {borrowsData.borrows.map(b => (
                  <tr key={b._id}>
                    <td style={{ fontWeight: 500 }}>{b.book?.coverEmoji} {b.book?.title}</td>
                    <td className='td-muted'>{b.member?.name}</td>
                    <td style={{ color: 'var(--rust)', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
                      {b.dueDate ? new Date(b.dueDate).toLocaleDateString() : '—'}
                    </td>
                    <td style={{ color: 'var(--rust)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                      ${(b.fine || 0).toFixed(2)}
                    </td>
                    <td>
                      <Link to='/borrows' className='btn btn-rust btn-sm'>Manage</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
