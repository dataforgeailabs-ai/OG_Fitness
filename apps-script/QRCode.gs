const QRService = {
  getOrCreateStaticQR(session) {
    let staticCode = getSecretProp_('STATIC_GYM_QR_PAYLOAD');
    if (!staticCode) {
      staticCode = `OGFL-ENTRANCE-${Utilities.getUuid().toUpperCase()}`;
      PropertiesService.getScriptProperties().setProperty('STATIC_GYM_QR_PAYLOAD', staticCode);
    }
    return {
      tokenId: 'STATIC-GYM-WALL-QR',
      qrPayload: staticCode,
      expiresAt: 'PERMANENT (Print & Paste in Gym)',
      ttlSeconds: 0
    };
  },

  rotateStaticQR(session) {
    const newCode = `OGFL-ENTRANCE-${Utilities.getUuid().toUpperCase()}`;
    PropertiesService.getScriptProperties().setProperty('STATIC_GYM_QR_PAYLOAD', newCode);
    DB.audit(session.userId, 'ADMIN', 'STATIC_QR_ROTATED', 'WALL_QR', {});
    return this.getOrCreateStaticQR(session);
  },

  verifyToken(rawToken) {
    const expected = getSecretProp_('STATIC_GYM_QR_PAYLOAD');
    if (!expected || String(rawToken).trim() !== expected) {
      throw new Error('Invalid gym QR code. Please scan the official OG Fitness Lab entrance poster.');
    }
    return { tokenId: 'STATIC-GYM-WALL-QR' };
  }
};
