'use client';
import { useState } from 'react';
import { User, LockKeyhole } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api-client';
import { sendAdminPasswordReset } from '@/lib/firebase/client';
export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || ''),
    [currentPassword, setCurrentPassword] = useState(''),
    [newPassword, setNewPassword] = useState(''),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [error, setError] = useState('');
  return (
    <div className="max-w-3xl">
      <div className="merchant-page-heading">
        <div>
          <span className="merchant-eyebrow">YOUR ACCOUNT</span>
          <h1>Make yourself at home.</h1>
          <p>Your personal details and sign in security.</p>
        </div>
      </div>
      {message && (
        <p role="status" className="merchant-notice">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="merchant-error">
          {error}
        </p>
      )}
      <form
        className="merchant-panel merchant-form mb-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage('');
          setError('');
          try {
            const response = await apiClient.put('/users/profile', { name });
            setUser({ ...user!, name: response.data.data.name });
            setMessage('Your profile has been updated.');
          } catch (err: any) {
            setError(err.response?.data?.message || 'Unable to save your profile');
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2 className="flex gap-2">
          <User size={21} />
          Personal details
        </h2>
        <label>
          Your name
          <input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Email address
          <input disabled value={user?.email || ''} />
          <small>Your verified email connects your account to your store.</small>
        </label>
        <button className="merchant-primary self-start" disabled={busy}>
          Save profile
        </button>
      </form>
      <form
        className="merchant-panel merchant-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage('');
          setError('');
          try {
            await apiClient.put('/users/password', { currentPassword, newPassword });
            setCurrentPassword('');
            setNewPassword('');
            setMessage('Your password has been updated.');
          } catch (err: any) {
            setError(err.response?.data?.message || 'Unable to update your password');
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2 className="flex gap-2">
          <LockKeyhole size={21} />
          Password & security
        </h2>
        <p>
          If you signed up with email and a verification code, change your password here. For Google
          sign in, continue using your Google account.
        </p>
        <label>
          Current password
          <input
            required
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </label>
        <label>
          New password
          <input
            required
            minLength={12}
            maxLength={128}
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <small>Use at least 12 characters.</small>
        </label>
        <button className="merchant-primary self-start" disabled={busy}>
          Update password
        </button>
        <button
          className="merchant-secondary self-start"
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMessage('');
            setError('');
            try {
              await sendAdminPasswordReset(user!.email);
              setMessage(
                'If this email is registered with legacy sign-in, a password reset link has been sent.'
              );
            } catch {
              setError('Unable to send a reset link.');
            } finally {
              setBusy(false);
            }
          }}
        >
          Send password reset email
        </button>
      </form>
    </div>
  );
}
