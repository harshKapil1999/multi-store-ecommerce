'use client';

import { useEffect, useState } from 'react';
import { useCart } from '@/lib/cart-store';
import { useStore } from '@/lib/store-context';
import { Button } from '@/components/ui/Button';
import { ShoppingBag, Truck, CreditCard, Lock } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { OtpModal } from '@/components/auth/OtpModal';
import { useAuth } from '@/lib/auth-store';
import { User, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { getShipping, DEFAULT_COMMERCE_SETTINGS } from '@repo/types';
import type { UserAddress } from '@repo/types';

declare global {
  interface Window {
    Razorpay: any;
  }
}

type PendingOnlineOrder = {
  _id: string;
  orderNumber?: string;
};

export default function CheckoutPage() {
  const { store } = useStore();
  const { items, getSubtotal, clearCart } = useCart();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [pendingOrderAfterAuth, setPendingOrderAfterAuth] = useState(false);

  const [savedAddresses, setSavedAddresses] = useState<UserAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [saveAddressForFuture, setSaveAddressForFuture] = useState(true);

  const initialNameParts = (user?.name || '').trim().split(/\s+/).filter(Boolean);
  const [formData, setFormData] = useState({
    firstName: initialNameParts[0] || '',
    lastName: initialNameParts.slice(1).join(' '),
    email: user?.email || '',
    phone: user?.addresses?.[0]?.phone || '',
    address: user?.addresses?.[0]?.address1 || '',
    address2: user?.addresses?.[0]?.address2 || '',
    city: user?.addresses?.[0]?.city || '',
    pincode: user?.addresses?.[0]?.postalCode || '',
    state: user?.addresses?.[0]?.state || '',
  });

  useEffect(() => {
    if (user?.email) setFormData((current) => ({ ...current, email: user.email }));
  }, [user?.email]);

  const onlinePaymentsEnabled = store?.commerce?.onlinePaymentsEnabled !== false;
  const codEnabled = (store?.commerce?.codEnabled ?? DEFAULT_COMMERCE_SETTINGS.codEnabled) !== false;
  const hasAnyPaymentMethod = onlinePaymentsEnabled || codEnabled;

  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>(
    onlinePaymentsEnabled ? 'razorpay' : 'cod'
  );

  useEffect(() => {
    if (!onlinePaymentsEnabled && codEnabled) {
      setPaymentMethod('cod');
    } else if (onlinePaymentsEnabled && !codEnabled) {
      setPaymentMethod('razorpay');
    }
  }, [onlinePaymentsEnabled, codEnabled]);

  const applySavedAddress = (address: UserAddress) => {
    setSelectedAddressId(address._id || '');
    setFormData((current) => ({
      ...current,
      firstName: address.firstName || current.firstName,
      lastName: address.lastName || current.lastName,
      phone: address.phone || current.phone,
      address: address.address1,
      address2: address.address2 || '',
      city: address.city,
      pincode: address.postalCode,
      state: address.state,
    }));
  };

  useEffect(() => {
    if (!isAuthenticated) return;

    let isCurrent = true;

    api
      .get<UserAddress[]>('/users/addresses')
      .then((addresses) => {
        if (!isCurrent) return;

        setSavedAddresses(addresses);
        const preferredAddress = addresses.find((address) => address.isDefault) || addresses[0];
        if (preferredAddress) applySavedAddress(preferredAddress);
      })
      .catch((error) => {
        console.error('Unable to load saved addresses:', error);
      });

    return () => {
      isCurrent = false;
    };
  }, [isAuthenticated]);

  const storeItems = store ? items.filter((item) => item.storeId === store._id) : [];
  const subtotal = store ? getSubtotal(store._id) : 0;
  const settings = { ...DEFAULT_COMMERCE_SETTINGS, ...store?.commerce };
  const delivery = getShipping(subtotal, store?.commerce);
  const total = subtotal + delivery;

  const buildOrderSuccessUrl = (storeSlug: string, orderId: string, transactionId?: string) => {
    const params = new URLSearchParams({
      orderId,
    });

    if (transactionId) {
      params.set('transactionId', transactionId);
    }

    return `/${storeSlug}/order-success?${params.toString()}`;
  };

  const loadRazorpayCheckout = () =>
    new Promise<void>((resolve, reject) => {
      if (window.Razorpay) {
        resolve();
        return;
      }

      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );
      if (existingScript) {
        if (existingScript.dataset.loaded === 'true') {
          if (window.Razorpay) resolve();
          else reject(new Error('Razorpay checkout failed to initialize. Please refresh and retry.'));
          return;
        }
        const timeout = window.setTimeout(() => {
          reject(new Error('Timed out loading Razorpay checkout. Please retry.'));
        }, 15000);
        existingScript.addEventListener(
          'load',
          () => {
            window.clearTimeout(timeout);
            existingScript.dataset.loaded = 'true';
            resolve();
          },
          { once: true }
        );
        existingScript.addEventListener(
          'error',
          () => {
            window.clearTimeout(timeout);
            existingScript.remove();
            reject(new Error('Unable to load Razorpay checkout'));
          },
          { once: true }
        );
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      const timeout = window.setTimeout(() => {
        script.remove();
        reject(new Error('Timed out loading Razorpay checkout. Please retry.'));
      }, 15000);
      script.onload = () => {
        window.clearTimeout(timeout);
        script.dataset.loaded = 'true';
        resolve();
      };
      script.onerror = () => {
        window.clearTimeout(timeout);
        script.remove();
        reject(new Error('Unable to load Razorpay checkout. Please retry.'));
      };
      document.body.appendChild(script);
    });

  if (!store) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <h1 className="text-2xl font-bold mb-4">Store not found</h1>
        <p className="text-gray-500 mb-4">Unable to load the store. Please try again.</p>
        <Link href="/">
          <Button>Go to Home</Button>
        </Link>
      </div>
    );
  }

  if (storeItems.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <h1 className="text-2xl font-bold mb-4">Your bag is empty</h1>
        <Link href={`/${store.slug}`}>
          <Button>Continue Shopping</Button>
        </Link>
      </div>
    );
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (
      [
        'firstName',
        'lastName',
        'phone',
        'address',
        'address2',
        'city',
        'pincode',
        'state',
      ].includes(e.target.name)
    ) {
      setSelectedAddressId('');
    }
  };

  const persistCheckoutAddress = async () => {
    if (!isAuthenticated || selectedAddressId || !saveAddressForFuture) return;

    try {
      const addresses = await api.post<UserAddress[]>('/users/addresses', {
        firstName: formData.firstName,
        lastName: formData.lastName,
        address1: formData.address,
        address2: formData.address2,
        city: formData.city,
        state: formData.state,
        country: 'India',
        postalCode: formData.pincode,
        phone: formData.phone,
        isDefault: savedAddresses.length === 0,
      });
      setSavedAddresses(addresses);
      const saved = addresses[addresses.length - 1];
      if (saved?._id) setSelectedAddressId(saved._id);
    } catch (error) {
      console.error('Unable to save checkout address:', error);
      toast.message('Your order can continue, but the address could not be saved to your account.');
    }
  };

  const processOrder = async () => {
    setLoading(true);
    try {
      const verifiedUser = useAuth.getState().user;
      if (!verifiedUser) {
        setShowOtpModal(true);
        return;
      }
      // 1. Create order in backend
      const orderPayload = {
        storeId: store._id,
        items: storeItems.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          selectedAttributes: item.selectedAttributes,
        })),
        customer: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: verifiedUser.email,
          phone: formData.phone,
        },
        shippingAddress: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          addressLine1: formData.address,
          addressLine2: formData.address2,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode,
          country: 'India',
        },
        billingAddress: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          addressLine1: formData.address,
          addressLine2: formData.address2,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode,
          country: 'India',
        },
        paymentMethod: paymentMethod,
      };

      const fingerprint = JSON.stringify(orderPayload);
      const storageKey = `checkout:${store._id}:${verifiedUser._id}`;
      let previous: {
        fingerprint: string;
        checkoutKey: string;
        order?: PendingOnlineOrder;
      } | null = null;
      try {
        previous = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      } catch {
        /* Start a fresh checkout. */
      }
      const checkout =
        previous?.fingerprint === fingerprint
          ? previous
          : { fingerprint, checkoutKey: crypto.randomUUID() };
      sessionStorage.setItem(storageKey, JSON.stringify(checkout));
      const order =
        checkout.order ||
        (await api.post<PendingOnlineOrder>('/orders', {
          ...orderPayload,
          checkoutKey: checkout.checkoutKey,
        }));
      sessionStorage.setItem(storageKey, JSON.stringify({ ...checkout, order }));
      await persistCheckoutAddress();

      // 2. Handle based on payment method
      if (paymentMethod === 'cod') {
        sessionStorage.removeItem(storageKey);
        clearCart(store._id);
        router.push(buildOrderSuccessUrl(store.slug, order._id));
        return;
      }

      // 3. Create Razorpay order (for razorpay payment method)
      await loadRazorpayCheckout();

      const razorpayData = await api.post<any>('/payment/create-order', {
        currency: 'INR',
        orderId: order._id,
        storeId: store._id,
        notes: {
          customer_email: verifiedUser.email,
          customer_phone: formData.phone,
        },
      });

      if (!razorpayData.keyId || !razorpayData.razorpayOrderId) {
        throw new Error('Online payment is not configured correctly. Please contact support.');
      }

      await new Promise<void>((resolve, reject) => {
        const options = {
          key: razorpayData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY,
          amount: razorpayData.amount,
          currency: razorpayData.currency,
          name: store.name,
          description: `Order #${order.orderNumber}`,
          image: store.logo,
          order_id: razorpayData.razorpayOrderId,
          handler: async function (response: any) {
            // 5. Verify payment
            const verifyPayload = {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            };

            try {
              const verifyResult = await api.post<any>('/payment/verify', verifyPayload);

              if (verifyResult) {
                sessionStorage.removeItem(storageKey);
                clearCart(store._id);
                router.replace(
                  buildOrderSuccessUrl(
                    store.slug,
                    verifyResult.orderId || order._id,
                    verifyResult.transactionId || razorpayData.transactionId
                  )
                );
                resolve();
              } else {
                reject(new Error('Payment verification failed. Please contact support.'));
              }
            } catch (error) {
              // Razorpay has already reported success. The webhook is authoritative if the
              // browser cannot complete the verification request (network interruptions,
              // capture delay, or a navigation during checkout).
              console.error('Payment verification follow-up failed:', error);
              sessionStorage.removeItem(storageKey);
              clearCart(store._id);
              toast.message(
                'Your payment confirmation is still being checked. View your order for its latest status.'
              );
              router.replace(
                buildOrderSuccessUrl(store.slug, order._id, razorpayData.transactionId)
              );
              resolve();
            }
          },
          prefill: {
            name: `${formData.firstName} ${formData.lastName}`,
            email: verifiedUser.email,
            contact: formData.phone,
          },
          theme: {
            color: '#000000',
          },
          modal: {
            ondismiss: () => {
              resolve();
            },
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', (response: any) => {
          reject(
            new Error(
              response?.error?.description || 'Payment failed. You can retry from checkout.'
            )
          );
        });
        rzp.open();
      });
    } catch (error: any) {
      console.error('Checkout error:', error);
      toast.error(error.message || 'Something went wrong during checkout');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!hasAnyPaymentMethod) {
      toast.error('No payment methods are currently available for this store.');
      return;
    }

    if (!isAuthenticated || user?.email.toLowerCase() !== formData.email.trim().toLowerCase()) {
      setPendingOrderAfterAuth(true);
      setShowOtpModal(true);
      return;
    }

    await processOrder();
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black py-12">
      <OtpModal
        key={formData.email}
        isOpen={showOtpModal}
        title="Verify Email"
        onClose={() => {
          setShowOtpModal(false);
          setPendingOrderAfterAuth(false);
        }}
        onSuccess={() => {
          const verifiedEmail = useAuth.getState().user?.email;
          if (verifiedEmail) {
            setFormData((current) => ({ ...current, email: verifiedEmail }));
          }
          const shouldContinue = pendingOrderAfterAuth;
          setShowOtpModal(false);
          setPendingOrderAfterAuth(false);
          if (shouldContinue) {
            void processOrder();
          }
        }}
        initialEmail={formData.email}
      />
      <div className="container mx-auto px-4 max-w-7xl">
        <header className="flex justify-between items-center mb-12 border-b border-gray-100 dark:border-white/10 pb-6">
          <Link href={`/${store.slug}`}>
            <span className="text-2xl font-black italic tracking-tighter uppercase">
              {store.name}
            </span>
          </Link>
          <div className="flex items-center gap-6">
            {!isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  setPendingOrderAfterAuth(false);
                  setShowOtpModal(true);
                }}
                className="text-sm font-bold flex items-center gap-2 hover:text-gray-500 transition-colors"
              >
                <User size={18} />
                Verify Email
              </button>
            ) : (
              <div className="text-sm font-bold flex items-center gap-2">
                <CheckCircle2 size={18} className="text-green-500" />
                Hi, {(user?.name || '').trim().split(/\s+/)[0] || 'there'}
              </div>
            )}
            <Link
              href={`/${store.slug}/bag`}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-black dark:hover:text-white"
            >
              <ShoppingBag size={18} />
              <span>Back to Bag</span>
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
          {/* Checkout Form */}
          <div className="lg:col-span-2 space-y-12">
            {!isAuthenticated && (
              <div className="bg-gray-50 dark:bg-zinc-900 rounded-2xl p-6 border border-gray-100 dark:border-white/5 flex flex-wrap gap-4 items-center justify-between">
                <div>
                  <h3 className="font-bold mb-1">Faster Checkout</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Verify your email to save your details and track orders.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    setPendingOrderAfterAuth(false);
                    setShowOtpModal(true);
                  }}
                  variant="outline"
                  className="rounded-full px-8"
                >
                  Verify Email
                </Button>
              </div>
            )}

            <section>
              <h2 className="text-2xl font-semibold mb-8">How would you like to get your order?</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border-2 border-black dark:border-white p-6 rounded-xl flex items-center gap-4">
                  <Truck className="w-8 h-8" />
                  <div>
                    <span className="font-bold block">Deliver It</span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">To your address</span>
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-8">Enter your name and address:</h2>
              <form onSubmit={handleCheckout} className="space-y-4">
                {savedAddresses.length > 0 && (
                  <label className="block pb-2">
                    <span className="mb-2 block text-sm font-semibold">Use a saved address</span>
                    <select
                      value={selectedAddressId}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (!value) {
                          setSelectedAddressId('');
                          setFormData((current) => ({
                            ...current,
                            address: '',
                            address2: '',
                            city: '',
                            pincode: '',
                            state: '',
                          }));
                          return;
                        }
                        const address = savedAddresses.find((item) => item._id === value);
                        if (address) applySavedAddress(address);
                      }}
                      className="w-full rounded-md border border-gray-300 bg-transparent p-4 dark:border-white/20 dark:bg-black dark:text-white"
                    >
                      <option value="">Enter a new address</option>
                      {savedAddresses.map((address, index) => (
                        <option key={address._id || index} value={address._id || ''}>
                          {address.isDefault ? 'Default: ' : ''}
                          {address.address1}, {address.city} {address.postalCode}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    required
                    name="firstName"
                    placeholder="First Name"
                    className="w-full p-4 border border-gray-300 dark:border-white/20 rounded-md bg-transparent dark:text-white"
                    value={formData.firstName}
                    onChange={handleInputChange}
                  />
                  <input
                    required
                    name="lastName"
                    placeholder="Last Name"
                    className="w-full p-4 border border-gray-300 dark:border-white/20 rounded-md bg-transparent dark:text-white"
                    value={formData.lastName}
                    onChange={handleInputChange}
                  />
                </div>
                <input
                  required
                  name="address"
                  placeholder="House number and street address"
                  autoComplete="street-address"
                  className="w-full p-4 border border-gray-300 dark:border-white/20 rounded-md bg-transparent dark:text-white"
                  value={formData.address}
                  onChange={handleInputChange}
                />
                <input
                  name="address2"
                  placeholder="Apartment, suite or landmark (optional)"
                  autoComplete="address-line2"
                  className="w-full p-4 border border-gray-300 dark:border-white/20 rounded-md bg-transparent dark:text-white"
                  value={formData.address2}
                  onChange={handleInputChange}
                />
                {isAuthenticated && !selectedAddressId && (
                  <label className="flex items-center gap-3 py-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={saveAddressForFuture}
                      onChange={(event) => setSaveAddressForFuture(event.target.checked)}
                      className="h-4 w-4 rounded border-gray-300"
                    />
                    Save this address for future orders
                  </label>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    required
                    name="city"
                    placeholder="City"
                    className="w-full p-4 border border-gray-300 dark:border-white/20 rounded-md bg-transparent dark:text-white"
                    value={formData.city}
                    onChange={handleInputChange}
                  />
                  <input
                    required
                    name="pincode"
                    inputMode="numeric"
                    pattern="[1-9][0-9]{5}"
                    maxLength={6}
                    aria-label="PIN code"
                    placeholder="Pincode"
                    className="w-full p-4 border border-gray-300 dark:border-white/20 rounded-md bg-transparent dark:text-white"
                    value={formData.pincode}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    required
                    name="state"
                    placeholder="State"
                    className="w-full p-4 border border-gray-300 dark:border-white/20 rounded-md bg-transparent dark:text-white"
                    value={formData.state}
                    onChange={handleInputChange}
                  />
                  <input
                    name="country"
                    value="India"
                    disabled
                    className="w-full p-4 border border-gray-300 dark:border-white/10 rounded-md bg-gray-50 dark:bg-white/5 dark:text-white/50"
                  />
                </div>

                <h2 className="text-2xl font-semibold mt-12 mb-8">
                  What&apos;s your contact information?
                </h2>
                <div className="space-y-4">
                  <input
                    readOnly={isAuthenticated}
                    aria-label="Email address"
                    required
                    type="email"
                    name="email"
                    placeholder="Email"
                    className="w-full p-4 border border-gray-300 dark:border-white/20 rounded-md bg-transparent dark:text-white"
                    value={formData.email}
                    onChange={handleInputChange}
                  />
                  <input
                    required
                    name="phone"
                    type="tel"
                    pattern="(\+91[ -]?)?[6-9][0-9]{9}"
                    aria-label="Mobile number"
                    placeholder="Phone Number"
                    className="w-full p-4 border border-gray-300 dark:border-white/20 rounded-md bg-transparent dark:text-white"
                    value={formData.phone}
                    onChange={handleInputChange}
                  />
                </div>

                <h2 className="text-2xl font-semibold mt-12 mb-8">Payment Method</h2>
                <div role="radiogroup" aria-label="Payment method" className="space-y-4">
                  {onlinePaymentsEnabled && (
                    <div
                      role="radio"
                      aria-checked={paymentMethod === 'razorpay'}
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setPaymentMethod('razorpay');
                        }
                      }}
                      onClick={() => setPaymentMethod('razorpay')}
                      className={`p-6 border-2 rounded-xl cursor-pointer transition-all flex items-center gap-4 ${paymentMethod === 'razorpay' ? 'border-black dark:border-white bg-black/5 dark:bg-white/10' : 'border-gray-200 dark:border-white/10'}`}
                    >
                      <CreditCard className="w-6 h-6" />
                      <div className="flex-1">
                        <span className="font-bold block">Online Payment</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          Razorpay (Cards, UPI, Netbanking)
                        </span>
                      </div>
                      {paymentMethod === 'razorpay' && (
                        <div className="w-4 h-4 bg-black dark:bg-white rounded-full" />
                      )}
                    </div>
                  )}
                  {!onlinePaymentsEnabled && codEnabled && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Online payments are coming soon. Pay when your order arrives with cash on
                      delivery.
                    </p>
                  )}

                  {codEnabled && (
                    <div
                      role="radio"
                      aria-checked={paymentMethod === 'cod'}
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setPaymentMethod('cod');
                        }
                      }}
                      onClick={() => setPaymentMethod('cod')}
                      className={`p-6 border-2 rounded-xl cursor-pointer transition-all flex items-center gap-4 ${paymentMethod === 'cod' ? 'border-black dark:border-white bg-black/5 dark:bg-white/10' : 'border-gray-200 dark:border-white/10'}`}
                    >
                      <ShoppingBag className="w-6 h-6" />
                      <div className="flex-1">
                        <span className="font-bold block">Cash on Delivery</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          Pay when you receive your order
                        </span>
                      </div>
                      {paymentMethod === 'cod' && (
                        <div className="w-4 h-4 bg-black dark:bg-white rounded-full" />
                      )}
                    </div>
                  )}

                  {!hasAnyPaymentMethod && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                      Online payments and Cash on Delivery are currently disabled for this store. Please contact support to place an order.
                    </div>
                  )}
                </div>

                <p className="pt-4 text-xs leading-6 text-gray-500">
                  By placing your order, you agree to {store.name}&apos;s{' '}
                  <Link className="underline" href={`/${store.slug}/terms-and-conditions`}>
                    terms
                  </Link>{' '}
                  and acknowledge the{' '}
                  <Link className="underline" href={`/${store.slug}/privacy-policy`}>
                    privacy policy
                  </Link>
                  . Read our{' '}
                  <Link className="underline" href={`/${store.slug}/returns-refunds`}>
                    return policy
                  </Link>
                  .
                </p>
                <Button
                  disabled={loading || !hasAnyPaymentMethod}
                  type="submit"
                  className="w-full py-8 mt-12 rounded-full text-lg font-bold"
                >
                  {loading
                    ? 'Processing...'
                    : `${paymentMethod === 'cod' ? 'Place order' : 'Continue to payment'} · ₹${total.toLocaleString('en-IN')}`}
                </Button>
              </form>
            </section>
          </div>

          {/* Order Summary Summary (Sticky) */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-8">
              <h2 className="text-2xl font-semibold">Order Summary</h2>

              <div className="space-y-4 border-b border-gray-100 dark:border-white/10 pb-6">
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Subtotal</span>
                  <span>₹ {subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Delivery/Shipping</span>
                  <span>{delivery === 0 ? 'Free' : `₹ ${delivery.toLocaleString('en-IN')}`}</span>
                </div>
                <div className="flex justify-between text font-bold pt-4">
                  <span>Total</span>
                  <span>₹ {total.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold">Delivery estimate</h3>
                <p className="text-sm text-gray-500">
                  Dispatch within {settings.processingDays} business days. Estimated delivery{' '}
                  {settings.deliveryMinDays}–{settings.deliveryMaxDays} business days after
                  dispatch, depending on your PIN code.
                </p>
                <div className="space-y-4 max-h-[400px] overflow-y-auto">
                  {storeItems.map((item) => (
                    <div key={`${item.productId}-${item.variantId}`} className="flex gap-4">
                      <img
                        src={
                          item.variant?.images?.[item.variant?.featuredImageIndex || 0] ||
                          item.product?.featuredImage
                        }
                        alt={item.product?.name}
                        className="w-20 h-20 object-cover"
                      />
                      <div className="text-xs space-y-1">
                        <p className="font-bold uppercase">{item.product?.name}</p>
                        <p className="text-gray-500">Qty {item.quantity}</p>
                        {item.selectedAttributes &&
                          Object.entries(item.selectedAttributes).map(([k, v]) => (
                            <p key={k} className="text-gray-500 uppercase">
                              {k} {v}
                            </p>
                          ))}
                        <p className="text-gray-500">
                          ₹{' '}
                          {(item.variant?.price || item.product?.sellingPrice || 0).toLocaleString(
                            'en-IN'
                          )}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-8 border-t border-gray-100 dark:border-white/10 flex items-center gap-2 text-xs text-gray-400">
                <Lock size={14} />
                <p>
                  {onlinePaymentsEnabled ? (
                    <>Online payments are completed in Razorpay&apos;s secure checkout.</>
                  ) : (
                    'Pay on delivery when your order arrives.'
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
