import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../src/models/user.model.js';

dotenv.config();

/**
 * Creates (or promotes) the super-admin account used to sign in to the admin
 * dashboard at GET /admin.
 *
 * Override the defaults with env vars so real credentials never live in git:
 *   SUPER_ADMIN_EMAIL=you@org.com SUPER_ADMIN_PASSWORD='StrongPass!23' \
 *     node scripts/create_super_admin.mjs
 *
 * The role enum is student | admin | mentor, so the super-admin uses role
 * 'admin' (the only role the dashboard authorizes).
 */
const EMAIL = (process.env.SUPER_ADMIN_EMAIL ).toLowerCase();
const PASSWORD = process.env.SUPER_ADMIN_PASSWORD ;
const NAME = process.env.SUPER_ADMIN_NAME || 'Super Admin';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/aarambh_db';
await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

let user = await User.findOne({ email: EMAIL });
if (user) {
  user.role = 'admin';
  user.password = PASSWORD; // re-hashed by the pre-save hook
  user.isEmailVerified = true;
  user.authProvider = 'local';
  await user.save();
  console.log(`♻️  Existing user promoted to super-admin: ${EMAIL}`);
} else {
  user = await User.create({
    name: NAME,
    email: EMAIL,
    password: PASSWORD, // hashed by the pre-save hook
    role: 'admin',
    authProvider: 'local',
    isEmailVerified: true,
  });
  console.log(`✅ Super-admin created: ${EMAIL}`);
}

console.log('────────────────────────────────────────');
console.log('  Dashboard : <your-server-origin>/admin');
console.log(`  Email     : ${EMAIL}`);
console.log(`  Password  : ${PASSWORD}`);
console.log(`  _id       : ${user._id.toString()}`);
console.log(`  role      : ${user.role}`);
console.log('────────────────────────────────────────');
console.log('⚠️  Change this password after first login (Profile → change password).');

await mongoose.disconnect();
