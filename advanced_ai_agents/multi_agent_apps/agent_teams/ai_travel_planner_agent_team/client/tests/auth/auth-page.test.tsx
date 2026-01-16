import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AuthPage from '@/app/auth/page'

const mockPush = vi.fn()
const mockSignInEmail = vi.fn()
const mockSignUpEmail = vi.fn()
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
}

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}))

vi.mock('@/lib/auth-client', () => ({
  authClient: {
    signIn: {
      email: (...args: unknown[]) => mockSignInEmail(...args),
    },
    signUp: {
      email: (...args: unknown[]) => mockSignUpEmail(...args),
    },
  },
}))

vi.mock('sonner', () => ({
  toast: mockToast,
}))

describe('AuthPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSignInEmail.mockReset()
    mockSignUpEmail.mockReset()
    mockPush.mockReset()
    mockToast.success.mockReset()
    mockToast.error.mockReset()
  })

  describe('Rendering', () => {
    it('should render the auth page with sign in and sign up tabs', () => {
      render(<AuthPage />)

      expect(screen.getByText('Welcome')).toBeInTheDocument()
      expect(screen.getByText('Sign in to your account or create a new one')).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /sign in/i })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /sign up/i })).toBeInTheDocument()
    })

    it('should show sign in form by default', () => {
      render(<AuthPage />)

      expect(screen.getByPlaceholderText('Enter your email')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('Enter your password')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    })

    it('should show sign up form when sign up tab is clicked', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      await user.click(screen.getByRole('tab', { name: /sign up/i }))

      expect(screen.getByPlaceholderText('Enter your name')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument()
    })
  })

  describe('Sign In Flow', () => {
    it('should call signIn.email with correct credentials', async () => {
      const user = userEvent.setup()
      mockSignInEmail.mockResolvedValueOnce({ data: { user: { id: '123' } } })

      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockSignInEmail).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: 'password123',
        })
      })
    })

    it('should redirect to /plan on successful sign in', async () => {
      const user = userEvent.setup()
      mockSignInEmail.mockResolvedValueOnce({ data: { user: { id: '123' } } })

      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockToast.success).toHaveBeenCalledWith('Welcome back! Redirecting to your dashboard...')
        expect(mockPush).toHaveBeenCalledWith('/plan')
      })
    })

    it('should show error toast when sign in fails with error response', async () => {
      const user = userEvent.setup()
      mockSignInEmail.mockResolvedValueOnce({
        error: { message: 'Invalid credentials' },
      })

      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), 'wrongpassword')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith('Invalid credentials')
        expect(mockPush).not.toHaveBeenCalled()
      })
    })

    it('should show generic error toast when sign in throws exception', async () => {
      const user = userEvent.setup()
      mockSignInEmail.mockRejectedValueOnce(new Error('Network error'))

      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith('An unexpected error occurred')
      })
    })

    it('should disable button and show loading state during sign in', async () => {
      const user = userEvent.setup()
      let resolveSignIn: (value: unknown) => void
      mockSignInEmail.mockImplementationOnce(
        () => new Promise((resolve) => { resolveSignIn = resolve })
      )

      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /signing in/i })).toBeDisabled()
      })

      resolveSignIn!({ data: { user: { id: '123' } } })

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /sign in/i })).not.toBeDisabled()
      })
    })
  })

  describe('Sign Up Flow', () => {
    it('should call signUp.email with correct data', async () => {
      const user = userEvent.setup()
      mockSignUpEmail.mockResolvedValueOnce({ data: { user: { id: '123' } } })

      render(<AuthPage />)

      await user.click(screen.getByRole('tab', { name: /sign up/i }))
      await user.type(screen.getByPlaceholderText('Enter your name'), 'John Doe')
      await user.type(screen.getByPlaceholderText('Enter your email'), 'john@example.com')
      await user.type(screen.getByPlaceholderText('Create a password'), 'newpassword123')
      await user.click(screen.getByRole('button', { name: /sign up/i }))

      await waitFor(() => {
        expect(mockSignUpEmail).toHaveBeenCalledWith({
          email: 'john@example.com',
          password: 'newpassword123',
          name: 'John Doe',
        })
      })
    })

    it('should redirect to /plan on successful sign up', async () => {
      const user = userEvent.setup()
      mockSignUpEmail.mockResolvedValueOnce({ data: { user: { id: '123' } } })

      render(<AuthPage />)

      await user.click(screen.getByRole('tab', { name: /sign up/i }))
      await user.type(screen.getByPlaceholderText('Enter your name'), 'John Doe')
      await user.type(screen.getByPlaceholderText('Enter your email'), 'john@example.com')
      await user.type(screen.getByPlaceholderText('Create a password'), 'newpassword123')
      await user.click(screen.getByRole('button', { name: /sign up/i }))

      await waitFor(() => {
        expect(mockToast.success).toHaveBeenCalledWith('Account created successfully! Redirecting...')
        expect(mockPush).toHaveBeenCalledWith('/plan')
      })
    })

    it('should show error toast when sign up fails', async () => {
      const user = userEvent.setup()
      mockSignUpEmail.mockResolvedValueOnce({
        error: { message: 'Email already exists' },
      })

      render(<AuthPage />)

      await user.click(screen.getByRole('tab', { name: /sign up/i }))
      await user.type(screen.getByPlaceholderText('Enter your name'), 'John Doe')
      await user.type(screen.getByPlaceholderText('Enter your email'), 'existing@example.com')
      await user.type(screen.getByPlaceholderText('Create a password'), 'password123')
      await user.click(screen.getByRole('button', { name: /sign up/i }))

      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith('Email already exists')
        expect(mockPush).not.toHaveBeenCalled()
      })
    })

    it('should show generic error toast when sign up throws exception', async () => {
      const user = userEvent.setup()
      mockSignUpEmail.mockRejectedValueOnce(new Error('Server error'))

      render(<AuthPage />)

      await user.click(screen.getByRole('tab', { name: /sign up/i }))
      await user.type(screen.getByPlaceholderText('Enter your name'), 'John Doe')
      await user.type(screen.getByPlaceholderText('Enter your email'), 'john@example.com')
      await user.type(screen.getByPlaceholderText('Create a password'), 'password123')
      await user.click(screen.getByRole('button', { name: /sign up/i }))

      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith('An unexpected error occurred')
      })
    })

    it('should disable button and show loading state during sign up', async () => {
      const user = userEvent.setup()
      let resolveSignUp: (value: unknown) => void
      mockSignUpEmail.mockImplementationOnce(
        () => new Promise((resolve) => { resolveSignUp = resolve })
      )

      render(<AuthPage />)

      await user.click(screen.getByRole('tab', { name: /sign up/i }))
      await user.type(screen.getByPlaceholderText('Enter your name'), 'John Doe')
      await user.type(screen.getByPlaceholderText('Enter your email'), 'john@example.com')
      await user.type(screen.getByPlaceholderText('Create a password'), 'password123')
      await user.click(screen.getByRole('button', { name: /sign up/i }))

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /creating account/i })).toBeDisabled()
      })

      resolveSignUp!({ data: { user: { id: '123' } } })

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /sign up/i })).not.toBeDisabled()
      })
    })
  })

  describe('Form Validation', () => {
    it('should have required email field', () => {
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email')
      expect(emailInput).toHaveAttribute('required')
      expect(emailInput).toHaveAttribute('type', 'email')
    })

    it('should have required password field', () => {
      render(<AuthPage />)

      const passwordInput = screen.getByPlaceholderText('Enter your password')
      expect(passwordInput).toHaveAttribute('required')
      expect(passwordInput).toHaveAttribute('type', 'password')
    })

    it('should have required name field in sign up', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      await user.click(screen.getByRole('tab', { name: /sign up/i }))

      const nameInput = screen.getByPlaceholderText('Enter your name')
      expect(nameInput).toHaveAttribute('required')
    })
  })

  describe('Input Handling', () => {
    it('should update form state when typing in email field', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email')
      await user.type(emailInput, 'test@example.com')

      expect(emailInput).toHaveValue('test@example.com')
    })

    it('should update form state when typing in password field', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const passwordInput = screen.getByPlaceholderText('Enter your password')
      await user.type(passwordInput, 'mypassword')

      expect(passwordInput).toHaveValue('mypassword')
    })

    it('should share email and password state between sign in and sign up tabs', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your email'), 'shared@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), 'sharedpass')

      await user.click(screen.getByRole('tab', { name: /sign up/i }))

      expect(screen.getByPlaceholderText('Enter your email')).toHaveValue('shared@example.com')
      expect(screen.getByPlaceholderText('Create a password')).toHaveValue('sharedpass')
    })
  })
})
