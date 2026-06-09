import { Link, NavLink } from 'react-router-dom'

export default function Topbar() {
  return (
    <header className='topbar'>
      <Link to='/' className='logo'>
        <div className='logo-seal'>📚</div>
        <span className='logo-text'>Biblio<span>theca</span></span>
      </Link>

      <nav className='nav-links'>
        <NavLink to='/'         end className={({isActive}) => `nav-link${isActive?' active':''}`}>Dashboard</NavLink>
        <NavLink to='/books'        className={({isActive}) => `nav-link${isActive?' active':''}`}>Catalog</NavLink>
        <NavLink to='/members'      className={({isActive}) => `nav-link${isActive?' active':''}`}>Members</NavLink>
        <NavLink to='/borrows'      className={({isActive}) => `nav-link${isActive?' active':''}`}>Circulation</NavLink>
      </nav>

      <Link to='/books/new' className='btn btn-ink btn-sm'>
        + Add Book
      </Link>
    </header>
  )
}
