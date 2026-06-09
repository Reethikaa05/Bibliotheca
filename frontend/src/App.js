import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Topbar    from './components/layout/Topbar'
import Dashboard from './pages/Dashboard'
import Books     from './pages/Books'
import BookDetail from './pages/BookDetail'
import BookForm  from './pages/BookForm'
import Members   from './pages/Members'
import Borrows   from './pages/Borrows'
import './styles/globals.css'

export default function App() {
  return (
    <BrowserRouter>
      <div className='app-shell'>
        <Topbar />
        <Routes>
          <Route path='/'              element={<Dashboard />} />
          <Route path='/books'         element={<Books />} />
          <Route path='/books/new'     element={<BookForm />} />
          <Route path='/books/:id'     element={<BookDetail />} />
          <Route path='/books/:id/edit' element={<BookForm />} />
          <Route path='/members'       element={<Members />} />
          <Route path='/borrows'       element={<Borrows />} />
        </Routes>
      </div>
      <Toaster position='top-right' toastOptions={{
        style: { background:'var(--paper)', color:'var(--ink)', border:'1px solid var(--border2)', fontSize:13, fontFamily:"'Nunito', sans-serif" },
        success: { iconTheme: { primary:'var(--teal)', secondary:'#fff' } },
        error:   { iconTheme: { primary:'var(--rust)', secondary:'#fff' } }
      }} />
    </BrowserRouter>
  )
}
