import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image, pdf } from '@react-pdf/renderer';
import type { Parent, Student as ParentStudent } from '@/store/slices/parentApi';
import type { Student as DetailStudent } from '@/store/slices/studentApi';
import { imageUrlToBase64, resolveKopSuratBase64 } from '@/utils/pdfExport';

export interface SantriPdfItem {
  id?: number;
  photo?: string | null;
  fullName: string;
  nis: string;
  nik: string;
  address: string;
  hostelAndRoom: string;
}

export interface WaliPdfInfo {
  fullName: string;
  address: string;
  nik: string;
  kk: string;
  phone: string;
}

export interface SantriWaliPdfData {
  wali: WaliPdfInfo;
  students: SantriPdfItem[];
}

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

/**
 * Formats a complete address without duplicating village/district/regency names
 * that are already present inside the main address text.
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
  if (villageText && villageText !== '-' && !containsNormalized(baseAddress, villageText)) {
    const label = /^(desa|ds\.?|kelurahan|kel\.?)\b/i.test(villageText)
      ? villageText
      : `Desa ${villageText}`;
    parts.push(label);
  }

  const districtText = cleanText(district);
  if (districtText && districtText !== '-' && !containsNormalized(baseAddress, districtText)) {
    const label = /^(kecamatan|kec\.?)\b/i.test(districtText)
      ? districtText
      : `Kec. ${districtText}`;
    parts.push(label);
  }

  const regencyText = cleanText(regency);
  if (regencyText && regencyText !== '-' && !containsNormalized(baseAddress, regencyText)) {
    parts.push(regencyText);
  }

  const postalText = cleanText(postalCode);
  if (postalText && postalText !== '-' && !containsNormalized(baseAddress, postalText)) {
    parts.push(postalText);
  }

  return parts.length > 0 ? parts.join(', ') : '-';
};

/**
 * Formats hostel and active room name consistently.
 */
export const formatHostelAndRoom = (student: {
  hostel?: { name?: string | null } | null;
  current_room?: { hostel_name?: string | null; room_name?: string | null } | null;
}): string => {
  const hostelName = cleanText(student.current_room?.hostel_name || student.hostel?.name);
  const roomName = cleanText(student.current_room?.room_name);

  if (hostelName && roomName) {
    return `${hostelName} — ${roomName}`;
  }
  if (hostelName) {
    return `${hostelName} (Kamar belum diatur)`;
  }
  if (roomName) {
    return roomName;
  }
  return 'Belum diatur';
};

type AnyStudentLike = Partial<DetailStudent> & Partial<ParentStudent>;

const mapStudentToPdfItem = (student: AnyStudentLike): SantriPdfItem => {
  const fullName = `${cleanText(student.first_name)} ${cleanText(student.last_name)}`.trim() || '-';
  const address = formatFullAddress({
    address: student.address,
    village: student.village,
    district: student.district,
    regency: (student as DetailStudent).regency || (student as DetailStudent).city || null,
    postalCode: student.postal_code,
  });

  return {
    id: student.id,
    photo: student.photo || null,
    fullName,
    nis: cleanText(student.nis) || '-',
    nik: cleanText(student.nik) || '-',
    address,
    hostelAndRoom: formatHostelAndRoom(student),
  };
};

export const buildSantriWaliPdfDataFromParent = (
  parentData: Parent,
  fallbackStudent?: DetailStudent | null
): SantriWaliPdfData => {
  const profile = parentData.parent || ({} as Parent['parent']);
  const waliName =
    `${cleanText(profile.first_name)} ${cleanText(profile.last_name)}`.trim() ||
    cleanText(parentData.name) ||
    '-';

  const rawWaliAddress = cleanText(profile.domicile_address) || cleanText(profile.card_address);
  const waliAddress = formatFullAddress({
    address: rawWaliAddress,
    village: profile.village,
    district: profile.district,
    regency: profile.regency,
  });

  const rawStudents: AnyStudentLike[] = Array.isArray(parentData.students)
    ? [...parentData.students]
    : Array.isArray((parentData as unknown as { student?: AnyStudentLike[] }).student)
      ? [...((parentData as unknown as { student?: AnyStudentLike[] }).student || [])]
      : [];

  // Ensure clicked student is included and deduplicated by id
  const byKey = new Map<string, AnyStudentLike>();
  for (const s of rawStudents) {
    const key = s.id != null ? `id_${s.id}` : `nis_${cleanText(s.nis)}`;
    byKey.set(key, s);
  }
  if (fallbackStudent) {
    const key = fallbackStudent.id != null ? `id_${fallbackStudent.id}` : `nis_${cleanText(fallbackStudent.nis)}`;
    if (!byKey.has(key)) {
      byKey.set(key, fallbackStudent);
    } else {
      // Merge to preserve any richer fields from detail fetch
      byKey.set(key, { ...byKey.get(key), ...fallbackStudent });
    }
  }

  const students = Array.from(byKey.values())
    .sort((a, b) => {
      const nameA = `${cleanText(a.first_name)} ${cleanText(a.last_name)}`.trim().toLowerCase();
      const nameB = `${cleanText(b.first_name)} ${cleanText(b.last_name)}`.trim().toLowerCase();
      if (nameA < nameB) return -1;
      if (nameA > nameB) return 1;
      return (a.id || 0) - (b.id || 0);
    })
    .map(mapStudentToPdfItem);

  const fallbackKk = cleanText(fallbackStudent?.kk);

  return {
    wali: {
      fullName: waliName,
      address: waliAddress,
      nik: cleanText(profile.nik) || '-',
      kk: cleanText(profile.kk) || fallbackKk || '-',
      phone: cleanText(profile.phone) || '-',
    },
    students,
  };
};

export const buildSantriWaliPdfDataFromStudent = (student: DetailStudent): SantriWaliPdfData => {
  const rawParents = student.parents;
  const parentObj = Array.isArray(rawParents) ? rawParents[0] : rawParents;

  const waliName = parentObj
    ? `${cleanText(parentObj.first_name)} ${cleanText(parentObj.last_name)}`.trim() || '-'
    : '-';

  const waliAddress = parentObj
    ? formatFullAddress({
        address: cleanText(parentObj.domicile_address) || cleanText(parentObj.card_address),
        village: parentObj.village,
        district: parentObj.district,
        regency: parentObj.regency,
      })
    : '-';

  return {
    wali: {
      fullName: waliName,
      address: waliAddress,
      nik: cleanText(parentObj?.nik) || cleanText(student.parent_id) || '-',
      kk: cleanText(parentObj?.kk) || cleanText(student.kk) || '-',
      phone: cleanText(parentObj?.phone) || '-',
    },
    students: [mapStudentToPdfItem(student)],
  };
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 28,
    paddingBottom: 48,
    paddingHorizontal: 36,
    fontFamily: 'Helvetica',
    fontSize: 9.5,
    lineHeight: 1.4,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  kopContainer: {
    marginBottom: 8,
    alignItems: 'center',
  },
  kopImage: {
    width: '100%',
    maxHeight: 100,
    objectFit: 'contain',
  },
  fallbackHeader: {
    textAlign: 'center',
    marginBottom: 6,
  },
  fallbackTitle: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    color: '#0f172a',
  },
  divider: {
    borderBottomWidth: 2,
    borderBottomColor: '#0f172a',
    marginTop: 4,
    marginBottom: 14,
  },
  docTitleWrap: {
    textAlign: 'center',
    marginBottom: 16,
  },
  docTitle: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    textDecoration: 'underline',
    letterSpacing: 0.4,
  },
  section: {
    marginBottom: 14,
  },
  sectionHeader: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderBottomWidth: 0,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    color: '#0f172a',
  },
  waliCard: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  studentCard: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    padding: 12,
    marginBottom: 10,
    backgroundColor: '#ffffff',
  },
  studentBadge: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    backgroundColor: '#e2e8f0',
    paddingVertical: 2,
    paddingHorizontal: 7,
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  photoBox: {
    width: 82,
    height: 108,
    borderWidth: 1,
    borderColor: '#94a3b8',
    backgroundColor: '#f8fafc',
    marginRight: 14,
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photo: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  photoPlaceholder: {
    fontSize: 8,
    color: '#64748b',
    textAlign: 'center',
  },
  studentInfo: {
    flex: 1,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 4,
    alignItems: 'flex-start',
  },
  detailLabel: {
    width: 112,
    fontFamily: 'Helvetica-Bold',
    color: '#334155',
  },
  detailSeparator: {
    width: 10,
    textAlign: 'center',
    fontFamily: 'Helvetica-Bold',
    color: '#334155',
  },
  detailValue: {
    flex: 1,
    color: '#0f172a',
  },
  emptyStudentsBox: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    padding: 16,
    textAlign: 'center',
    color: '#64748b',
    fontSize: 9,
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 36,
    right: 36,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 7.5,
    color: '#64748b',
  },
});

const DetailLine: React.FC<{ label: string; value: string; boldValue?: boolean }> = ({
  label,
  value,
  boldValue = false,
}) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailSeparator}>:</Text>
    <Text style={boldValue ? [styles.detailValue, { fontFamily: 'Helvetica-Bold' }] : styles.detailValue}>
      {value || '-'}
    </Text>
  </View>
);

export interface SantriWaliPdfDocumentProps {
  data: SantriWaliPdfData;
  kopSuratUrl?: string;
  studentPhotos?: Array<string | undefined>;
}

export const SantriWaliPdfDocument: React.FC<SantriWaliPdfDocumentProps> = ({
  data,
  kopSuratUrl,
  studentPhotos = [],
}) => {
  const { wali, students } = data;
  const studentSectionTitle =
    students.length > 1
      ? `DATA SANTRI (${students.length} BERSAUDARA)`
      : 'DATA SANTRI';

  const printTimestamp = new Date().toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Document title={`Data Santri dan Wali - ${wali.fullName}`}>
      <Page size="A4" style={styles.page}>
        {/* Kop Surat */}
        <View style={styles.kopContainer}>
          {kopSuratUrl ? (
            <Image src={kopSuratUrl} style={styles.kopImage} />
          ) : (
            <View style={styles.fallbackHeader}>
              <Text style={styles.fallbackTitle}>PONDOK PESANTREN MIFTAHUL ULUM PANYEPPEN</Text>
            </View>
          )}
        </View>
        <View style={styles.divider} />

        {/* Judul Dokumen */}
        <View style={styles.docTitleWrap}>
          <Text style={styles.docTitle}>DATA SANTRI DAN WALI SANTRI</Text>
        </View>

        {/* Data Wali */}
        <View style={styles.section} wrap={false}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>DATA WALI</Text>
          </View>
          <View style={styles.waliCard}>
            <DetailLine label="Nama Wali" value={wali.fullName} boldValue />
            <DetailLine label="Alamat Lengkap" value={wali.address} />
            <DetailLine label="NIK Wali" value={wali.nik} />
            <DetailLine label="KK" value={wali.kk} />
            <DetailLine label="No Hp Aktif" value={wali.phone} />
          </View>
        </View>

        {/* Data Santri */}
        <View style={styles.section}>
          <View style={[styles.sectionHeader, { borderBottomWidth: 1, marginBottom: students.length > 0 ? 8 : 0 }]}>
            <Text style={styles.sectionTitle}>{studentSectionTitle}</Text>
          </View>

          {students.length === 0 ? (
            <View style={[styles.emptyStudentsBox, { borderTopWidth: 0 }]}>
              <Text>Belum ada data santri terkait dengan wali ini.</Text>
            </View>
          ) : (
            students.map((student, index) => {
              const photoSrc = studentPhotos[index];
              return (
                <View key={student.id ?? `${student.nis}_${index}`} style={styles.studentCard} wrap={false}>
                  {students.length > 1 && (
                    <Text style={styles.studentBadge}>Santri {index + 1}</Text>
                  )}
                  <View style={styles.studentRow}>
                    <View style={styles.photoBox}>
                      {photoSrc ? (
                        <Image src={photoSrc} style={styles.photo} />
                      ) : (
                        <Text style={styles.photoPlaceholder}>Foto Santri</Text>
                      )}
                    </View>
                    <View style={styles.studentInfo}>
                      <DetailLine label="Nama Santri" value={student.fullName} boldValue />
                      <DetailLine label="NIS" value={student.nis} />
                      <DetailLine label="NIK Santri" value={student.nik} />
                      <DetailLine label="Alamat Lengkap" value={student.address} />
                      <DetailLine label="Asrama dan Kamar" value={student.hostelAndRoom} />
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text>Dicetak pada {printTimestamp} WIB</Text>
          <Text render={({ pageNumber, totalPages }) => `Halaman ${pageNumber} dari ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
};

const toFileSlug = (text: string): string => {
  const cleaned = (text || '')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'Export';
};

export async function openSantriWaliPdf(data: SantriWaliPdfData): Promise<void> {
  const [kopBase64, studentPhotos] = await Promise.all([
    resolveKopSuratBase64(),
    Promise.all(
      data.students.map((s) => (s.photo ? imageUrlToBase64(s.photo) : Promise.resolve(undefined)))
    ),
  ]);

  const blob = await pdf(
    <SantriWaliPdfDocument
      data={data}
      kopSuratUrl={kopBase64}
      studentPhotos={studentPhotos}
    />
  ).toBlob();

  const url = URL.createObjectURL(blob);
  const fileSlug = toFileSlug(
    data.wali.fullName !== '-' ? data.wali.fullName : data.students[0]?.fullName || 'Data'
  );
  const filename = `Data_Santri_Wali_${fileSlug}.pdf`;

  const win = window.open(url, '_blank');
  if (!win) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}
