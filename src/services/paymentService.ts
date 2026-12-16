import { apiRequest } from './api';
import { PaymentRecord } from '../types';

export const paymentService = {
  createOrder() {
    return apiRequest<{
      keyId: string;
      orderId: string;
      amount: number;
      currency: string;
      planName: string;
      memberName: string;
      memberMobile: string;
    }>('member.payments.createOrder');
  },
  verifyOrder(payload: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
    return apiRequest<{ payment: PaymentRecord; newExpiryDate: string }>('member.payments.verify', payload);
  },
  createAutopay() {
    return apiRequest<{ keyId: string; subscriptionId: string }>('member.payments.createAutopay');
  },
  cancelAutopay(subscriptionId: string) {
    return apiRequest('member.payments.cancelAutopay', { subscriptionId });
  },
  listAdminPayments() {
    return apiRequest<PaymentRecord[]>('admin.payments.list');
  },
  recordCashPayment(payload: { memberId: string; amount: number; paymentDate: string; expiryDate: string }) {
    return apiRequest<{ payment: PaymentRecord; newExpiryDate: string }>('admin.payments.recordCash', payload);
  },
  updatePayment(payload: { paymentId: string; amount: number; paymentDate: string; method: string }) {
    return apiRequest('admin.payments.update', payload);
  },
  deletePayment(paymentId: string) {
    return apiRequest('admin.payments.delete', { paymentId });
  }
};
