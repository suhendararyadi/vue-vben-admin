import type { JWTUserData } from '~/utils/jwt-utils';

import bcrypt from 'bcryptjs';
import { defineEventHandler, readBody, setResponseStatus } from 'h3';
import {
  clearRefreshTokenCookie,
  setRefreshTokenCookie,
} from '~/utils/cookie-utils';
import { prisma } from '~/utils/database';
import { generateAccessToken, generateRefreshToken } from '~/utils/jwt-utils';
import {
  forbiddenResponse,
  useResponseError,
  useResponseSuccess,
} from '~/utils/response';

export default defineEventHandler(async (event) => {
  const { password, username } = await readBody(event);
  if (!password || !username) {
    setResponseStatus(event, 400);
    return useResponseError(
      'BadRequestException',
      'Username and password are required',
    );
  }

  try {
    // Find user in database
    const findUser = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        password: true,
        realName: true,
        roles: true,
        homePath: true,
        avatar: true,
        email: true,
        status: true,
      },
    });

    if (!findUser || findUser.status !== 1) {
      clearRefreshTokenCookie(event);
      return forbiddenResponse(event, 'Username or password is incorrect.');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, findUser.password);
    if (!isPasswordValid) {
      clearRefreshTokenCookie(event);
      return forbiddenResponse(event, 'Username or password is incorrect.');
    }

    // Prepare user data (exclude password)
    const userData: JWTUserData = {
      id: findUser.id,
      username: findUser.username,
      realName: findUser.realName,
      roles: JSON.parse(findUser.roles as string),
      homePath: findUser.homePath,
      avatar: findUser.avatar,
      email: findUser.email,
    };

    const accessToken = generateAccessToken(userData);
    const refreshToken = generateRefreshToken(userData);

    // Store refresh token in database
    await prisma.refreshToken.create({
      data: {
        userId: findUser.id,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
    });

    setRefreshTokenCookie(event, refreshToken);

    return useResponseSuccess({
      ...userData,
      accessToken,
    });
  } catch (error) {
    console.error('Login error:', error);
    setResponseStatus(event, 500);
    return useResponseError(
      'InternalServerError',
      'An error occurred during login',
    );
  }
});
