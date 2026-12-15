import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import AuthFormContent from './AuthFormContent';
import { getPostAuthRedirect } from '../utils/authRedirect';

function AuthModal({ onClose }) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      navigate('/');
    }
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const handleSuccess = () => {
    const redirect = getPostAuthRedirect(location);
    navigate(redirect, { replace: true });
  };

  return (
    <div className="auth-modal-backdrop" onClick={handleBackdropClick} data-testid="auth-modal-backdrop">
      <div className="auth-modal" data-testid="auth-modal">
        <button
          className="auth-modal-close"
          onClick={handleClose}
          data-testid="auth-close-button"
          aria-label="Close"
        >
          <X size={18} />
        </button>
        <AuthFormContent onSuccess={handleSuccess} />
      </div>
    </div>
  );
}

export default AuthModal;
