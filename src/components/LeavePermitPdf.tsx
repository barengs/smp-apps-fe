"use client";

import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import type { StudentLeave } from '@/store/slices/studentLeaveApi';
import { Image } from '@react-pdf/renderer';
// ADD: static import for pdf and qrcode to avoid dynamic chunk fetch 404 errors
import { pdf } from '@react-pdf/renderer';
import QRCode from 'qrcode';
import { resolveKopSuratBase64 } from '@/utils/pdfExport';

const styles = StyleSheet.create({
  page: {
    paddingTop: 22,
    paddingBottom: 24,
    paddingHorizontal: 45,
    fontSize: 10,
    lineHeight: 1.38,
    fontFamily: 'Helvetica',
  },
  kopContainer: {
    marginBottom: 8,
    alignItems: 'center',
  },
  kopImage: {
    width: '100%',
    maxHeight: 105,
    objectFit: 'contain',
  },
  titleContainer: {
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 10,
  },
  title: {
    fontSize: 12,
    fontWeight: 'bold',
    textDecoration: 'underline',
  },
  nomor: {
    fontSize: 10,
    marginTop: 2,
  },
  formContainer: {
    marginTop: 4,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 3.5,
  },
  label: {
    width: 140,
  },
  separator: {
    width: 15,
    textAlign: 'center',
  },
  value: {
    flex: 1,
  },
  signatureSection: {
    marginTop: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  signatureBox: {
    width: '30%',
    alignItems: 'center',
  },
  dateLocation: {
    textAlign: 'right',
    marginTop: 4,
    marginBottom: 16,
  },
  signatureName: {
    marginTop: 42,
    textDecoration: 'underline',
  },
  keteranganBox: {
    marginTop: 20,
  },
  keteranganTitle: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  keteranganItem: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  bullet: {
    width: 15,
  },
  keteranganText: {
    flex: 1,
  },
  keteranganRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  qrImage: {
    width: 72,
    height: 72,
    marginLeft: 10,
  },
  footer: {
    marginTop: 12,
    fontSize: 8,
    color: '#6b7280',
    textAlign: 'center',
  },
});

const getDayName = (dateString?: string) => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return days[d.getDay()];
};

const formatDate = (dateString?: string) => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

export const LeavePermitDocument: React.FC<{ leave: StudentLeave; qrDataUrl?: string; kopSuratUrl?: string }> = ({ leave, qrDataUrl, kopSuratUrl }) => {
  
  // Parse notes JSON
  let kelasDiniyah = '-';
  let kelasMiq = '-';
  let kelasAmmiyah = '-';
  let startTime = '-';
  let endTime = '-';
  
  if (leave.notes && leave.notes.startsWith('{')) {
    try {
      const parsed = JSON.parse(leave.notes);
      kelasDiniyah = parsed.kelasDiniyah || '-';
      kelasMiq = parsed.kelasMiq || '-';
      kelasAmmiyah = parsed.kelasAmmiyah || '-';
      startTime = parsed.startTime || '-';
      endTime = parsed.endTime || '-';
    } catch (e) {
      // Ignore
    }
  }

  const formatTetala = () => {
    const place = leave.student?.born_in?.trim();
    const date = leave.student?.born_at ? formatDate(leave.student.born_at) : '';
    if (place && date && date !== '-') return `${place}, ${date}`;
    if (place) return place;
    if (date && date !== '-') return date;
    return '-';
  };

  const fullAddress = [
    leave.student?.address,
    leave.student?.village,
    leave.student?.district,
  ]
    .filter(Boolean)
    .join(', ');

  const hostelInfo = leave.student?.hostel?.name
    ? leave.student?.room?.name
      ? `${leave.student.hostel.name} (${leave.student.room.name})`
      : leave.student.hostel.name
    : leave.student?.room?.name || '-';

  const parentName =
    leave.student?.parents?.name ||
    [leave.student?.parents?.first_name, leave.student?.parents?.last_name]
      .filter(Boolean)
      .join(' ')
      .trim() ||
    '-';

  // Helper render row
  const FormRow = ({ label, value }: { label: string, value: string | undefined }) => (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.separator}>:</Text>
      <Text style={styles.value}>{value || '-'}</Text>
    </View>
  );

  return (
    <Document>
      <Page size={[612, 935.43]} style={styles.page}>
        {kopSuratUrl && (
          <View style={styles.kopContainer}>
            <Image src={kopSuratUrl} style={styles.kopImage} />
          </View>
        )}

        <View style={styles.titleContainer}>
          <Text style={styles.title}>SURAT PERMOHONAN IZIN PULANG</Text>
          <Text style={styles.nomor}>Nomor: {leave.leave_number || '..... C/KI.PPMUP /....../144...'}</Text>
        </View>

        <View style={styles.formContainer}>
          <FormRow label="Nama" value={leave.student?.name} />
          <FormRow label="NIS" value={leave.student?.nis} />
          <FormRow label="Te. Ta. La." value={formatTetala()} />
          <FormRow label="Alamat" value={fullAddress || '-'} />
          <FormRow label="Asrama" value={hostelInfo} />
          <FormRow label="Kelas Pend. Diniyah" value={kelasDiniyah} />
          <FormRow label="Kelas MIQ" value={kelasMiq} />
          <FormRow label="Kelas Pend. 'Ammiyah" value={kelasAmmiyah} />
          <FormRow label="Wali/Orang Tua" value={parentName} />
          <FormRow label="Penjemput" value={leave.contact_person} />
          <FormRow label="No. HP" value={leave.contact_phone} />
          <FormRow label="Alasan Izin" value={leave.reason} />
          <FormRow label="Lama Izin" value={`${leave.duration_days || '-'} Hari`} />
          <View style={styles.row}>
            <Text style={styles.label}>Dari hari</Text>
            <Text style={styles.separator}>:</Text>
            <Text style={styles.value}>{getDayName(leave.start_date)}     Tanggal: {formatDate(leave.start_date)}     Jam: {startTime} WIB</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Sampai hari</Text>
            <Text style={styles.separator}>:</Text>
            <Text style={styles.value}>{getDayName(leave.end_date)}     Tanggal: {formatDate(leave.end_date)}     Jam: {endTime} WIB</Text>
          </View>
        </View>

        <View style={styles.dateLocation}>
          <Text>Panyeppen, ........................ 202...</Text>
          <Text>........................ 144...</Text>
        </View>

        <View style={styles.signatureSection}>
          <View style={styles.signatureBox}>
            <Text>Keamanan Daerah</Text>
            <Text style={styles.signatureName}>(........................................)</Text>
          </View>
          <View style={styles.signatureBox}>
            <Text>Kepala Daerah</Text>
            <Text style={styles.signatureName}>(........................................)</Text>
          </View>
          <View style={styles.signatureBox}>
            <Text>Wali Kelas</Text>
            <Text style={styles.signatureName}>(........................................)</Text>
          </View>
        </View>

        <View style={styles.keteranganBox}>
          <Text style={styles.keteranganTitle}>Keterangan:</Text>
          <View style={styles.keteranganRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.keteranganItem}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.keteranganText}>Santri harus menyelesaikan seluruh tanda tangan kepada pihak yang sudah ditentukan</Text>
              </View>
              <View style={styles.keteranganItem}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.keteranganText}>Santri harus menyetorkan kembali surat izin pulang kepada kepala daerahnya masing-masing</Text>
              </View>
              <View style={styles.keteranganItem}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.keteranganText}>Santri wajib melapor kepada kepala daerahnya masing-masing setelah Kembali</Text>
              </View>
            </View>
            {qrDataUrl && (
              <View style={{ alignItems: 'center' }}>
                <Image src={qrDataUrl} style={styles.qrImage} />
                <Text style={{ fontSize: 7, marginTop: 3, textAlign: 'center' }}>{leave.leave_number || ''}</Text>
              </View>
            )}
          </View>
        </View>
        
        <Text style={styles.footer}>
          Dicetak pada {new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} • Dokumen ini sah tanpa tanda tangan basah jika terverifikasi sistem
        </Text>
      </Page>
    </Document>
  );
};

export async function openLeavePermitPdf(leave: StudentLeave, kopSuratUrl?: string) {
  // Generate QR
  let qrDataUrl: string | undefined;
  const rawNumber = leave.leave_number != null ? String(leave.leave_number) : '';
  const content = rawNumber.trim();
  if (content) {
    qrDataUrl = await QRCode.toDataURL(content, {
      errorCorrectionLevel: 'H',
      margin: 0,
      scale: 4,
    });
  }

  // Muat & konversi Kop Surat dari pengaturan (via image-proxy agar bebas CORS & WebP -> PNG)
  const kopBase64 = await resolveKopSuratBase64(kopSuratUrl);

  const blob = await pdf(<LeavePermitDocument leave={leave} qrDataUrl={qrDataUrl} kopSuratUrl={kopBase64} />).toBlob();
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (!win) {
    const a = document.createElement('a');
    a.href = url;
    a.download = `kartu-izin-${leave.student?.nis || leave.id}.pdf`;
    a.click();
  }
}