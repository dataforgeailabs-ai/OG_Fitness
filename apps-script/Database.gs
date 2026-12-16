const DB = {
  getSpreadsheet() {
    const id = getSecretProp_('SPREADSHEET_ID');
    return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  },

  getSheet(sheetName) {
    const ss = this.getSpreadsheet();
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      const headers = CONFIG.SHEETS[sheetName];
      if (headers) {
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
        sheet.setFrozenRows(1);
      }
    }
    return sheet;
  },

  generateId(prefix) {
    const stamp = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd');
    const rand = Utilities.getUuid().split('-')[0].toUpperCase();
    return `${prefix}-${stamp}-${rand}`;
  },

  nowISO() {
    return Utilities.formatDate(new Date(), 'Asia/Kolkata', "yyyy-MM-dd'T'HH:mm:ssXXX");
  },

  todayDate() {
    return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  },

  nowTime() {
    return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'HH:mm:ss');
  },

  findAll(sheetName) {
    const sheet = this.getSheet(sheetName);
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return [];
    const headers = data[0];
    return data.slice(1).map((row, idx) => {
      const obj = { _rowIndex: idx + 2 };
      headers.forEach((h, i) => {
        obj[h] = row[i] instanceof Date
          ? Utilities.formatDate(row[i], 'Asia/Kolkata', 'yyyy-MM-dd')
          : row[i];
      });
      return obj;
    });
  },

  findOne(sheetName, predicate) {
    return this.findAll(sheetName).find(predicate) || null;
  },

  insert(sheetName, record) {
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const sheet = this.getSheet(sheetName);
      const headers = CONFIG.SHEETS[sheetName];
      const row = headers.map(h => (record[h] !== undefined && record[h] !== null ? record[h] : ''));
      sheet.appendRow(row);
      return record;
    } finally {
      lock.releaseLock();
    }
  },

  insertBatch(sheetName, records) {
    if (!records || records.length === 0) return [];
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const sheet = this.getSheet(sheetName);
      const headers = CONFIG.SHEETS[sheetName];
      const rows = records.map(rec =>
        headers.map(h => (rec[h] !== undefined && rec[h] !== null ? rec[h] : ''))
      );
      const startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, rows.length, headers.length).setValues(rows);
      return records;
    } finally {
      lock.releaseLock();
    }
  },

  updateById(sheetName, idField, idValue, updates) {
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const sheet = this.getSheet(sheetName);
      const data = sheet.getDataRange().getValues();
      if (data.length <= 1) throw new Error(`${sheetName} is empty`);
      const headers = data[0];
      const idCol = headers.indexOf(idField);
      if (idCol === -1) throw new Error(`Invalid ID field ${idField}`);

      for (let r = 1; r < data.length; r++) {
        if (String(data[r][idCol]) === String(idValue)) {
          const updatedRow = headers.map((h, c) =>
            updates[h] !== undefined ? updates[h] : data[r][c]
          );
          sheet.getRange(r + 1, 1, 1, headers.length).setValues([updatedRow]);
          const result = {};
          headers.forEach((h, c) => (result[h] = updatedRow[c]));
          return result;
        }
      }
      throw new Error(`Record ${idValue} not found in ${sheetName}`);
    } finally {
      lock.releaseLock();
    }
  },

  deleteById(sheetName, idField, idValue) {
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const sheet = this.getSheet(sheetName);
      const data = sheet.getDataRange().getValues();
      if (data.length <= 1) return false;
      const idCol = data[0].indexOf(idField);
      for (let r = 1; r < data.length; r++) {
        if (String(data[r][idCol]) === String(idValue)) {
          sheet.deleteRow(r + 1);
          return true;
        }
      }
      return false;
    } finally {
      lock.releaseLock();
    }
  },

  audit(actorId, actorRole, action, targetId, details) {
    this.insert('AuditLogs', {
      logId: this.generateId('AUD'),
      timestamp: this.nowISO(),
      actorId: actorId || 'SYSTEM',
      actorRole: actorRole || 'SYSTEM',
      action: action,
      targetId: targetId || '',
      details: typeof details === 'string' ? details : JSON.stringify(details || {})
    });
  },

  getPrivateDriveFolder() {
    const propId = getSecretProp_('PRIVATE_DRIVE_FOLDER_ID');
    if (propId) return DriveApp.getFolderById(propId);
    const folders = DriveApp.getFoldersByName('OG_FITNESS_LAB_PRIVATE');
    const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder('OG_FITNESS_LAB_PRIVATE');
    PropertiesService.getScriptProperties().setProperty('PRIVATE_DRIVE_FOLDER_ID', folder.getId());
    return folder;
  }
};
