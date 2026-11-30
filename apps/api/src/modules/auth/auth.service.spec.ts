import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const prisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  const jwt = {
    signAsync: jest.fn().mockResolvedValue('access.jwt'),
  };

  const config = {
    get: (key: string) => {
      const map: Record<string, string> = {
        JWT_ACCESS_SECRET: 'test-access',
        JWT_REFRESH_SECRET: 'test-refresh',
        JWT_ACCESS_TTL: '15m',
        JWT_REFRESH_TTL: '7d',
      };
      return map[key];
    },
  };

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(
      prisma as never,
      jwt as unknown as JwtService,
      config as unknown as ConfigService,
    );
  });

  it('rejects invalid password', async () => {
    const passwordHash = await bcrypt.hash('right-password', 4);
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'a@b.c',
      passwordHash,
      name: 'A',
      role: 'SUPER_ADMIN',
      isActive: true,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      service.login({ email: 'a@b.c', password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns tokens on valid login', async () => {
    const passwordHash = await bcrypt.hash('ChangeMe123!', 4);
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'admin@example.com',
      passwordHash,
      name: 'Admin',
      role: 'SUPER_ADMIN',
      isActive: true,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    prisma.user.update.mockResolvedValue({});
    prisma.refreshToken.create.mockResolvedValue({});

    const result = await service.login({
      email: 'admin@example.com',
      password: 'ChangeMe123!',
    });

    expect(result.accessToken).toBe('access.jwt');
    expect(result.refreshToken).toHaveLength(96);
    expect(result.user.email).toBe('admin@example.com');
  });
});
