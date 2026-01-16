import { vi } from 'vitest'

export const mockPrismaUser = {
  findUnique: vi.fn(),
  findFirst: vi.fn(),
  findMany: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}

export const mockPrismaSession = {
  findUnique: vi.fn(),
  findFirst: vi.fn(),
  findMany: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  deleteMany: vi.fn(),
}

export const mockPrismaAccount = {
  findUnique: vi.fn(),
  findFirst: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}

export const createMockPrismaClient = () => ({
  user: mockPrismaUser,
  session: mockPrismaSession,
  account: mockPrismaAccount,
  $connect: vi.fn(),
  $disconnect: vi.fn(),
  $transaction: vi.fn(),
})

export const resetPrismaMocks = () => {
  Object.values(mockPrismaUser).forEach((fn) => fn.mockReset())
  Object.values(mockPrismaSession).forEach((fn) => fn.mockReset())
  Object.values(mockPrismaAccount).forEach((fn) => fn.mockReset())
}
