import { Router } from 'express';
import {
  overview,
  users,
  payments,
  userDetail,
  visitors,
  models,
} from '../../controllers/adminDashboard.controller.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Admin Dashboard
 *   description: Super-admin read-only dashboard (user activity, payments, stats)
 */

// GET /api/v1/admin/dashboard/overview  — summary counts & revenue
router.get('/overview', overview);

// GET /api/v1/admin/dashboard/users     — filterable, paginated user list
//   ?search=&role=&plan=&authProvider=&verified=&from=&to=&page=&limit=
router.get('/users', users);

// GET /api/v1/admin/dashboard/payments  — filterable, paginated payment list
//   ?search=&status=&type=&method=&from=&to=&page=&limit=
router.get('/payments', payments);

// GET /api/v1/admin/dashboard/users/:id  — full activity profile for one user
router.get('/users/:id', userDetail);

// GET /api/v1/admin/dashboard/visitors   — anonymous/converted visitor list
//   ?search=&converted=true|false&from=&to=&page=&limit=
router.get('/visitors', visitors);

// GET /api/v1/admin/dashboard/models?period=today|7d|30d|all  — most-used models
router.get('/models', models);

export default router;
