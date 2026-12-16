import { useState } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import apiClient from './api/client'
import { AuthProvider, useAuth } from './auth/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import ApplicationsPage from './components/ApplicationsPage'
import ApplicationDetailsPage from './components/ApplicationDetailsPage'

function Brand() {
  return <Link to="/" className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900"><span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-sm text-white">A</span>ApplyTrack</Link>
}
function Shell() {
  return <div className="min-h-screen bg-slate-50"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><Brand/><nav className="flex items-center gap-2 text-sm font-semibold"><Link className="rounded-lg px-4 py-2 text-slate-600 hover:bg-slate-100" to="/login">Log in</Link><Link className="rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700" to="/register">Create account</Link></nav></div></header><Outlet/></div>
}
function Field({ label, ...props }) {
  return <label className="block text-sm font-semibold text-slate-700">{label}<input {...props} className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-normal outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"/></label>
}
function AuthPage({ mode }) {
  const registering = mode === 'register'
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  if (user) return <Navigate to="/dashboard" replace/>
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      if (registering) await register(values)
      else await login({ email: values.email, password: values.password })
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (err) {
      const data = err.response?.data
      const fields = data?.fieldErrors ? Object.values(data.fieldErrors).join(' ') : ''
      setError(fields || data?.error || data?.message || 'Could not connect to ApplyTrack. Please try again.')
    } finally { setBusy(false) }
  }
  return <main className="mx-auto grid min-h-[calc(100vh-73px)] max-w-6xl items-center gap-14 px-5 py-12 md:grid-cols-2 md:py-20">
    <section className="max-w-lg"><p className="mb-4 text-xs font-bold uppercase tracking-[.2em] text-indigo-600">Your next opportunity, organized</p><h1 className="text-4xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-5xl">{registering ? 'Make space for your next big move.' : 'Welcome back to your search.'}</h1><p className="mt-5 text-lg leading-8 text-slate-600">A calmer way to keep your job search moving forward, one opportunity at a time.</p><div className="mt-8 flex items-center gap-3 text-sm text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-500"/>Private account access, built for you</div></section>
    <section className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9"><h2 className="text-2xl font-bold text-slate-900">{registering ? 'Create your account' : 'Sign in'}</h2><p className="mt-2 text-sm text-slate-500">{registering ? 'Start bringing your opportunities together.' : 'Pick up where you left off.'}</p>
      <form className="mt-7 space-y-5" onSubmit={submit} noValidate>
        {registering && <Field label="Full name" autoComplete="name" required maxLength={100} value={values.name} onChange={e => setValues({...values, name:e.target.value})} placeholder="Your name"/>}
        <Field label="Email address" type="email" autoComplete="email" required value={values.email} onChange={e => setValues({...values, email:e.target.value})} placeholder="you@example.com"/>
        <Field label="Password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} required minLength={registering ? 8 : undefined} value={values.password} onChange={e => setValues({...values, password:e.target.value})} placeholder={registering ? 'At least 8 characters' : 'Your password'}/>
        {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        <button disabled={busy} className="w-full rounded-xl bg-indigo-600 px-4 py-3.5 font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">{busy ? 'Please wait…' : registering ? 'Create account' : 'Log in'}</button>
      </form><p className="mt-6 text-center text-sm text-slate-500">{registering ? 'Already have an account?' : 'New to ApplyTrack?'} <Link className="font-bold text-indigo-600 hover:text-indigo-700" to={registering ? '/login' : '/register'}>{registering ? 'Log in' : 'Create an account'}</Link></p>
    </section>
  </main>
}
function Dashboard() {
  const { user, logout } = useAuth()
  const [profile, setProfile] = useState(user)
  const [message, setMessage] = useState('')
  async function refreshProfile() {
    try { const { data } = await apiClient.get('/api/users/me'); setProfile(data); setMessage('Your profile is up to date.') }
    catch { setMessage('Your session expired. Please log in again.'); logout() }
  }
  return <main className="mx-auto max-w-6xl px-5 py-12 md:py-20"><div className="flex flex-wrap items-start justify-between gap-5"><div><p className="text-sm font-bold uppercase tracking-[.18em] text-indigo-600">Your workspace</p><h1 className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900">Good to see you, {profile?.name}.</h1><p className="mt-3 text-slate-600">Your ApplyTrack account is ready. Your job search tools will live here.</p></div><button onClick={logout} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100">Log out</button></div><section className="mt-10 grid gap-5 md:grid-cols-2"><div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-sm font-semibold text-slate-500">ACCOUNT</p><p className="mt-3 text-xl font-bold text-slate-900">{profile?.name}</p><p className="mt-1 text-slate-600">{profile?.email}</p><button onClick={refreshProfile} className="mt-6 text-sm font-bold text-indigo-600 hover:text-indigo-700">Refresh profile →</button>{message && <p role="status" className="mt-2 text-sm text-slate-500">{message}</p>}</div><Link to="/applications" className="flex min-h-48 flex-col justify-center rounded-2xl bg-indigo-600 p-7 text-white transition hover:bg-indigo-700"><p className="text-sm font-bold uppercase tracking-[.18em] text-indigo-200">Job search</p><h2 className="mt-3 text-2xl font-bold">Track your applications</h2><p className="mt-2 leading-6 text-indigo-100">Add opportunities, update their status, and keep your search moving.</p><span className="mt-5 font-bold">Open applications →</span></Link></section></main>
}
function NotFound() { return <main className="mx-auto max-w-6xl px-5 py-20"><h1 className="text-3xl font-bold">Page not found</h1><Link className="mt-4 inline-block text-indigo-600" to="/">Return home</Link></main> }
export default function App() {
  return <AuthProvider><Routes><Route element={<Shell/>}><Route path="/" element={<Navigate to="/login" replace/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/register" element={<AuthPage mode="register"/>}/><Route element={<ProtectedRoute/>}><Route path="/dashboard" element={<Dashboard/>}/><Route path="/applications" element={<ApplicationsPage/>}/><Route path="/applications/:id" element={<ApplicationDetailsPage/>}/></Route><Route path="*" element={<NotFound/>}/></Route></Routes></AuthProvider>
}
