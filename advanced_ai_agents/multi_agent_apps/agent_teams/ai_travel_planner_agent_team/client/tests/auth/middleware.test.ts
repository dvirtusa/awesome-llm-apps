import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'

vi.mock('next/server', () => ({
  NextRequest: vi.fn(),
  NextResponse: {
    redirect: vi.fn((url: URL) => ({ type: 'redirect', url })),
    next: vi.fn(() => ({ type: 'next' })),
  },
}))

describe('Authentication Middleware', () => {
  const originalFetch = global.fetch
  const mockFetch = vi.fn()

  beforeEach(() => {
    vi.resetModules()
    global.fetch = mockFetch
    mockFetch.mockReset()
    ;(NextResponse.redirect as ReturnType<typeof vi.fn>).mockClear()
    ;(NextResponse.next as ReturnType<typeof vi.fn>).mockClear()
  })

  afterEach(() => {
    global.fetch = originalFetch
  })

  const createMockRequest = (url: string, cookies: string = '') => ({
    url,
    headers: {
      get: vi.fn((name: string) => (name === 'cookie' ? cookies : null)),
    },
  }) as unknown as NextRequest

  it('should redirect to /auth when session fetch fails', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 401 })

    const { middleware } = await import('@/middleware')
    const request = createMockRequest('http://localhost:3000/plan')

    await middleware(request)

    expect(NextResponse.redirect).toHaveBeenCalled()
  })

  it('should redirect to /auth when no session exists', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(null),
    })

    const { middleware } = await import('@/middleware')
    const request = createMockRequest('http://localhost:3000/plan')

    await middleware(request)

    expect(NextResponse.redirect).toHaveBeenCalled()
  })

  it('should allow access when valid session exists', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          user: { id: 'user-123', email: 'test@example.com' },
          session: { id: 'session-123' },
        }),
    })

    const { middleware } = await import('@/middleware')
    const request = createMockRequest('http://localhost:3000/plan')

    await middleware(request)

    expect(NextResponse.next).toHaveBeenCalled()
  })

  it('should forward cookies to session endpoint', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          user: { id: 'user-123' },
          session: { id: 'session-123' },
        }),
    })

    const { middleware } = await import('@/middleware')
    const sessionCookie = 'better-auth.session_token=abc123'
    const request = createMockRequest(
      'http://localhost:3000/plan',
      sessionCookie
    )

    await middleware(request)

    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: {
          cookie: sessionCookie,
        },
      })
    )
  })

  it('should call correct session endpoint URL', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ user: {}, session: {} }),
    })

    const { middleware } = await import('@/middleware')
    const request = createMockRequest('http://localhost:3000/plan')

    await middleware(request)

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/get-session'),
      expect.any(Object)
    )
  })
})

describe('Middleware Route Matching', () => {
  it('should only apply to /plan route', async () => {
    const { config } = await import('@/middleware')

    expect(config.matcher).toContain('/plan')
    expect(config.matcher).not.toContain('/auth')
    expect(config.matcher).not.toContain('/api')
  })
})

describe('Middleware Error Handling', () => {
  const mockFetch = vi.fn()

  beforeEach(() => {
    vi.resetModules()
    global.fetch = mockFetch
    mockFetch.mockReset()
  })

  it('should handle network errors gracefully', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'))

    const { middleware } = await import('@/middleware')
    const request = {
      url: 'http://localhost:3000/plan',
      headers: { get: () => '' },
    } as unknown as NextRequest

    await expect(middleware(request)).rejects.toThrow('Network error')
  })

  it('should handle JSON parse errors', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.reject(new Error('Invalid JSON')),
    })

    const { middleware } = await import('@/middleware')
    const request = {
      url: 'http://localhost:3000/plan',
      headers: { get: () => '' },
    } as unknown as NextRequest

    await expect(middleware(request)).rejects.toThrow('Invalid JSON')
  })
})
