const PaymentService = {
  computeNextExpiry_(currentExpiry, durationDays) {
    const today = new Date(DB.todayDate()).getTime();
    const cur = currentExpiry ? new Date(currentExpiry).getTime() : 0;
    const base = cur > today ? cur : today;
    const next = new Date(base + Number(durationDays || 30) * 86400000);
    return Utilities.formatDate(next, 'Asia/Kolkata', 'yyyy-MM-dd');
  },

  hmacSha256Hex_(message, secret) {
    const bytes = Utilities.computeHmacSha256Signature(message, secret);
    return bytes.map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('');
  },

  recordCashPayment(session, payload) {
    const member = DB.findOne('Members', m => m.memberId === payload.memberId);
    if (!member) throw new Error('Member not found.');
    const amount = Number(payload.amount);
    if (!amount || amount <= 0) throw new Error('Valid payment amount is required.');

    const paymentDate = payload.paymentDate || DB.todayDate();
    const newExpiry = payload.expiryDate || this.computeNextExpiry_(member.expiryDate, 30);
    const receiptNo = DB.generateId('RCPT');

    const payment = DB.insert('Payments', {
      paymentId: DB.generateId('PAY'),
      receiptNo,
      memberId: member.memberId,
      memberName: member.fullName,
      membershipId: payload.membershipId || '',
      amount,
      paymentDate,
      method: payload.method || 'CASH',
      gatewayOrderId: '',
      gatewayPaymentId: '',
      status: 'VERIFIED',
      recordedBy: session.userId
    });

    DB.updateById('Members', 'memberId', member.memberId, {
      status: 'ACTIVE',
      expiryDate: newExpiry,
      updatedAt: DB.nowISO()
    });

    DB.audit(session.userId, 'ADMIN', 'CASH_PAYMENT_RECORDED', payment.paymentId, { memberId: member.memberId, amount, newExpiry });
    return { payment, newExpiryDate: newExpiry };
  },

  updatePayment(session, payload) {
    const { paymentId, amount, paymentDate, method } = payload;
    if (!paymentId) throw new Error('paymentId is required.');
    const updated = DB.updateById('Payments', 'paymentId', paymentId, {
      amount: Number(amount),
      paymentDate: paymentDate,
      method: method || 'CASH'
    });
    DB.audit(session.userId, 'ADMIN', 'PAYMENT_UPDATED', paymentId, { amount, paymentDate, method });
    return updated;
  },

  deletePayment(session, payload) {
    const { paymentId } = payload;
    if (!paymentId) throw new Error('paymentId is required.');
    const ok = DB.deleteById('Payments', 'paymentId', paymentId);
    if (!ok) throw new Error('Payment record not found.');
    DB.audit(session.userId, 'ADMIN', 'PAYMENT_DELETED', paymentId, {});
    return { deleted: true, paymentId };
  },

  createRazorpayOrder(session) {
    const keyId = getSecretProp_('RAZORPAY_KEY_ID');
    const keySecret = getSecretProp_('RAZORPAY_KEY_SECRET');
    if (!keyId || !keySecret) throw new Error('Razorpay API keys are not configured in Script Properties.');

    const member = DB.findOne('Members', m => m.memberId === session.userId);
    if (!member) throw new Error('Member not found.');

    const plans = MembershipService.getPlans();
    const plan = plans.find(p => p.name === member.preferredPlan) || plans[0];
    const amountPaise = Math.round(Number(plan.price) * 100);
    const receipt = DB.generateId('ORD');

    const res = UrlFetchApp.fetch('https://api.razorpay.com/v1/orders', {
      method: 'post',
      contentType: 'application/json',
      headers: {
        Authorization: 'Basic ' + Utilities.base64Encode(`${keyId}:${keySecret}`)
      },
      payload: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: receipt,
        notes: { memberId: member.memberId, planName: plan.name }
      })
    });

    const order = JSON.parse(res.getContentText());
    if (!order.id) throw new Error('Failed to initialize Razorpay order.');

    return {
      keyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      planName: plan.name,
      memberName: member.fullName,
      memberMobile: member.mobile
    };
  },

  verifyRazorpayPayment(session, payload) {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = payload;
    const keySecret = getSecretProp_('RAZORPAY_KEY_SECRET');
    if (!keySecret) throw new Error('Server payment secret missing.');

    const expectedSig = this.hmacSha256Hex_(`${razorpay_order_id}|${razorpay_payment_id}`, keySecret);
    if (expectedSig !== razorpay_signature) {
      DB.audit(session.userId, 'MEMBER', 'PAYMENT_SIGNATURE_INVALID', razorpay_payment_id, {});
      throw new Error('Payment signature verification failed.');
    }

    const existing = DB.findOne('Payments', p => p.gatewayPaymentId === razorpay_payment_id);
    if (existing) {
      return { alreadyProcessed: true, payment: existing };
    }

    const member = DB.findOne('Members', m => m.memberId === session.userId);
    const plans = MembershipService.getPlans();
    const plan = plans.find(p => p.name === member.preferredPlan) || plans[0];
    const newExpiry = this.computeNextExpiry_(member.expiryDate, plan.durationDays);

    const payment = DB.insert('Payments', {
      paymentId: DB.generateId('PAY'),
      receiptNo: DB.generateId('RCPT'),
      memberId: member.memberId,
      memberName: member.fullName,
      membershipId: '',
      amount: plan.price,
      paymentDate: DB.todayDate(),
      method: 'RAZORPAY_ONLINE',
      gatewayOrderId: razorpay_order_id,
      gatewayPaymentId: razorpay_payment_id,
      status: 'VERIFIED',
      recordedBy: member.memberId
    });

    DB.updateById('Members', 'memberId', member.memberId, {
      status: 'ACTIVE',
      expiryDate: newExpiry,
      updatedAt: DB.nowISO()
    });

    DB.audit(member.memberId, 'MEMBER', 'ONLINE_PAYMENT_VERIFIED', payment.paymentId, { amount: plan.price, newExpiry });
    return { payment, newExpiryDate: newExpiry };
  },

  createAutopaySubscription(session) {
    const keyId = getSecretProp_('RAZORPAY_KEY_ID');
    const keySecret = getSecretProp_('RAZORPAY_KEY_SECRET');
    const rzpPlanId = getSecretProp_('RAZORPAY_PLAN_ID');
    if (!keyId || !keySecret || !rzpPlanId) {
      throw new Error('Razorpay Subscription Plan ID is not configured in Script Properties.');
    }

    const member = DB.findOne('Members', m => m.memberId === session.userId);
    const res = UrlFetchApp.fetch('https://api.razorpay.com/v1/subscriptions', {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Basic ' + Utilities.base64Encode(`${keyId}:${keySecret}`) },
      payload: JSON.stringify({
        plan_id: rzpPlanId,
        total_count: 12,
        customer_notify: 1,
        notes: { memberId: member.memberId }
      })
    });
    const sub = JSON.parse(res.getContentText());
    if (!sub.id) throw new Error('Unable to create autopay subscription.');

    DB.insert('Memberships', {
      membershipId: DB.generateId('MEM'),
      memberId: member.memberId,
      planId: rzpPlanId,
      planName: member.preferredPlan,
      startDate: DB.todayDate(),
      expiryDate: member.expiryDate || DB.todayDate(),
      monthlyFee: member.preferredPlan === 'LADIES' ? 499 : 599,
      paymentStatus: 'PENDING_MANDATE',
      subscriptionStatus: 'CREATED',
      razorpaySubId: sub.id,
      updatedAt: DB.nowISO()
    });

    return { keyId, subscriptionId: sub.id };
  },

  cancelAutopay(session, payload) {
    const keyId = getSecretProp_('RAZORPAY_KEY_ID');
    const keySecret = getSecretProp_('RAZORPAY_KEY_SECRET');
    const { subscriptionId } = payload;
    if (!subscriptionId) throw new Error('subscriptionId is required.');

    UrlFetchApp.fetch(`https://api.razorpay.com/v1/subscriptions/${subscriptionId}/cancel`, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Basic ' + Utilities.base64Encode(`${keyId}:${keySecret}`) },
      payload: JSON.stringify({ cancel_at_cycle_end: 0 })
    });

    const mem = DB.findOne('Memberships', m => m.razorpaySubId === subscriptionId && m.memberId === session.userId);
    if (mem) {
      DB.updateById('Memberships', 'membershipId', mem.membershipId, {
        subscriptionStatus: 'CANCELLED',
        updatedAt: DB.nowISO()
      });
    }
    DB.audit(session.userId, 'MEMBER', 'AUTOPAY_CANCELLED', subscriptionId, {});
    return { cancelled: true };
  },

  handleRazorpayWebhook(rawBody, signatureHeader) {
    const webhookSecret = getSecretProp_('RAZORPAY_WEBHOOK_SECRET');
    if (webhookSecret && signatureHeader) {
      const expected = this.hmacSha256Hex_(rawBody, webhookSecret);
      if (expected !== signatureHeader) throw new Error('Invalid Razorpay webhook signature.');
    }
    const event = JSON.parse(rawBody);
    const eventType = event.event;

    if (eventType === 'subscription.charged' || eventType === 'payment.captured') {
      const paymentEntity = event.payload.payment ? event.payload.payment.entity : null;
      const subEntity = event.payload.subscription ? event.payload.subscription.entity : null;
      const memberId = (subEntity && subEntity.notes && subEntity.notes.memberId) ||
                       (paymentEntity && paymentEntity.notes && paymentEntity.notes.memberId);

      if (memberId && paymentEntity) {
        const dup = DB.findOne('Payments', p => p.gatewayPaymentId === paymentEntity.id);
        if (!dup) {
          const member = DB.findOne('Members', m => m.memberId === memberId);
          if (member) {
            const newExpiry = this.computeNextExpiry_(member.expiryDate, 30);
            DB.insert('Payments', {
              paymentId: DB.generateId('PAY'),
              receiptNo: DB.generateId('RCPT'),
              memberId,
              memberName: member.fullName,
              membershipId: subEntity ? subEntity.id : '',
              amount: Number(paymentEntity.amount) / 100,
              paymentDate: DB.todayDate(),
              method: 'RAZORPAY_AUTOPAY',
              gatewayOrderId: paymentEntity.order_id || '',
              gatewayPaymentId: paymentEntity.id,
              status: 'VERIFIED',
              recordedBy: 'WEBHOOK'
            });
            DB.updateById('Members', 'memberId', memberId, {
              status: 'ACTIVE',
              expiryDate: newExpiry,
              updatedAt: DB.nowISO()
            });
          }
        }
      }
    } else if (eventType === 'subscription.halted' || eventType === 'payment.failed') {
      DB.audit('WEBHOOK', 'SYSTEM', 'PAYMENT_OR_MANDATE_FAILED', eventType, event);
    }

    return { received: true };
  },

  listAll() {
    return DB.findAll('Payments').reverse();
  }
};
