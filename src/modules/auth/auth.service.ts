import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AuthRepository } from "./auth.repository";
import {
  RegisterInput,
  LoginInput,
  AuthTokens,
  JwtPayload,
} from "./auth.types";
import { env } from "../../config/env";

const SALT_ROUNDS = 10;

export class AuthService {
  constructor(private repository: AuthRepository) {}

  async register(input: RegisterInput) {
    const existing = await this.repository.findByEmail(input.email);
    if (existing) {
      throw new Error("EMAIL_ALREADY_EXISTS");
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    const user = await this.repository.create(input.email, passwordHash);

    return this.generateTokens({ userId: user.id, email: user.email });
  }

  async login(input: LoginInput): Promise<AuthTokens> {
    const user = await this.repository.findByEmail(input.email);
    if (!user) {
      throw new Error("INVALID_CREDENTIALS");
    }

    const isValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isValid) {
      throw new Error("INVALID_CREDENTIALS");
    }

    return this.generateTokens({ userId: user.id, email: user.email });
  }

  refreshAccessToken(refreshToken: string): AuthTokens {
    let payload: JwtPayload;
    try {
      payload = jwt.verify(refreshToken, env.jwtRefreshSecret) as JwtPayload;
    } catch {
      throw new Error("INVALID_REFRESH_TOKEN");
    }

    return this.generateTokens({
      userId: payload.userId,
      email: payload.email,
    });
  }

  private generateTokens(payload: JwtPayload): AuthTokens {
    const accessToken = jwt.sign(payload, env.jwtAccessSecret, {
      expiresIn: env.accessTokenExpiry,
    } as jwt.SignOptions);
    const refreshToken = jwt.sign(payload, env.jwtRefreshSecret, {
      expiresIn: env.refreshTokenExpiry,
    } as jwt.SignOptions);

    return { accessToken, refreshToken };
  }
}
