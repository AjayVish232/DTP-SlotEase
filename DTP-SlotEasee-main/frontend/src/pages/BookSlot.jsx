import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import UPIPaymentGateway from '../components/UPIPaymentGateway';

export default function BookSlot() {
  const { sectionId } = useParams();
  const navigate = useNavigate();
  const [section, setSection] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [step, setStep] = useState(1); // 1: Select, 2: Pay, 3: Confirm
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Get today's date in YYYY-MM-DD format
  const today = new Date().toISOString().split('T')[0];
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 7);
  const maxDateStr = maxDate.toISOString().split('T')[0];

  useEffect(() => {
    const fetchSection = async () => {
      try {
        const res = await api.get(`/sections/${sectionId}`);
        setSection(res.data);
        setSelectedDate(today);
      } catch (err) {
        setError('Failed to load section details.');
      } finally {
        setLoading(false);
      }
    };
    fetchSection();
  }, [sectionId]);

  useEffect(() => {
    if (selectedDate) {
      api.get(`/sections/${sectionId}/slots?date=${selectedDate}`)
        .then(res => setSlots(res.data))
        .catch(() => setError('Failed to load slots.'));
    }
  }, [selectedDate, sectionId]);

  const handleBookSlot = async () => {
    if (!selectedSlot) return;
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/bookings', { slot_id: selectedSlot.id });
      setBooking(res.data.booking);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to book slot.');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!booking) return;
    setPaying(true);
    setError('');

    try {
      // Create payment order
      const orderRes = await api.post('/payments/create-order', {
        booking_id: booking.id,
        amount: 50,
      });

      const orderData = orderRes.data;

      if (orderData.mock) {
        // Mock payment — simulate success after delay
        await new Promise(r => setTimeout(r, 1500));
        const verifyRes = await api.post('/payments/verify', {
          order_id: orderData.order_id,
          payment_id: `mock_pay_${Date.now()}`,
          mock: true,
        });
        if (verifyRes.data.verified) {
          setSuccess('Payment successful!');
          setStep(3);
        }
      } else {
        // Real Razorpay checkout
        const options = {
          key: orderData.key_id,
          amount: orderData.amount,
          currency: orderData.currency,
          name: 'DTP SlotEase',
          description: `Slot Booking - ${section?.name}`,
          order_id: orderData.order_id,
          handler: async function (response) {
            try {
              const verifyRes = await api.post('/payments/verify', {
                order_id: response.razorpay_order_id,
                payment_id: response.razorpay_payment_id,
                signature: response.razorpay_signature,
              });
              if (verifyRes.data.verified) {
                setSuccess('Payment verified!');
                setStep(3);
              }
            } catch (e) {
              setError('Payment verification failed.');
            }
          },
          prefill: { email: booking.student_email },
          theme: { color: '#4F46E5' },
        };

        if (window.Razorpay) {
          const rzp = new window.Razorpay(options);
          rzp.open();
        } else {
          setError('Razorpay SDK not loaded. Falling back to mock payment.');
          // Fallback to mock
          await new Promise(r => setTimeout(r, 1500));
          await api.post('/payments/verify', {
            order_id: orderData.order_id,
            payment_id: `fallback_pay_${Date.now()}`,
            mock: true,
          });
          setSuccess('Payment successful (mock)!');
          setStep(3);
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Payment failed.');
    } finally {
      setPaying(false);
    }
  };

  const formatTime = (t) => {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hr = parseInt(h);
    const ampm = hr >= 12 ? 'PM' : 'AM';
    const hr12 = hr % 12 || 12;
    return `${hr12}:${m} ${ampm}`;
  };

  if (loading && !section) {
    return (
      <div className="page container">
        <div className="skeleton skeleton-card" style={{ maxWidth: 600, margin: '0 auto' }}></div>
      </div>
    );
  }

  return (
    <div className="page container">
      <div style={{ maxWidth: 700, margin: '0 auto' }}>
        {/* Steps indicator */}
        <div className="steps-container">
          {[
            { num: 1, label: 'Select Slot' },
            { num: 2, label: 'Payment' },
            { num: 3, label: 'Confirmed' },
          ].map((s, i) => (
            <div key={s.num} style={{ display: 'flex', alignItems: 'center' }}>
              <div className={`step ${step === s.num ? 'active' : step > s.num ? 'completed' : ''}`}>
                <div className="step-number">
                  {step > s.num ? '✓' : s.num}
                </div>
                <span className="step-label">{s.label}</span>
              </div>
              {i < 2 && (
                <div className={`step-connector ${step > s.num ? 'completed' : step === s.num + 1 ? 'active' : ''}`}></div>
              )}
            </div>
          ))}
        </div>

        {error && <div className="alert alert-error">⚠️ {error}</div>}
        {success && <div className="alert alert-success">✅ {success}</div>}

        {/* Step 1: Select Slot */}
        {step === 1 && (
          <div>
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ marginBottom: '0.5rem' }}>{section?.name}</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                📍 {section?.location}
              </p>

              <div className="form-group">
                <label className="form-label">Select Date</label>
                <input
                  id="booking-date"
                  type="date"
                  className="form-input"
                  value={selectedDate}
                  min={today}
                  max={maxDateStr}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setSelectedSlot(null);
                  }}
                />
              </div>
            </div>

            {slots.length > 0 ? (
              <div>
                <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>
                  Available Slots — {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </h3>
                <div className="slots-grid">
                  {slots.map(slot => (
                    <div
                      key={slot.id}
                      className={`card slot-card ${slot.status} ${selectedSlot?.id === slot.id ? 'selected' : ''}`}
                      onClick={() => slot.status === 'available' && setSelectedSlot(slot)}
                    >
                      <div className="slot-time">
                        {formatTime(slot.start_time)}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                        to {formatTime(slot.end_time)}
                      </div>
                      <span className={`badge badge-${slot.status}`}>
                        <span className="badge-dot"></span>
                        {slot.status}
                      </span>
                    </div>
                  ))}
                </div>

                {selectedSlot && (
                  <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                    <button
                      id="proceed-to-payment"
                      className="btn btn-primary btn-lg"
                      onClick={handleBookSlot}
                      disabled={loading}
                    >
                      {loading ? 'Booking...' : `Book ${formatTime(selectedSlot.start_time)} - ${formatTime(selectedSlot.end_time)} →`}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📅</div>
                <h3>No Slots Available</h3>
                <p>Try selecting a different date.</p>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Payment via UPI Gateway */}
        {step === 2 && booking && (
          <UPIPaymentGateway
            amount={50}
            bookingDetails={booking}
            onSuccess={async () => {
              try {
                const orderRes = await api.post('/payments/create-order', {
                  booking_id: booking.id,
                  amount: 50,
                });
                const orderData = orderRes.data;
                await api.post('/payments/verify', {
                  order_id: orderData.order_id,
                  payment_id: `upi_pay_${Date.now()}`,
                  mock: true,
                });
                setSuccess('Payment successful!');
                setStep(3);
              } catch (err) {
                setError(err.response?.data?.error || 'Payment verification failed.');
              }
            }}
            onCancel={() => { setStep(1); setBooking(null); setSelectedSlot(null); }}
          />
        )}

        {/* Step 3: Confirmation */}
        {step === 3 && (
          <div className="card" style={{ textAlign: 'center' }}>
            <div className="payment-success">
              <div className="checkmark">✅</div>
              <h2 style={{ marginBottom: '0.5rem' }}>Booking Confirmed!</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                Your slot has been booked and payment is complete.
              </p>

              {booking && (
                <div className="payment-details" style={{ textAlign: 'left', maxWidth: 350, margin: '0 auto 2rem' }}>
                  <div className="payment-detail-row">
                    <span className="label">Section</span>
                    <span>{booking.section_name}</span>
                  </div>
                  <div className="payment-detail-row">
                    <span className="label">Date</span>
                    <span>{new Date(booking.date).toLocaleDateString('en-IN')}</span>
                  </div>
                  <div className="payment-detail-row">
                    <span className="label">Time</span>
                    <span>{formatTime(booking.start_time)} - {formatTime(booking.end_time)}</span>
                  </div>
                  <div className="payment-detail-row">
                    <span className="label">Status</span>
                    <span className="badge badge-paid"><span className="badge-dot"></span>Paid</span>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
                  View My Bookings
                </button>
                <button className="btn btn-secondary" onClick={() => navigate('/')}>
                  Book Another Slot
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
