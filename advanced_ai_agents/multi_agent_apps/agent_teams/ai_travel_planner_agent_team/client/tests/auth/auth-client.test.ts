import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('better-auth/react', () => ({
  createAuthClient: vi.fn(() => ({
    signIn: { email: vi.fn() },
    signUp: { email: vi.fn() },
    signOut: vi.fn(),
    getSession: vi.fn(),
  })),
}))

describe('Auth Client Configuration', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('should create auth client with correct base URL configuration', async () => {
    const { createAuthClient } = await import('better-auth/react')
    await import('@/lib/auth-client')

    expect(createAuthClient).toHaveBeenCalledWith(
      expect.objectContaining({
        redirects: {
          afterSignIn: '/plan',
          afterSignOut: '/auth',
        },
        fetchOptions: {
          credentials: 'include',
        },
      })
    )
  })

  it('should use NEXT_PUBLIC_BASE_URL environment variable', async () => {
    const originalEnv = process.env.NEXT_PUBLIC_BASE_URL
    process.env.NEXT_PUBLIC_BASE_URL = 'https://example.com'

    vi.resetModules()
    const { createAuthClient } = await import('better-auth/react')
    await import('@/lib/auth-client')

    expect(createAuthClient).toHaveBeenCalledWith(
      expect.objectContaining({
        baseURL: 'https://example.com',
      })
    )

    process.env.NEXT_PUBLIC_BASE_URL = originalEnv
  })

  it('should fallback to empty string when BASE_URL is not set', async () => {
    const originalEnv = process.env.NEXT_PUBLIC_BASE_URL
    delete process.env.NEXT_PUBLIC_BASE_URL

    vi.resetModules()
    const { createAuthClient } = await import('better-auth/react')
    await import('@/lib/auth-client')

    expect(createAuthClient).toHaveBeenCalledWith(
      expect.objectContaining({
        baseURL: '',
      })
    )

    process.env.NEXT_PUBLIC_BASE_URL = originalEnv
  })

  it('should configure credentials to be included in fetch requests', async () => {
    const { createAuthClient } = await import('better-auth/react')
    await import('@/lib/auth-client')

    expect(createAuthClient).toHaveBeenCalledWith(
      expect.objectContaining({
        fetchOptions: {
          credentials: 'include',
        },
      })
    )
  })
})

describe('Auth Client Redirects', () => {
  it('should redirect to /plan after successful sign in', async () => {
    const { createAuthClient } = await import('better-auth/react')
    await import('@/lib/auth-client')

    const config = (createAuthClient as ReturnType<typeof vi.fn>).mock.calls[0][0]
    expect(config.redirects.afterSignIn).toBe('/plan')
  })

  it('should redirect to /auth after sign out', async () => {
    const { createAuthClient } = await import('better-auth/react')
    await import('@/lib/auth-client')

    const config = (createAuthClient as ReturnType<typeof vi.fn>).mock.calls[0][0]
    expect(config.redirects.afterSignOut).toBe('/auth')
  })
})
