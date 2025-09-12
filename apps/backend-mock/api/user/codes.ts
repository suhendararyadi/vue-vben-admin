import { eventHandler } from 'h3';
import { prisma } from '~/utils/database';
import { verifyAccessToken } from '~/utils/jwt-utils';
import {
  unAuthorizedResponse,
  useResponseError,
  useResponseSuccess,
} from '~/utils/response';

export default eventHandler(async (event) => {
  const userinfo = verifyAccessToken(event);
  if (!userinfo) {
    return unAuthorizedResponse(event);
  }

  try {
    // Get user codes from database
    const userCodes = await prisma.userCode.findMany({
      where: {
        userId: userinfo.id,
      },
      select: {
        code: true,
      },
    });

    // Extract codes array
    const codes = userCodes.map((item) => item.code);

    return useResponseSuccess(codes);
  } catch (error) {
    console.error('User codes fetch error:', error);
    return useResponseError(
      'InternalServerError',
      'Failed to fetch user codes',
    );
  }
});
