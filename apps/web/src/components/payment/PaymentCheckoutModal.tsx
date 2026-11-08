import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../lib/http';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { FESTIVE_CONFIG } from '../../config/festive';
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  QrCode,
  Smartphone,
  CreditCard,
  Building,
  Sparkles,
  X,
  ArrowRight,
  Receipt,
  FileCheck,
} from 'lucide-react';

interface PaymentCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  planId: 'compatible' | 'max';
  initialBillingCycle?: 'monthly' | 'yearly';
  onSuccess?: (plan: string) => void;
}

export const PaymentCheckoutModal: React.FC<PaymentCheckoutModalProps> = ({
  isOpen,
  onClose,
  planId,
  initialBillingCycle = 'monthly',
  onSuccess,
}) => {
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>(initialBillingCycle);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [selectedUpiApp, setSelectedUpiApp] = useState<'gpay' | 'phonepe' | 'paytm' | 'qr'>('gpay');
  const [upiId, setUpiId] = useState(user?.email ? `${user.email.split('@')[0]}@okaxis` : 'student@okhdfcbank');
  const [promoCode, setPromoCode] = useState(FESTIVE_CONFIG.enabled ? FESTIVE_CONFIG.promoCode : '');
  const [promoApplied, setPromoApplied] = useState(FESTIVE_CONFIG.enabled);

  // Card fields
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8821');
  const [cardExpiry, setCardExpiry] = useState('11/28');
  const [cardCvv, setCardCvv] = useState('•••');
  const [cardName, setCardName] = useState(user?.displayName || 'Self Library Scholar');

  // Checkout states
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState('');
  const [completedInvoice, setCompletedInvoice] = useState<{
    receiptNumber: string;
    orderId: string;
    paymentId: string;
    plan: string;
    amount: number;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCompletedInvoice(null);
      setIsProcessing(false);
      setBillingCycle(initialBillingCycle);
    }
  }, [isOpen, initialBillingCycle]);

  if (!isOpen) return null;

  // Plan Pricing Data
  const isCompatible = planId === 'compatible';
  const isYearly = billingCycle === 'yearly';

  const planName = isCompatible ? 'Compatible Plus (Semester Pass)' : 'Max Scholar (UPSC / GATE Pass)';
  const originalPrice = isCompatible
    ? (isYearly ? 1999 : 299)
    : (isYearly ? 4999 : 699);

  const discountedPrice = isCompatible
    ? (isYearly ? 999 : 149)
    : (isYearly ? 2499 : 349);

  const finalPrice = promoApplied ? discountedPrice : originalPrice;
  const savings = Math.max(0, originalPrice - finalPrice);

  const handleApplyPromo = () => {
    if (promoCode.trim().toUpperCase() === 'DIWALI50' || promoCode.trim().toUpperCase() === 'FESTIVE50') {
      setPromoApplied(true);
      showToast('🪔 Diwali 50% discount applied!', 'success');
    } else {
      showToast('Invalid coupon. Try DIWALI50', 'error');
    }
  };

  const handleProceedPayment = async () => {
    setIsProcessing(true);
    setProcessingStep('1/3: Connecting to Secure Payment Gateway...');

    try {
      // 1. Create order on backend
      const order = await apiFetch<{
        orderId: string;
        amount: number;
        amountInr: number;
        planName: string;
      }>('/v1/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({
          planId,
          billingCycle,
          promoCode: promoApplied ? promoCode : undefined,
        }),
      });

      setProcessingStep('2/3: Authorizing Instant NPCI / Bank Settlement...');
      await new Promise((r) => setTimeout(r, 900));

      setProcessingStep('3/3: Upgrading Storage & AI Reasoning in Database...');

      // 2. Verify payment on backend
      const simPaymentId = `pay_live_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const verify = await apiFetch<{
        ok: boolean;
        plan: string;
        receiptNumber: string;
        message: string;
      }>('/v1/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          orderId: order.orderId,
          paymentId: simPaymentId,
          planId,
          billingCycle,
          paymentMethod,
          promoCode: promoApplied ? promoCode : undefined,
        }),
      });

      if (verify.ok) {
        setCompletedInvoice({
          receiptNumber: verify.receiptNumber,
          orderId: order.orderId,
          paymentId: simPaymentId,
          plan: planName,
          amount: finalPrice,
        });

        await refreshProfile();
        showToast(verify.message || 'Payment successfully processed!', 'success');
        if (onSuccess) {
          onSuccess(planId);
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Payment processing failed. Please try again.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-[var(--surface)] text-[var(--text)] rounded-2xl border border-[var(--border)] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Top Bar */}
        <div className="px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-2)]/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[var(--text)] flex items-center gap-1.5 font-fraunces">
                <span>Self Library Checkout</span>
                <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-500/20 text-emerald-400 font-mono">
                  256-Bit SSL
                </span>
              </div>
              <p className="text-[10px] text-[var(--text-soft)]">Direct Merchant Settlement • Instant Activation</p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isProcessing}
            className="p-1.5 rounded-lg text-[var(--text-soft)] hover:text-[var(--text)] hover:bg-[var(--surface-3)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* SUCCESS SCREEN */}
          {completedInvoice ? (
            <div className="py-6 text-center space-y-4 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 mx-auto flex items-center justify-center shadow-lg">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-1">
                <span className="px-3 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30 font-mono">
                  🪔 Festive Study Pass Active
                </span>
                <h3 className="text-xl font-bold font-fraunces text-[var(--text)]">
                  Payment Verified Successfully!
                </h3>
                <p className="text-xs text-[var(--text-soft)] max-w-sm mx-auto">
                  Your student subscription has been recorded in the database. All high-speed quotas are unlocked.
                </p>
              </div>

              {/* Receipt Summary Card */}
              <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-left space-y-2 text-xs">
                <div className="flex justify-between border-b border-[var(--border)] pb-2">
                  <span className="text-[var(--text-soft)]">Receipt Number</span>
                  <span className="font-mono font-bold text-[var(--primary)]">{completedInvoice.receiptNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-soft)]">Upgraded Plan</span>
                  <span className="font-semibold text-[var(--text)]">{completedInvoice.plan}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-soft)]">Amount Paid</span>
                  <span className="font-mono font-bold text-emerald-400">₹{completedInvoice.amount} (Paid)</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--text-soft)]">Transaction ID</span>
                  <span className="font-mono text-[var(--text-soft)]">{completedInvoice.paymentId}</span>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-[var(--primary)] text-[var(--primary-fg)] font-semibold text-xs shadow-md hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Start Studying With {planName.split(' ')[0]}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Festive Special Announcement Callout */}
              {FESTIVE_CONFIG.enabled && (
                <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-yellow-500/15 border border-amber-500/30 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg">🪔</span>
                    <div>
                      <div className="font-bold text-amber-200">{FESTIVE_CONFIG.badgeText}</div>
                      <div className="text-[11px] text-amber-200/80">Flat 50% discount auto-applied on your plan!</div>
                    </div>
                  </div>
                  <span className="font-mono font-bold px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] border border-amber-400/30">
                    SAVED ₹{savings}
                  </span>
                </div>
              )}

              {/* Order Summary & Pricing Details */}
              <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[var(--text)] font-fraunces">{planName}</h4>
                    <p className="text-[11px] text-[var(--text-soft)]">
                      {isCompatible ? '2 GB Storage • 150 Qs/day • 30 Mock Tests' : '10 GB Storage • 500 Qs/day • 100 Mock Tests'}
                    </p>
                  </div>

                  {/* Billing Cycle Switcher */}
                  <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-lg border border-[var(--border)] text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => setBillingCycle('monthly')}
                      className={`px-2 py-1 rounded transition-colors ${
                        billingCycle === 'monthly' ? 'bg-[var(--primary)] text-[var(--primary-fg)] font-bold' : 'text-[var(--text-soft)]'
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingCycle('yearly')}
                      className={`px-2 py-1 rounded transition-colors ${
                        billingCycle === 'yearly' ? 'bg-[var(--primary)] text-[var(--primary-fg)] font-bold' : 'text-[var(--text-soft)]'
                      }`}
                    >
                      Yearly (-40%)
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <div className="text-[var(--text-soft)]">
                      Price: <span className="line-through text-[11px]">₹{originalPrice}</span>
                    </div>
                    {promoApplied && (
                      <div className="text-emerald-400 font-semibold text-[11px]">
                        Festive Discount: -₹{savings}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-bold font-mono text-[var(--text)]">
                      ₹{finalPrice}
                    </span>
                    <span className="text-[10px] text-[var(--text-soft)] block font-mono">
                      {isYearly ? '/ billed yearly' : '/ month'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Promo Code Input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="Enter Coupon (e.g. DIWALI50)"
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-[var(--surface-2)] border border-[var(--border)] uppercase font-mono text-[var(--text)] placeholder-[var(--text-soft)] focus:outline-none focus:border-[var(--primary)]"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="px-3 py-1.5 rounded-lg bg-[var(--surface-3)] hover:bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] border border-[var(--border)] cursor-pointer"
                >
                  Apply
                </button>
              </div>

              {/* Payment Method Tabs */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--text-soft)]">Select Payment Method</span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      paymentMethod === 'upi'
                        ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-soft)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>UPI / QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-soft)] hover:text-[var(--text)]'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Cards</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('netbanking')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      paymentMethod === 'netbanking'
                        ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-soft)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Building className="w-3.5 h-3.5" />
                    <span>Net Banking</span>
                  </button>
                </div>
              </div>

              {/* TAB 1: UPI / QR Interface */}
              {paymentMethod === 'upi' && (
                <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text)]">Instant UPI Apps</span>
                    <span className="text-[10px] text-emerald-400 font-mono">0% Processing Fee</span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setSelectedUpiApp('gpay')}
                      className={`p-2 rounded-lg border transition-all cursor-pointer ${
                        selectedUpiApp === 'gpay'
                          ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--text)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-soft)]'
                      }`}
                    >
                      Google Pay
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedUpiApp('phonepe')}
                      className={`p-2 rounded-lg border transition-all cursor-pointer ${
                        selectedUpiApp === 'phonepe'
                          ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--text)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-soft)]'
                      }`}
                    >
                      PhonePe
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedUpiApp('paytm')}
                      className={`p-2 rounded-lg border transition-all cursor-pointer ${
                        selectedUpiApp === 'paytm'
                          ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--text)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-soft)]'
                      }`}
                    >
                      Paytm
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedUpiApp('qr')}
                      className={`p-2 rounded-lg border transition-all cursor-pointer ${
                        selectedUpiApp === 'qr'
                          ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--text)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-soft)]'
                      }`}
                    >
                      Scan QR
                    </button>
                  </div>

                  {selectedUpiApp === 'qr' ? (
                    <div className="p-3 bg-white text-gray-900 rounded-lg flex flex-col items-center justify-center space-y-2">
                      {/* Realistic SVG UPI QR Pattern */}
                      <div className="p-2 bg-white rounded border border-gray-200 shadow-inner">
                        <svg className="w-28 h-28" viewBox="0 0 100 100" fill="currentColor">
                          <rect x="0" y="0" width="30" height="30" rx="3" fill="#000" />
                          <rect x="5" y="5" width="20" height="20" rx="2" fill="#fff" />
                          <rect x="10" y="10" width="10" height="10" rx="1" fill="#000" />

                          <rect x="70" y="0" width="30" height="30" rx="3" fill="#000" />
                          <rect x="75" y="5" width="20" height="20" rx="2" fill="#fff" />
                          <rect x="80" y="10" width="10" height="10" rx="1" fill="#000" />

                          <rect x="0" y="70" width="30" height="30" rx="3" fill="#000" />
                          <rect x="5" y="75" width="20" height="20" rx="2" fill="#fff" />
                          <rect x="10" y="80" width="10" height="10" rx="1" fill="#000" />

                          {/* Data dots */}
                          <rect x="35" y="10" width="8" height="8" fill="#000" />
                          <rect x="50" y="15" width="8" height="8" fill="#000" />
                          <rect x="40" y="35" width="20" height="8" fill="#000" />
                          <rect x="35" y="50" width="8" height="15" fill="#000" />
                          <rect x="50" y="45" width="15" height="8" fill="#000" />
                          <rect x="70" y="50" width="10" height="20" fill="#000" />
                          <rect x="45" y="75" width="15" height="10" fill="#000" />
                          <rect x="75" y="75" width="15" height="15" fill="#000" />
                        </svg>
                      </div>
                      <div className="text-[11px] font-mono font-bold text-gray-800">
                        Scan with GPay / PhonePe / Paytm / BHIM
                      </div>
                      <div className="text-[10px] text-gray-500 font-mono">
                        VPA: selflibrary@upi • Amount: ₹{finalPrice}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <label className="text-[11px] text-[var(--text-soft)]">Your UPI ID (VPA)</label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="mobile@upi or username@okhdfcbank"
                        className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface)] border border-[var(--border)] font-mono text-[var(--text)] focus:outline-none focus:border-[var(--primary)]"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: Card Interface */}
              {paymentMethod === 'card' && (
                <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2.5 text-xs">
                  <div className="space-y-1">
                    <label className="text-[11px] text-[var(--text-soft)]">Card Number</label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] font-mono text-[var(--text)] focus:outline-none focus:border-[var(--primary)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[11px] text-[var(--text-soft)]">Expiry (MM/YY)</label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] font-mono text-[var(--text)] focus:outline-none focus:border-[var(--primary)]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-[var(--text-soft)]">CVV</label>
                      <input
                        type="password"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] font-mono text-[var(--text)] focus:outline-none focus:border-[var(--primary)]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: Net Banking Interface */}
              {paymentMethod === 'netbanking' && (
                <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2 text-xs">
                  <span className="font-semibold text-[var(--text)]">Popular Banks</span>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    {['HDFC Bank', 'State Bank of India', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra'].map((b, i) => (
                      <label
                        key={b}
                        className="flex items-center gap-2 p-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] cursor-pointer hover:border-[var(--primary)]"
                      >
                        <input type="radio" name="bank" defaultChecked={i === 0} />
                        <span>{b}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Button */}
              <button
                type="button"
                onClick={handleProceedPayment}
                disabled={isProcessing}
                className="w-full py-3 rounded-xl bg-[var(--primary)] text-[var(--primary-fg)] font-bold text-xs shadow-lg hover:opacity-95 transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>{processingStep}</span>
                  </div>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Pay ₹{finalPrice} &amp; Activate {planName.split(' ')[0]}</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-[var(--text-soft)] text-center">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Simulated Gateway Live • Instant Plan Upgrade in MongoDB • Zero Real Money Deducted</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
