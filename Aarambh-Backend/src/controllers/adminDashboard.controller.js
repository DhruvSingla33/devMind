import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/responseMapper.js';
import { HTTP_STATUS } from '../constants/app.constants.js';
import {
  getOverview,
  listUsers,
  listPayments,
  getUserDetail,
  getTopModels,
} from '../services/adminDashboard.service.js';
import { listVisitors } from '../services/visit.service.js';

export const overview = asyncHandler(async (req, res) => {
  const data = await getOverview();
  sendSuccess(res, HTTP_STATUS.OK, data, 'Dashboard overview fetched successfully');
});

export const users = asyncHandler(async (req, res) => {
  const data = await listUsers(req.query);
  sendSuccess(res, HTTP_STATUS.OK, data, 'Users fetched successfully');
});

export const payments = asyncHandler(async (req, res) => {
  const data = await listPayments(req.query);
  sendSuccess(res, HTTP_STATUS.OK, data, 'Payments fetched successfully');
});

export const userDetail = asyncHandler(async (req, res) => {
  const data = await getUserDetail(req.params.id);
  sendSuccess(res, HTTP_STATUS.OK, data, 'User detail fetched successfully');
});

export const visitors = asyncHandler(async (req, res) => {
  const data = await listVisitors(req.query);
  sendSuccess(res, HTTP_STATUS.OK, data, 'Visitors fetched successfully');
});

export const models = asyncHandler(async (req, res) => {
  const data = await getTopModels({ period: req.query.period });
  sendSuccess(res, HTTP_STATUS.OK, data, 'Top models fetched successfully');
});
