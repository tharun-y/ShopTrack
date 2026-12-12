import { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import authService from '../../services/authService';
import { Mail, CheckCircle } from 'lucide-react';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const initialEmail = location.state?.email || searchParams.get('email') || '';

  const [formData, setFormData] = useState({
    email: initialEmail,
    otp: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  useEffect(() => {
    const stateEmail = location.state?.email || searchParams.get('email');
    if (stateEmail) {
      setFormData((prev) => ({ ...prev, email: stateEmail }));
    }
  }, [location.state, searchParams]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
    setInfoMessage('');
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfoMessage('');

    try {
      const response = await authService.verifyEmail(formData.email, formData.otp);
      if (response.success) {
        setSuccess(true);
        setInfoMessage(response.message);
        setTimeout(() => navigate('/login', { state: { email: formData.email } }), 2500);
      } else {
        setError(response.message || 'Email verification failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Email verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!formData.email) {
      setError('Please enter your email address');
      return;
    }

    setResendLoading(true);
    setError('');
    setInfoMessage('');

    try {
      const response = await authService.resendVerification(formData.email);
      if (response.success) {
        setInfoMessage(response.message || 'New OTP sent successfully! Please check your inbox.');
      } else {
        setError(response.message || 'Failed to resend OTP');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setResendLoading(false);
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
          {success ? (
            <div className="text-center">
              <CheckCircle className="w-16 h-16 text-success mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-text-primary mb-2">Email Verified!</h2>
              <p className="text-text-secondary mb-4">{infoMessage}</p>
              <p className="text-sm text-text-secondary">Redirecting to login...</p>
            </div>
          ) : (
            <div>
              <div className="text-center mb-6">
                <Mail className="w-16 h-16 text-primary mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-text-primary mb-2">Verify Your Email</h2>
                <p className="text-text-secondary">
                  Enter the 6-digit OTP sent to your email address.
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
                  {error}
                </div>
              )}

              {infoMessage && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
                  {infoMessage}
                </div>
              )}

              <form onSubmit={handleVerify} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="input-field"
                    placeholder="Enter your email"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">
                    Verification OTP
                  </label>
                  <input
                    type="text"
                    name="otp"
                    value={formData.otp}
                    onChange={handleChange}
                    required
                    maxLength="6"
                    className="input-field text-center text-2xl tracking-widest"
                    placeholder="000000"
                  />
                  <p className="text-xs text-text-secondary mt-1">OTP expires in 10 minutes</p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Verifying...' : 'Verify Email'}
                </button>
              </form>

              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendLoading}
                  className="text-sm text-primary hover:underline disabled:opacity-50"
                >
                  {resendLoading ? 'Sending...' : "Didn't receive OTP? Resend"}
                </button>
              </div>

              <div className="mt-6 text-center text-sm text-text-secondary">
                <Link to="/login" className="text-primary font-medium hover:underline">
                  Back to Login
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
