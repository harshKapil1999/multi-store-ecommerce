'use server';

import { revalidatePath } from 'next/cache';
import axios from 'axios';
import { createSession, deleteSession } from '@/lib/session';

const API_BASE_URL = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:4000/api/v1'
).replace(/\/$/, '');

export interface LoginResult {
  success: boolean;
  user?: {
    id: string;
    email: string;
    role: string;
    name?: string;
  };
  error?: string;
}

export async function loginAction(email: string, password: string): Promise<LoginResult> {
  try {
    const response = await axios.post(`${API_BASE_URL}/users/login`, {
      email,
      password,
    });

    const { token, user } = response.data.data;

    if (!['admin', 'store_owner'].includes(user.role))
      return { success: false, error: 'Create a merchant account to manage a store.' };

    // Create session with httpOnly cookie
    await createSession(user._id || user.id, user.email, user.role);

    // Revalidate the dashboard layout to pick up new session
    revalidatePath('/dashboard', 'layout');

    return {
      success: true,
      user: {
        id: user._id || user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
    };
  } catch (error: any) {
    console.error('Login error:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data?.message || 'Login failed',
    };
  }
}

export async function logoutAction() {
  await deleteSession();
  revalidatePath('/dashboard', 'layout');
}

export async function sendMerchantCode(email: string): Promise<{ error?: string }> {
  try {
    await axios.post(`${API_BASE_URL}/users/send-otp`, { email });
    return {};
  } catch (error: any) {
    return { error: error.response?.data?.message || 'Unable to send a verification code.' };
  }
}
export async function registerMerchant(input: {
  name: string;
  email: string;
  password: string;
  otp: string;
}): Promise<LoginResult> {
  try {
    const { data } = await axios.post(`${API_BASE_URL}/users/merchant/register`, input);
    const user = data.data.user;
    await createSession(user._id, user.email, user.role);
    revalidatePath('/dashboard', 'layout');
    return {
      success: true,
      user: { id: user._id, email: user.email, role: user.role, name: user.name },
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.response?.data?.message || 'Unable to create your account.',
    };
  }
}
