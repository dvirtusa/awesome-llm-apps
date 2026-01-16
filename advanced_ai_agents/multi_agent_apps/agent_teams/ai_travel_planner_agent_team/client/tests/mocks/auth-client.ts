import { vi } from 'vitest'

export const mockSignInEmail = vi.fn()
export const mockSignUpEmail = vi.fn()
export const mockSignOut = vi.fn()
export const mockGetSession = vi.fn()

export const createMockAuthClient = () => ({
  signIn: {
    email: mockSignInEmail,
  },
  signUp: {
    email: mockSignUpEmail,
  },
  signOut: mockSignOut,
  getSession: mockGetSession,
})

export const resetAuthMocks = () => {
  mockSignInEmail.mockReset()
  mockSignUpEmail.mockReset()
  mockSignOut.mockReset()
  mockGetSession.mockReset()
}
