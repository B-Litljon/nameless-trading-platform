import { User, IUserDocument } from '../models/User.model.js';
import { generateToken, getTokenExpiration } from '../middleware/auth.middleware.js';
import { ok, err, type Result } from '../types/result.types.js';
import type { ApiError } from '../types/api.types.js';
import { createError } from '../utils/result.js';

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  user: {
    id: string;
    email: string;
    name: string;
    createdAt: string;
    updatedAt: string;
  };
  token: string;
  expiresAt: string;
}

class AuthService {
  /**
   * Register a new user
   */
  async register(input: RegisterInput): Promise<Result<AuthResult, ApiError>> {
    const { email, password, name } = input;

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return err(createError('CONFLICT', 'Email already registered'));
    }

    // Create user
    const user = await User.create({
      email: email.toLowerCase(),
      password,
      name,
    });

    // Generate token
    const token = generateToken({
      userId: user.id,
      email: user.email,
    });

    return ok({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
      token,
      expiresAt: getTokenExpiration().toISOString(),
    });
  }

  /**
   * Login user
   */
  async login(input: LoginInput): Promise<Result<AuthResult, ApiError>> {
    const { email, password } = input;

    // Find user with password field
    const user = await User.findByEmail(email);
    if (!user) {
      return err(createError('UNAUTHORIZED', 'Invalid credentials'));
    }

    // Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return err(createError('UNAUTHORIZED', 'Invalid credentials'));
    }

    // Generate token
    const token = generateToken({
      userId: user.id,
      email: user.email,
    });

    return ok({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
      token,
      expiresAt: getTokenExpiration().toISOString(),
    });
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<Result<IUserDocument, ApiError>> {
    const user = await User.findById(userId);
    if (!user) {
      return err(createError('NOT_FOUND', 'User not found'));
    }
    return ok(user);
  }
}

export const authService = new AuthService();
