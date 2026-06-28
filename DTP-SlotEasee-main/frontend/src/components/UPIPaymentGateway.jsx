import { useState, useEffect } from 'react';

/*
 * UPI Payment Gateway — Simulates a realistic UPI payment flow:
 * 1. Choose payment method (QR / UPI ID / UPI Apps)
 * 2. Enter UPI ID + verify
 * 3. Enter UPI PIN (simulated OTP)
 * 4. Processing + Success
 */
export default function UPIPaymentGateway({ amount, bookingDetails, onSuccess, onCancel }) {
  const [payStep, setPayStep] = useState('method'); // method, upi-id, pin, processing, success
  const [upiId, setUpiId] = useState('');
  const [upiPin, setUpiPin] = useState('');
  const [selectedMethod, setSelectedMethod] = useState('');
  const [error, setError] = useState('');
  const [timer, setTimer] = useState(300); // 5 min timer
  const [processing, setProcessing] = useState(false);

  // Countdown timer
  useEffect(() => {
    if (timer <= 0 || payStep === 'success') return;
    const interval = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer, payStep]);

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const validateUpiId = (id) => /^[a-zA-Z0-9._-]+@[a-zA-Z]{2,}$/.test(id);

  const handleUpiSubmit = () => {
    if (!upiId) {
      setError('Please enter your UPI ID');
      return;
    }
    if (!validateUpiId(upiId)) {
      setError('Invalid UPI ID format. Example: name@upi or name@paytm');
      return;
    }
    setError('');
    setPayStep('pin');
  };

  const handlePinSubmit = async () => {
    if (upiPin.length < 4) {
      setError('Please enter a valid 4-6 digit UPI PIN');
      return;
    }
    setError('');
    setProcessing(true);
    setPayStep('processing');

    // Simulate UPI processing delay
    await new Promise(r => setTimeout(r, 2500));
    setPayStep('success');
    
    // Notify parent after brief delay for success animation
    setTimeout(() => {
      onSuccess();
    }, 1500);
  };

  const upiApps = [
    { name: 'Google Pay', icon: '🔵', color: '#4285F4' },
    { name: 'PhonePe', icon: '🟣', color: '#5F259F' },
    { name: 'Paytm', icon: '🔷', color: '#00BAF2' },
    { name: 'BHIM', icon: '🟠', color: '#E8581C' },
  ];

  return (
    <div className="upi-gateway">
      {/* Gateway Header */}
      <div className="upi-gateway-header">
        <div className="upi-gateway-brand">
          <span className="upi-logo">UPI</span>
          <span className="upi-secure">🔒 Secure Payment</span>
        </div>
        <div className="upi-timer">
          ⏰ {formatTimer(timer)}
        </div>
      </div>

      {/* Amount Banner */}
      <div className="upi-amount-banner">
        <div className="upi-merchant">DTP SlotEase — University Services</div>
        <div className="upi-amount-display">₹{amount}.00</div>
        {bookingDetails && (
          <div className="upi-txn-id">
            Txn ID: DTP{Date.now().toString().slice(-8)} | {bookingDetails.section_name}
          </div>
        )}
      </div>

      {/* Step: Choose Method */}
      {payStep === 'method' && (
        <div className="upi-step-content" style={{ animation: 'fadeInUp 0.3s ease' }}>
          <h3 className="upi-step-title">Choose Payment Method</h3>

          <div className="upi-methods">
            <div
              className={`upi-method-card ${selectedMethod === 'upi-id' ? 'selected' : ''}`}
              onClick={() => setSelectedMethod('upi-id')}
            >
              <span className="upi-method-icon">📱</span>
              <div>
                <strong>UPI ID / VPA</strong>
                <div className="upi-method-desc">Pay using your UPI ID</div>
              </div>
            </div>

            <div
              className={`upi-method-card ${selectedMethod === 'qr' ? 'selected' : ''}`}
              onClick={() => setSelectedMethod('qr')}
            >
              <span className="upi-method-icon">📷</span>
              <div>
                <strong>Scan QR Code</strong>
                <div className="upi-method-desc">Scan with any UPI app</div>
              </div>
            </div>

            {upiApps.map(app => (
              <div
                key={app.name}
                className={`upi-method-card ${selectedMethod === app.name ? 'selected' : ''}`}
                onClick={() => setSelectedMethod(app.name)}
              >
                <span className="upi-method-icon" style={{ fontSize: '1.5rem' }}>{app.icon}</span>
                <div>
                  <strong>{app.name}</strong>
                  <div className="upi-method-desc">Pay via {app.name}</div>
                </div>
              </div>
            ))}
          </div>

          {selectedMethod && (
            <button
              className="btn btn-success btn-lg btn-block"
              onClick={() => {
                if (selectedMethod === 'qr') {
                  setPayStep('qr');
                } else {
                  setPayStep('upi-id');
                }
              }}
              style={{ marginTop: '1rem' }}
            >
              Continue with {selectedMethod === 'upi-id' ? 'UPI ID' : selectedMethod === 'qr' ? 'QR Code' : selectedMethod} →
            </button>
          )}

          <button
            className="btn btn-secondary btn-block"
            onClick={onCancel}
            style={{ marginTop: '0.5rem' }}
          >
            Cancel Payment
          </button>
        </div>
      )}

      {/* Step: QR Code */}
      {payStep === 'qr' && (
        <div className="upi-step-content" style={{ animation: 'fadeInUp 0.3s ease', textAlign: 'center' }}>
          <h3 className="upi-step-title">Scan QR Code</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Open any UPI app and scan this QR code
          </p>
          
          {/* Simulated QR Code */}
          <div className="upi-qr-container">
            <div className="upi-qr-code">
              <svg viewBox="0 0 200 200" width="180" height="180">
                {/* Generate a fake but realistic QR pattern */}
                {Array.from({ length: 20 }, (_, row) =>
                  Array.from({ length: 20 }, (_, col) => {
                    const isCorner = (row < 7 && col < 7) || (row < 7 && col > 12) || (row > 12 && col < 7);
                    const isBorder = isCorner && (row === 0 || row === 6 || col === 0 || col === 6 ||
                      (row >= 0 && row <= 6 && (col === 0 || col === 6)) ||
                      (col >= 0 && col <= 6 && (row === 0 || row === 6)));
                    const isInner = isCorner && row >= 2 && row <= 4 && col >= 2 && col <= 4;
                    const shouldFill = isCorner ? (isBorder || isInner || Math.random() < 0.3) : Math.random() < 0.45;
                    return shouldFill ? (
                      <rect key={`${row}-${col}`} x={col * 10} y={row * 10} width="10" height="10" fill="var(--text-primary)" rx="1" />
                    ) : null;
                  })
                )}
              </svg>
              <div className="upi-qr-logo">UPI</div>
            </div>
          </div>

          <div style={{ margin: '1rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Or enter UPI ID manually
          </div>

          <button className="btn btn-primary" onClick={() => setPayStep('upi-id')}>
            Enter UPI ID Instead
          </button>
          <button className="btn btn-secondary" onClick={() => setPayStep('method')} style={{ marginLeft: '0.5rem' }}>
            ← Back
          </button>
        </div>
      )}

      {/* Step: Enter UPI ID */}
      {payStep === 'upi-id' && (
        <div className="upi-step-content" style={{ animation: 'fadeInUp 0.3s ease' }}>
          <h3 className="upi-step-title">Enter UPI ID</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Enter your UPI ID linked to your bank account
          </p>

          {error && <div className="alert alert-error" style={{ fontSize: '0.85rem' }}>⚠️ {error}</div>}

          <div className="form-group">
            <label className="form-label">UPI ID / Virtual Payment Address</label>
            <input
              type="text"
              className="form-input"
              placeholder="yourname@upi"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              style={{ fontSize: '1.1rem', letterSpacing: '0.02em' }}
            />
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
              Examples: name@ybl, name@paytm, name@oksbi, 9876543210@upi
            </div>
          </div>

          <div className="upi-supported-apps">
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginRight: '0.5rem' }}>Supported:</span>
            {upiApps.map(app => (
              <span key={app.name} className="upi-app-badge" title={app.name}>{app.icon}</span>
            ))}
          </div>

          <button
            className="btn btn-success btn-lg btn-block"
            onClick={handleUpiSubmit}
            style={{ marginTop: '1rem' }}
          >
            Verify & Pay ₹{amount} →
          </button>
          <button
            className="btn btn-secondary btn-block"
            onClick={() => { setPayStep('method'); setError(''); }}
            style={{ marginTop: '0.5rem' }}
          >
            ← Back
          </button>
        </div>
      )}

      {/* Step: Enter UPI PIN */}
      {payStep === 'pin' && (
        <div className="upi-step-content" style={{ animation: 'fadeInUp 0.3s ease', textAlign: 'center' }}>
          <h3 className="upi-step-title">Enter UPI PIN</h3>
          
          <div className="upi-pin-info">
            <div style={{ marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Paying from: </span>
              <strong style={{ color: 'var(--accent-emerald)' }}>{upiId}</strong>
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              💰 Amount: <strong style={{ color: 'var(--text-primary)' }}>₹{amount}.00</strong>
            </div>
          </div>

          {error && <div className="alert alert-error" style={{ fontSize: '0.85rem' }}>⚠️ {error}</div>}

          <div className="upi-pin-container">
            <label className="form-label" style={{ textAlign: 'center' }}>UPI PIN</label>
            <input
              type="password"
              className="form-input upi-pin-input"
              placeholder="● ● ● ●"
              maxLength={6}
              value={upiPin}
              onChange={(e) => setUpiPin(e.target.value.replace(/\D/g, ''))}
            />
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
              Enter your 4-6 digit UPI PIN to authorize this payment
            </div>
          </div>

          <button
            className="btn btn-success btn-lg btn-block"
            onClick={handlePinSubmit}
            disabled={processing}
            style={{ marginTop: '1.5rem' }}
          >
            {processing ? '⏳ Authorizing...' : '🔐 Authorize Payment'}
          </button>
          <button
            className="btn btn-secondary btn-block"
            onClick={() => { setPayStep('upi-id'); setError(''); setUpiPin(''); }}
            style={{ marginTop: '0.5rem' }}
            disabled={processing}
          >
            ← Back
          </button>
        </div>
      )}

      {/* Step: Processing */}
      {payStep === 'processing' && (
        <div className="upi-step-content" style={{ animation: 'fadeInUp 0.3s ease', textAlign: 'center', padding: '3rem 1rem' }}>
          <div className="upi-processing-spinner"></div>
          <h3 style={{ marginTop: '1.5rem', marginBottom: '0.5rem' }}>Processing Payment</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Communicating with your bank...<br />
            Please do not close this window
          </p>
          <div style={{ marginTop: '1.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            UPI ID: {upiId} | Amount: ₹{amount}.00
          </div>
        </div>
      )}

      {/* Step: Success */}
      {payStep === 'success' && (
        <div className="upi-step-content" style={{ animation: 'fadeInUp 0.3s ease', textAlign: 'center', padding: '2.5rem 1rem' }}>
          <div className="upi-success-check">✓</div>
          <h3 style={{ color: 'var(--accent-emerald)', marginBottom: '0.5rem' }}>Payment Successful!</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            ₹{amount}.00 paid via UPI
          </p>
          <div className="payment-details" style={{ textAlign: 'left', maxWidth: 320, margin: '0 auto' }}>
            <div className="payment-detail-row">
              <span className="label">UPI ID</span>
              <span>{upiId}</span>
            </div>
            <div className="payment-detail-row">
              <span className="label">UTR No.</span>
              <span>{Math.floor(Math.random() * 900000000000) + 100000000000}</span>
            </div>
            <div className="payment-detail-row">
              <span className="label">Status</span>
              <span className="badge badge-paid"><span className="badge-dot"></span>Success</span>
            </div>
          </div>
          <div style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Redirecting to confirmation...
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="upi-gateway-footer">
        <div className="upi-footer-logos">
          <span>🏦 RBI Regulated</span>
          <span>🔐 256-bit SSL</span>
          <span>🛡️ NPCI Certified</span>
        </div>
      </div>
    </div>
  );
}
