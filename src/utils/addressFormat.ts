export interface AddressParts {
  address?: string | null;
  village?: string | null;
  district?: string | null;
  regency?: string | null;
  postalCode?: string | null;
}

const cleanText = (value?: string | null): string => (value || '').trim();

const containsNormalized = (haystack: string, needle: string): boolean => {
  if (!haystack || !needle) return false;
  return haystack.toLowerCase().includes(needle.toLowerCase());
};

const normalizeCityText = (value: string): string => {
  return value
    .toUpperCase()
    .replace(/^(KABUPATEN|KAB\.?|KOTA\s+ADMINISTRASI|KOTA\s+ADM\.?|KOTA)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
};

const isCityLikeText = (value: string): boolean => {
  return /^(KOTA|KABUPATEN|KAB\.?)\s+/i.test(value.trim());
};

/**
 * Formats a complete Indonesian address cleanly without:
 * - duplicating village/district/regency names already present in the street address
 * - prefixing "Kec. " to values that are actually city/regency names (e.g. "Kota Jakarta Pusat")
 * - duplicating district and regency when both refer to the same city/regency
 */
export const formatFullAddress = ({
  address,
  village,
  district,
  regency,
  postalCode,
}: AddressParts): string => {
  const parts: string[] = [];
  const baseAddress = cleanText(address);
  if (baseAddress && baseAddress !== '-') {
    parts.push(baseAddress);
  }

  const villageText = cleanText(village);
  if (villageText && villageText !== '-') {
    const cleanVillage = villageText
      .replace(/^(desa|ds\.?|kelurahan|kel\.?)\s+/i, '')
      .trim();
    if (cleanVillage && !containsNormalized(baseAddress, cleanVillage)) {
      const label = /^(desa|ds\.?|kelurahan|kel\.?)\b/i.test(villageText)
        ? villageText
        : `Desa ${villageText}`;
      parts.push(label);
    }
  }

  const regencyText = cleanText(regency);
  const normRegency = regencyText && regencyText !== '-' ? normalizeCityText(regencyText) : '';

  const districtText = cleanText(district);
  if (districtText && districtText !== '-') {
    const districtIsCity = isCityLikeText(districtText);
    const normDistrictAsCity = districtIsCity ? normalizeCityText(districtText) : '';

    // Avoid duplicating district when it actually holds the same city/regency name
    const duplicatesRegency =
      districtIsCity && normRegency !== '' && normDistrictAsCity === normRegency;

    const cleanDistrict = districtText.replace(/^(kecamatan|kec\.?)\s+/i, '').trim();
    if (
      !duplicatesRegency &&
      cleanDistrict &&
      !containsNormalized(baseAddress, cleanDistrict)
    ) {
      if (districtIsCity) {
        parts.push(districtText);
      } else {
        const label = /^(kecamatan|kec\.?)\b/i.test(districtText)
          ? districtText
          : `Kec. ${districtText}`;
        parts.push(label);
      }
    }
  }

  if (
    regencyText &&
    regencyText !== '-' &&
    !containsNormalized(baseAddress, normRegency || regencyText)
  ) {
    parts.push(regencyText);
  }

  const postalText = cleanText(postalCode);
  if (postalText && postalText !== '-' && !containsNormalized(baseAddress, postalText)) {
    parts.push(postalText);
  }

  return parts.length > 0 ? parts.join(', ') : '-';
};
