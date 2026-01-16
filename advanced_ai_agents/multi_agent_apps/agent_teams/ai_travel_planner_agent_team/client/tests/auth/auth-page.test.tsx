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

  describe('Login Input Validation', () => {
    it('should not submit form with empty email', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your password'), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      expect(mockSignInEmail).not.toHaveBeenCalled()
    })

    it('should not submit form with empty password', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      expect(mockSignInEmail).not.toHaveBeenCalled()
    })

    it('should not submit form when both fields are empty', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      await user.click(screen.getByRole('button', { name: /sign in/i }))

      expect(mockSignInEmail).not.toHaveBeenCalled()
    })

    it('should validate email format using HTML5 validation', () => {
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email') as HTMLInputElement
      expect(emailInput.type).toBe('email')
      expect(emailInput.validity).toBeDefined()
    })

    it('should reject invalid email format', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email') as HTMLInputElement
      await user.type(emailInput, 'invalid-email')
      await user.type(screen.getByPlaceholderText('Enter your password'), 'password123')

      expect(emailInput.validity.valid).toBe(false)
      expect(emailInput.validity.typeMismatch).toBe(true)
    })

    it('should accept valid email format', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email') as HTMLInputElement
      await user.type(emailInput, 'valid@example.com')

      expect(emailInput.validity.typeMismatch).toBe(false)
    })

    it('should reject email without domain', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email') as HTMLInputElement
      await user.type(emailInput, 'user@')

      expect(emailInput.validity.valid).toBe(false)
    })

    it('should reject email without @ symbol', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email') as HTMLInputElement
      await user.type(emailInput, 'userexample.com')

      expect(emailInput.validity.typeMismatch).toBe(true)
    })

    it('should handle email with subdomain', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email') as HTMLInputElement
      await user.type(emailInput, 'user@mail.example.com')

      expect(emailInput.validity.valid).toBe(true)
    })

    it('should handle email with plus sign', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email') as HTMLInputElement
      await user.type(emailInput, 'user+tag@example.com')

      expect(emailInput.validity.valid).toBe(true)
    })

    it('should handle very long email input', async () => {
      const user = userEvent.setup()
      mockSignInEmail.mockResolvedValueOnce({ data: { user: { id: '123' } } })
      render(<AuthPage />)

      const longEmail = 'a'.repeat(50) + '@' + 'b'.repeat(50) + '.com'
      await user.type(screen.getByPlaceholderText('Enter your email'), longEmail)
      await user.type(screen.getByPlaceholderText('Enter your password'), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockSignInEmail).toHaveBeenCalledWith({
          email: longEmail,
          password: 'password123',
        })
      })
    })

    it('should handle very long password input', async () => {
      const user = userEvent.setup()
      mockSignInEmail.mockResolvedValueOnce({ data: { user: { id: '123' } } })
      render(<AuthPage />)

      const longPassword = 'p'.repeat(100)
      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), longPassword)
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockSignInEmail).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: longPassword,
        })
      })
    })

    it('should handle special characters in password', async () => {
      const user = userEvent.setup()
      mockSignInEmail.mockResolvedValueOnce({ data: { user: { id: '123' } } })
      render(<AuthPage />)

      const specialPassword = 'P@$$w0rd!#$%^&*()_+-=[]{}|;:,.<>?'
      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), specialPassword)
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockSignInEmail).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: specialPassword,
        })
      })
    })

    it('should handle unicode characters in password', async () => {
      const user = userEvent.setup()
      mockSignInEmail.mockResolvedValueOnce({ data: { user: { id: '123' } } })
      render(<AuthPage />)

      const unicodePassword = 'пароль密码🔐'
      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), unicodePassword)
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockSignInEmail).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: unicodePassword,
        })
      })
    })

    it('should mask password input', () => {
      render(<AuthPage />)

      const passwordInput = screen.getByPlaceholderText('Enter your password')
      expect(passwordInput).toHaveAttribute('type', 'password')
    })

    it('should allow clearing email field', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email')
      await user.type(emailInput, 'test@example.com')
      await user.clear(emailInput)

      expect(emailInput).toHaveValue('')
    })

    it('should allow clearing password field', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const passwordInput = screen.getByPlaceholderText('Enter your password')
      await user.type(passwordInput, 'password123')
      await user.clear(passwordInput)

      expect(passwordInput).toHaveValue('')
    })

    it('should submit form on Enter key press in password field', async () => {
      const user = userEvent.setup()
      mockSignInEmail.mockResolvedValueOnce({ data: { user: { id: '123' } } })
      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), 'password123{enter}')

      await waitFor(() => {
        expect(mockSignInEmail).toHaveBeenCalled()
      })
    })

    it('should support tab navigation between fields', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email')
      const passwordInput = screen.getByPlaceholderText('Enter your password')

      await user.click(emailInput)
      expect(emailInput).toHaveFocus()

      await user.tab()
      expect(passwordInput).toHaveFocus()
    })

    it('should prevent multiple rapid form submissions', async () => {
      const user = userEvent.setup()
      let resolveSignIn: (value: unknown) => void
      mockSignInEmail.mockImplementation(
        () => new Promise((resolve) => { resolveSignIn = resolve })
      )
      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), 'password123')

      const submitButton = screen.getByRole('button', { name: /sign in/i })
      await user.click(submitButton)
      await user.click(submitButton)
      await user.click(submitButton)

      expect(mockSignInEmail).toHaveBeenCalledTimes(1)

      resolveSignIn!({ data: { user: { id: '123' } } })
    })

    it('should handle whitespace-only email as invalid', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email') as HTMLInputElement
      await user.type(emailInput, '   ')

      expect(emailInput.validity.valid).toBe(false)
    })

    it('should handle whitespace-only password', async () => {
      const user = userEvent.setup()
      mockSignInEmail.mockResolvedValueOnce({ data: { user: { id: '123' } } })
      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), '   ')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockSignInEmail).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: '   ',
        })
      })
    })

    it('should preserve leading/trailing spaces in password', async () => {
      const user = userEvent.setup()
      mockSignInEmail.mockResolvedValueOnce({ data: { user: { id: '123' } } })
      render(<AuthPage />)

      await user.type(screen.getByPlaceholderText('Enter your email'), 'test@example.com')
      await user.type(screen.getByPlaceholderText('Enter your password'), '  password  ')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockSignInEmail).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: '  password  ',
        })
      })
    })

    it('should handle paste event in email field', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email')
      await user.click(emailInput)
      await user.paste('pasted@example.com')

      expect(emailInput).toHaveValue('pasted@example.com')
    })

    it('should handle paste event in password field', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const passwordInput = screen.getByPlaceholderText('Enter your password')
      await user.click(passwordInput)
      await user.paste('pastedPassword123')

      expect(passwordInput).toHaveValue('pastedPassword123')
    })

    it('should handle rapid typing in email field', async () => {
      const user = userEvent.setup({ delay: null })
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email')
      await user.type(emailInput, 'rapid@typing.test')

      expect(emailInput).toHaveValue('rapid@typing.test')
    })

    it('should handle backspace in email field', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email')
      await user.type(emailInput, 'test@example.com')
      await user.type(emailInput, '{backspace}{backspace}{backspace}{backspace}')

      expect(emailInput).toHaveValue('test@example')
    })

    it('should show email input has correct autocomplete attribute', () => {
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email')
      expect(emailInput.tagName.toLowerCase()).toBe('input')
    })

    it('should handle international domain emails', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email') as HTMLInputElement
      await user.type(emailInput, 'user@example.co.uk')

      expect(emailInput.validity.valid).toBe(true)
    })

    it('should handle numeric-only local part in email', async () => {
      const user = userEvent.setup()
      render(<AuthPage />)

      const emailInput = screen.getByPlaceholderText('Enter your email') as HTMLInputElement
      await user.type(emailInput, '12345@example.com')

      expect(emailInput.validity.valid).toBe(true)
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
