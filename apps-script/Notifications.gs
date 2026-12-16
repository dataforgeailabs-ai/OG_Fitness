const NotificationService = {
  runDailyExpiryReminders() {
    const members = DB.findAll('Members').filter(m => m.status === 'ACTIVE' && m.expiryDate);
    const today = new Date(DB.todayDate()).getTime();
    const logs = DB.findAll('Notifications');
    const whatsappToken = getSecretProp_('WHATSAPP_CLOUD_TOKEN');
    const whatsappPhoneId = getSecretProp_('WHATSAPP_PHONE_NUMBER_ID');

    let sentCount = 0;

    members.forEach(m => {
      const daysLeft = Math.ceil((new Date(m.expiryDate).getTime() - today) / 86400000);
      let reminderType = '';
      if (daysLeft === 5) reminderType = 'EXPIRY_5_DAYS';
      else if (daysLeft === 2) reminderType = 'EXPIRY_2_DAYS';
      else if (daysLeft === 0) reminderType = 'EXPIRY_TODAY';
      else if (daysLeft === -1) reminderType = 'EXPIRED_OVERDUE';

      if (!reminderType) return;

      const alreadySent = logs.some(
        n => n.memberId === m.memberId && n.type === reminderType && String(n.sentAt).startsWith(DB.todayDate())
      );
      if (alreadySent) return;

      const text =
        daysLeft > 0
          ? `Hi ${m.fullName}, your OG FITNESS LAB (${m.preferredPlan}) membership expires in ${daysLeft} day(s) on ${m.expiryDate}. Renew now to keep training uninterrupted!`
          : `Hi ${m.fullName}, your OG FITNESS LAB membership expired on ${m.expiryDate}. Please renew via the app or at the gym desk.`;

      let status = 'QUEUED_MANUAL';
      let channel = 'IN_APP_LOG';

      if (whatsappToken && whatsappPhoneId) {
        try {
          UrlFetchApp.fetch(`https://graph.facebook.com/v20.0/${whatsappPhoneId}/messages`, {
            method: 'post',
            contentType: 'application/json',
            headers: { Authorization: `Bearer ${whatsappToken}` },
            payload: JSON.stringify({
              messaging_product: 'whatsapp',
              to: `91${AuthService.normalizeMobile(m.mobile)}`,
              type: 'text',
              text: { body: text }
            })
          });
          status = 'SENT';
          channel = 'WHATSAPP_API';
        } catch (err) {
          status = 'FAILED: ' + err.message;
          channel = 'WHATSAPP_API';
        }
      }

      DB.insert('Notifications', {
        notificationId: DB.generateId('NTF'),
        memberId: m.memberId,
        mobile: m.mobile,
        type: reminderType,
        channel,
        message: text,
        status,
        sentAt: DB.nowISO()
      });
      sentCount++;
    });

    return { processed: members.length, remindersCreated: sentCount };
  },

  listHistory() {
    return DB.findAll('Notifications').slice(-100).reverse();
  }
};
