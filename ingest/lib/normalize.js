const STATE_OVERRIDES = {
  AN: { name: 'Andaman & Nicobar Islands', plate_prefix: 'AN', legacy_prefixes: [] },
  DD: { name: 'Dadra & Nagar Haveli and Daman & Diu', plate_prefix: 'DD', legacy_prefixes: ['DN'] },
  OR: { name: 'Odisha', plate_prefix: 'OD', legacy_prefixes: ['OR'] },
  TG: { name: 'Telangana', plate_prefix: 'TG', legacy_prefixes: ['TS'] },
  UK: { name: 'Uttarakhand', plate_prefix: 'UK', legacy_prefixes: ['UA'] },
};

function decodeEntities(text) {
  return String(text || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseStateOptions(html) {
  const selectMatch = String(html || '').match(/<select[^>]*id=["']stateCode["'][^>]*>([\s\S]*?)<\/select>/i);
  if (!selectMatch) {
    throw new Error('Could not locate #stateCode select element in Parivahan Analytics HTML');
  }
  const results = [];
  const optionRe = /<option[^>]*value=["']([^"']*)["'][^>]*>([\s\S]*?)<\/option>/gi;
  let match;
  while ((match = optionRe.exec(selectMatch[1])) !== null) {
    const vahanCode = match[1].trim().toUpperCase();
    const label = decodeEntities(match[2]);
    if (!vahanCode || vahanCode === '0' || vahanCode === '-1') continue;
    results.push({ vahan_code: vahanCode, source_name: label });
  }
  return results;
}

export function formatRtoCode(vahanStateCode, rtoCodeNum) {
  const sc = String(vahanStateCode).trim().toUpperCase();
  const num = Number(rtoCodeNum);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`Invalid rtoCodeNum: ${rtoCodeNum}`);
  }
  const padded = num < 100 ? String(num).padStart(2, '0') : String(num);
  const override = STATE_OVERRIDES[sc];
  const platePrefix = override ? override.plate_prefix : sc;
  return {
    code: `${sc}-${padded}`,
    code_compact: `${sc}${padded}`,
    plate_code: `${platePrefix}-${padded}`,
    plate_code_compact: `${platePrefix}${padded}`,
  };
}

export function cleanOfficeName(rawName) {
  return String(rawName || '')
    .replace(/\s*-\s*[A-Z]{2}\d+\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function classifyOffice(rawName, rtoCodeNum) {
  const upper = String(rawName || '').toUpperCase();
  if (/\bCHECK\s*POST\b/.test(upper)) {
    return 'checkpost';
  }
  if (
    /\bSTATE\s+TRANSPORT\s+AUTHORITY\b/.test(upper) ||
    /\bSTA\b/.test(upper) ||
    /AIG\(F\/P\)/.test(upper) ||
    /DIRECTOR-CUM-RTO/.test(upper) ||
    /\bRTA\s+TC\b/.test(upper)
  ) {
    return 'state_transport_authority';
  }
  if (/\bUO\b|\bUNIT\s+OFFICE\b|\bMVI\s+OFFICE\b/.test(upper)) {
    return 'unit_office';
  }
  if (
    Number(rtoCodeNum) > 99 &&
    /(FITNESS|\(F\.?C\.?\)|F\.C\.|TESTING|ATSC|TRACK|MOTORS|PVT|COMPANY|AUTOMOBILE|SOLUTIONS|NIAIMT|M\/S)/i.test(upper)
  ) {
    return 'fitness_testing_center';
  }
  return 'registration_office';
}

export function normalizeDataset(stateList, rawOffices) {
  const stateMap = new Map();
  for (const s of stateList) {
    const vahanCode = String(s.vahan_code).trim().toUpperCase();
    const override = STATE_OVERRIDES[vahanCode];
    const platePrefix = override ? override.plate_prefix : vahanCode;
    const canonicalName = override ? override.name : decodeEntities(s.source_name);
    const legacyPrefixes = override ? [...override.legacy_prefixes] : [];
    stateMap.set(vahanCode, {
      code: platePrefix,
      vahan_code: vahanCode,
      name: canonicalName,
      source_name: decodeEntities(s.source_name),
      legacy_prefixes: legacyPrefixes,
      total_offices: 0,
      standard_plate_offices: 0,
      unit_offices: 0,
      fitness_testing_centers: 0,
    });
  }

  const offices = [];
  const seenKey = new Set();

  for (const row of rawOffices) {
    const vahanState = String(row.stateCode || '').trim().toUpperCase();
    const rtoCodeNum = Number(row.rtoCode);
    if (!vahanState || !Number.isInteger(rtoCodeNum) || rtoCodeNum <= 0) continue;

    const dedupeKey = `${vahanState}:${rtoCodeNum}`;
    if (seenKey.has(dedupeKey)) continue;
    seenKey.add(dedupeKey);

    const stateInfo = stateMap.get(vahanState) ?? {
      code: vahanState,
      vahan_code: vahanState,
      name: vahanState,
      source_name: vahanState,
      legacy_prefixes: [],
      total_offices: 0,
      standard_plate_offices: 0,
      unit_offices: 0,
      fitness_testing_centers: 0,
    };

    const codes = formatRtoCode(vahanState, rtoCodeNum);
    const padded = rtoCodeNum < 100 ? String(rtoCodeNum).padStart(2, '0') : String(rtoCodeNum);
    const officeName = cleanOfficeName(row.rtoName);
    const officeCategory = classifyOffice(row.rtoName, rtoCodeNum);
    const isStandardPlateCode = rtoCodeNum <= 99 && officeCategory === 'registration_office';

    const aliases = new Set();
    if (codes.plate_code !== codes.code) {
      aliases.add(codes.plate_code);
      aliases.add(codes.plate_code_compact);
    }
    for (const lp of stateInfo.legacy_prefixes) {
      if (lp !== vahanState && lp !== stateInfo.code) {
        aliases.add(`${lp}-${padded}`);
        aliases.add(`${lp}${padded}`);
      } else if (lp === vahanState && codes.plate_code !== codes.code) {
        aliases.add(codes.code);
        aliases.add(codes.code_compact);
      }
    }

    stateInfo.total_offices += 1;
    if (isStandardPlateCode) stateInfo.standard_plate_offices += 1;
    if (officeCategory === 'unit_office') stateInfo.unit_offices += 1;
    if (officeCategory === 'fitness_testing_center') stateInfo.fitness_testing_centers += 1;

    offices.push({
      vahan_id: Number(row.id),
      code: codes.code,
      code_compact: codes.code_compact,
      plate_code: codes.plate_code,
      plate_code_compact: codes.plate_code_compact,
      aliases: [...aliases],
      state_code: stateInfo.code,
      vahan_state_code: vahanState,
      state_name: stateInfo.name,
      rto_number: rtoCodeNum,
      office_name: officeName,
      raw_name: decodeEntities(row.rtoName),
      office_category: officeCategory,
      is_standard_plate_code: isStandardPlateCode,
    });
  }

  offices.sort((a, b) => {
    if (a.state_code !== b.state_code) return a.state_code.localeCompare(b.state_code);
    return a.rto_number - b.rto_number;
  });

  const states = [...stateMap.values()].sort((a, b) => a.code.localeCompare(b.code));
  return { states, offices };
}
