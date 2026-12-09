import apiClient from './client';

// Matches Aarambh-Backend src/validations/auth.validation.js field names exactly.
// Signup is three steps: (1) send an email OTP for the name/phone/email, (2)
// verify that OTP (no account yet), then (3) submit the password to create the
// account and get session tokens.
export const signupRequestOtp = (payload) =>
  apiClient.post('/auth/signup', payload).then((res) => res.data.data);

export const signupVerifyOtp = ({ email, otpCode }) =>
  apiClient.post('/auth/signup/verify-otp', { email, otpCode }).then((res) => res.data.data);

export const signupVerify = (payload) =>
  apiClient.post('/auth/signup/verify', payload).then((res) => res.data.data);

export const login = (payload) =>
  apiClient.post('/auth/login', payload).then((res) => res.data.data);

export const sendOtp = ({ target, purpose = 'login' }) =>
  apiClient.post('/auth/send-otp', { target, purpose }).then((res) => res.data.data);

export const verifyOtp = ({ target, otpCode, purpose = 'login', name, phone }) =>
  apiClient.post('/auth/verify-otp', { target, otpCode, purpose, name, phone }).then((res) => res.data.data);

export const resetPassword = ({ target, otpCode, newPassword }) =>
  apiClient
    .post('/auth/reset-password', { target, otpCode, newPassword })
    .then((res) => res.data.data);

export const changePassword = ({ oldPassword, newPassword }) =>
  apiClient
    .post('/auth/change-password', { oldPassword, newPassword })
    .then((res) => res.data.data);

export const googleAuth = (idToken) =>
  apiClient.post('/auth/google', { idToken }).then((res) => res.data.data);

export const getMe = () => apiClient.get('/auth/me').then((res) => res.data.data.user);

// Partial profile update — send only the changed fields.
export const updateProfile = (payload) =>
  apiClient.patch('/auth/me', payload).then((res) => res.data.data.user);
