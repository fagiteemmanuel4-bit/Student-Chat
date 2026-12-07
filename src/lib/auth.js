import { createAuthClient } from '@neon/auth'

const authUrl = import.meta.env.VITE_NEON_AUTH_URL
export const authClient = authUrl ? createAuthClient(authUrl) : null

function client() {
  if (!authClient) throw new Error('Authentication is not configured.')
  return authClient
}

export async function getSession() {
  const { data, error } = await client().getSession()
  if (error) throw new Error(error.message || 'Could not check your session.')
  return data || null
}

export async function signUp({ email, password, name }) {
  const { error } = await client().signUp.email({ email, password, name })
  if (error) throw new Error(error.message || 'Account creation failed.')
  return getSession()
}

export async function signIn({ email, password }) {
  const { error } = await client().signIn.email({ email, password })
  if (error) throw new Error(error.message || 'Sign in failed.')
  return getSession()
}

export async function signInWithGoogle() {
  const { error } = await client().signIn.social({ provider: 'google', callbackURL: window.location.origin + '/' })
  if (error) throw new Error(error.message || 'Google sign-in could not start.')
}

async function profileRequest(method, body) {
  const session = await getSession()
  const token = session?.session?.token || session?.token
  if (!token) throw new Error('Your session expired. Please sign in again.')
  const response = await fetch('/api/profile', {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || 'Could not save your profile.')
  return payload.profile || null
}

export const getProfile = () => profileRequest('GET')
export const saveProfile = profile => profileRequest('POST', profile)
export async function signOut() {
  const { error } = await client().signOut()
  if (error) throw new Error(error.message || 'Could not sign out.')
}
