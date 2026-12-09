import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/responseMapper.js';
import { HTTP_STATUS } from '../constants/app.constants.js';
import { verifyAccessToken } from '../services/jwt.service.js';
import { trackVisit } from '../services/visit.service.js';

/**
 * Public, fire-and-forget visit ping from the web/app client. Auth is optional:
 * if a valid Bearer token is present we mark the visitor converted, otherwise
 * it's recorded as an anonymous visit. Never throws on a bad token.
 */
export const recordVisit = asyncHandler(async (req, res) => {
  let userId = null;
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try {
      userId = verifyAccessToken(header.split(' ')[1]).id;
    } catch (e) {
      userId = null; // anonymous / expired token — still a valid visit
    }
  }

  await trackVisit({
    visitorId: req.body.visitorId,
    path: req.body.path,
    referrer: req.body.referrer || req.headers.referer || '',
    userAgent: req.headers['user-agent'] || '',
    userId,
  });

  sendSuccess(res, HTTP_STATUS.OK, { ok: true }, 'Visit recorded');
});
