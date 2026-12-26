import { useState } from 'react'
import { Lock, Mail } from 'lucide-react'
import api from './api'
import Brand from './components/Brand'

export default function Auth({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  const switchMode = (nextIsLogin) => {
    setIsLogin(nextIsLogin)
    setError('')
    setNotice('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)

    try {
      const payload = { email, password }
      const endpoint = isLogin ? '/auth/token/login/' : '/auth/users/'
      const { data } = await api.post(endpoint, payload)

      if (isLogin) {
        const token = data?.auth_token ?? data?.token ?? data?.key
        if (!token) {
          throw new Error('Login succeeded but token was not returned.')
        }
        const resolvedEmail = data?.email ?? email
        onAuthSuccess({ token, email: resolvedEmail })
      } else {
        setNotice('Account created successfully! Please sign in with your credentials.')
        setIsLogin(true)
        setPassword('')
      }
    } catch (err) {
      const data = err.response?.data
      let errorMsg = err.message || 'Authentication failed'
      if (data && typeof data === 'object') {
        const joined = Object.values(data).flat().filter(Boolean).join(' ')
        if (joined) errorMsg = joined
      }
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Brand />

        <div className="auth-intro">
          <h1>{isLogin ? 'Welcome back' : 'Create your account'}</h1>
          <p>Environmental telemetry platform for AtmoNode sensor networks.</p>
        </div>

        <div className="auth-tabs" role="group" aria-label="Authentication mode">
          <button
            type="button"
            className={`auth-tab ${isLogin ? 'active' : ''}`}
            onClick={() => switchMode(true)}
            aria-pressed={isLogin}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`auth-tab ${!isLogin ? 'active' : ''}`}
            onClick={() => switchMode(false)}
            aria-pressed={!isLogin}
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {notice && (
            <div className="banner success" role="status">
              {notice}
            </div>
          )}
          {error && (
            <div className="banner error" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email address</label>
            <div className="input-icon-wrap">
              <Mail size={16} strokeWidth={1.9} className="input-icon" aria-hidden="true" />
              <input
                id="auth-email"
                className="input"
                type="email"
                placeholder="name@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <div className="input-icon-wrap">
              <Lock size={16} strokeWidth={1.9} className="input-icon" aria-hidden="true" />
              <input
                id="auth-password"
                className="input"
                type="password"
                placeholder="••••••••"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading
              ? isLogin
                ? 'Signing in...'
                : 'Creating account...'
              : isLogin
                ? 'Sign in to dashboard'
                : 'Register account'}
          </button>
        </form>
      </div>
    </div>
  )
}
