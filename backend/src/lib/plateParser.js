export function normalizeLookupCode(raw) {
  const cleaned = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  const match = cleaned.match(/^([A-Z]{2})-?(\d{1,3})$/);
  if (!match) return null;
  const num = Number.parseInt(match[2], 10);
  if (!Number.isInteger(num) || num <= 0) return null;
  const padded = num < 100 ? String(num).padStart(2, '0') : String(num);
  return `${match[1]}-${padded}`;
}

export function parsePlateNumber(raw) {
  const normalized = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[\s\-_.]+/g, '');

  if (!normalized || normalized.length < 6 || normalized.length > 13) {
    return { valid: false, reason: 'Registration plate must be 6-13 alphanumeric characters.' };
  }

  // Bharat Series (BH): YY BH NNNN XX
  const bhMatch = normalized.match(/^(\d{2})BH(\d{4})([A-HJ-NP-Z]{1,2})$/);
  if (bhMatch) {
    const [, yy, serial, series] = bhMatch;
    if (Number.parseInt(serial, 10) <= 0) {
      return { valid: false, reason: 'Registration serial number cannot be 0000.' };
    }
    return {
      valid: true,
      plate_type: 'bharat_series',
      normalized,
      formatted: `${yy} BH ${serial} ${series}`,
      registration_year: 2000 + Number.parseInt(yy, 10),
      state_prefix: null,
      rto_number: null,
      lookup_code: null,
      series,
      serial,
    };
  }

  // Standard Indian plate: SS RR [SERIES] NNNN (1-2 digit RTO, optional 1-3 letter series, 1-4 digit serial)
  const stdMatch = normalized.match(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{1,4})$/) ||
    normalized.match(/^([A-Z]{2})(\d{2})()(\d{4})$/);
  if (!stdMatch) {
    return {
      valid: false,
      reason: 'Expected Indian registration plate format such as MH12DE1432, DL1CAA1234, or 22BH1234AA.',
    };
  }

  const [, statePrefix, rtoRaw, series, serial] = stdMatch;
  const rtoNum = Number.parseInt(rtoRaw, 10);
  const serialNum = Number.parseInt(serial, 10);
  if (!Number.isInteger(rtoNum) || rtoNum <= 0) {
    return { valid: false, reason: 'RTO numeric code must be between 01 and 99.' };
  }
  if (!Number.isInteger(serialNum) || serialNum <= 0) {
    return { valid: false, reason: 'Registration serial number cannot be zero.' };
  }

  const paddedRto = String(rtoNum).padStart(2, '0');
  const parts = [statePrefix, paddedRto];
  if (series) parts.push(series);
  parts.push(serial);

  return {
    valid: true,
    plate_type: 'standard',
    normalized,
    formatted: parts.join(' '),
    registration_year: null,
    state_prefix: statePrefix,
    rto_number: rtoNum,
    lookup_code: `${statePrefix}-${paddedRto}`,
    series: series || null,
    serial,
  };
}
