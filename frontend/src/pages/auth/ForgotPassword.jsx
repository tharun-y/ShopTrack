import { useState } from 'react';
import { Link } from 'react-router-dom';
import authService from '../../services/authService';
import { Mail, ArrowLeft } from 'lucide-react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await authService.forgotPassword(email);
      if (response.success) {
        setSuccess(true);
        setMessage(response.message);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary mb-2">ShopTrack</h1>
          <p className="text-text-secondary">Shop Finance Management</p>
        </div>

        <div className="bg-card rounded-lg border border-border p-8 shadow-sm">
          <Link to="/login" className="inline-flex items-center text-primary text-sm mb-6 hover:underline">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Login
          </Link>

          <h2 className="text-2xl font-semibold text-text-primary mb-2">Forgot Password?</h2>
          <p className="text-text-secondary mb-6">
            Enter your email address and we'll send you a 6-digit OTP to reset your password.
          </p>

          {message && (
            <div className={`${success ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'} border px-4 py-3 rounded mb-4`}>
              {message}
            </div>
          )}

          {!success ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-secondary w-5 h-5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="input-field pl-10"
                    placeholder="Enter your email"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Sending...' : 'Send Reset OTP'}
              </button>
            </form>
          ) : (
            <div className="text-center">
              <p className="text-text-secondary mb-4">
                Check your email for the 6-digit OTP to reset your password.
              </p>
              <Link to="/reset-password" state={{ email }} className="btn-primary inline-block">
                Go to Reset Password
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
