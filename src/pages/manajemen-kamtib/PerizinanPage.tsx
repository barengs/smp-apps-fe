"use client";

import React from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import CustomBreadcrumb from '@/components/CustomBreadcrumb';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Save, Printer, Edit } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTranslation } from 'react-i18next';
import { useGetStudentsQuery, type Student } from '@/store/slices/studentApi';
import { useGetStudentLeavesQuery, type StudentLeave, useCreateStudentLeaveMutation } from '@/store/slices/studentLeaveApi';
import { useSubmitStudentLeaveReportMutation } from '@/store/slices/studentLeaveApi';
import { useGetLeaveTypesQuery } from '@/store/slices/leaveTypeApi';
import { useGetTahunAjaranQuery, useGetActiveTahunAjaranQuery } from '@/store/slices/tahunAjaranApi';
import { DataTable } from '@/components/DataTable';
import type { ColumnDef } from '@tanstack/react-table';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Combobox } from '@/components/ui/combobox';
import { Badge } from '@/components/ui/badge';
import * as toast from '@/utils/toast';
import { openLeavePermitPdf } from '@/components/LeavePermitPdf';
import { getFullStorageUrl } from '@/utils/pdfExport';
import { useNavigate } from 'react-router-dom';
import LeaveStatusUpdateDialog from '@/components/LeaveStatusUpdateDialog';
import { useGetStudentLeaveStatisticsQuery } from '@/store/slices/studentLeaveApi';
import LeaveStatsCard from '@/components/LeaveStatsCard';
import { useGetStudentCardSettingsQuery } from '@/store/slices/studentCardApi';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '@/store/slices/authSlice';

const IssuePermissionDialog: React.FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  students: Student[];
  kopSuratUrl?: string;
  onCreated?: () => void; // TAMBAH: callback setelah sukses kirim
}> = ({ open, onOpenChange, students, kopSuratUrl, onCreated }) => {
  const { t } = useTranslation();
  const { data: leaveTypes = [] } = useGetLeaveTypesQuery({ page: 1, per_page: 200 });
  const { data: years = [] } = useGetTahunAjaranQuery();
  const { data: activeYear } = useGetActiveTahunAjaranQuery();

  const [studentId, setStudentId] = React.useState<string>('');
  const [leaveTypeId, setLeaveTypeId] = React.useState<string>('');
  const [academicYearId, setAcademicYearId] = React.useState<string>('');
  const [startDate, setStartDate] = React.useState('');
  const [startTime, setStartTime] = React.useState('');
  const [endDate, setEndDate] = React.useState('');
  const [endTime, setEndTime] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [kelasDiniyah, setKelasDiniyah] = React.useState('');
  const [kelasMiq, setKelasMiq] = React.useState('');
  const [kelasAmmiyah, setKelasAmmiyah] = React.useState('');
  const [contactPerson, setContactPerson] = React.useState('');
  const [contactPhone, setContactPhone] = React.useState('');
  const [notes, setNotes] = React.useState('');

  React.useEffect(() => {
    if (activeYear?.id) setAcademicYearId(String(activeYear.id));
  }, [activeYear]);

  const reset = () => {
    setStudentId('');
    setLeaveTypeId('');
    setAcademicYearId('');
    setStartDate('');
    setStartTime('');
    setEndDate('');
    setEndTime('');
    setReason('');
    setKelasDiniyah('');
    setKelasMiq('');
    setKelasAmmiyah('');
    setContactPerson('');
    setContactPhone('');
    setNotes('');
  };

  // TAMBAH: mutation untuk create student leave
  const [createStudentLeave, { isLoading: isCreating }] = useCreateStudentLeaveMutation();

  const handleSave = async () => {
    if (!studentId || !leaveTypeId || !academicYearId || !startDate || !endDate) {
      toast.showError(t('permission.form.validationRequired'));
      return;
    }

    const startIso = new Date(`${startDate}T${startTime || '00:00'}:00+07:00`).toISOString();
    const endIso = new Date(`${endDate}T${endTime || '00:00'}:00+07:00`).toISOString();

    const notesObj = {
      kelasDiniyah,
      kelasMiq,
      kelasAmmiyah,
      startTime,
      endTime,
      notes,
    };

    const payload = {
      student_id: Number(studentId),
      leave_type_id: Number(leaveTypeId),
      academic_year_id: Number(academicYearId),
      start_date: startIso,
      end_date: endIso,
      reason,
      destination: '',
      contact_person: contactPerson,
      contact_phone: contactPhone,
      notes: JSON.stringify(notesObj),
    };

    // KIRIM KE BACKEND
    try {
      await createStudentLeave(payload).unwrap();
      toast.showSuccess(t('permission.form.issueSuccess'));
      reset();
      onOpenChange(false);
      onCreated?.();
    } catch (error: any) {
      console.error('Failed to create student leave:', error);
      const message = error.data?.message || t('common.error.unexpected');
      toast.showError(message);
    }
  };

  const handleSaveAndPrint = async () => {
    if (!studentId || !leaveTypeId || !academicYearId || !startDate || !endDate) {
      toast.showError(t('permission.form.validationRequired'));
      return;
    }

    const startIso = new Date(`${startDate}T${startTime || '00:00'}:00+07:00`).toISOString();
    const endIso = new Date(`${endDate}T${endTime || '00:00'}:00+07:00`).toISOString();

    const notesObj = {
      kelasDiniyah,
      kelasMiq,
      kelasAmmiyah,
      startTime,
      endTime,
      notes,
    };

    const payload = {
      student_id: Number(studentId),
      leave_type_id: Number(leaveTypeId),
      academic_year_id: Number(academicYearId),
      start_date: startIso,
      end_date: endIso,
      reason,
      destination: '',
      contact_person: contactPerson,
      contact_phone: contactPhone,
      notes: JSON.stringify(notesObj),
    };

    // KIRIM KE BACKEND, lalu print surat izin PDF
    try {
      const res = await createStudentLeave(payload).unwrap();
      const createdLeave = ((res as any)?.data ?? res) as StudentLeave | undefined;
      toast.showSuccess(t('permission.form.issueSuccess'));
      reset();
      onOpenChange(false);
      onCreated?.();
      if (createdLeave?.id) {
        await openLeavePermitPdf(createdLeave, kopSuratUrl);
      }
    } catch (error: any) {
      console.error('Failed to create student leave and print:', error);
      const message = error.data?.message || t('common.error.unexpected');
      toast.showError(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl md:max-w-2xl lg:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('permission.form.issue.title')}</DialogTitle>
          <DialogDescription>{t('permission.form.issue.desc')}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1">{t('permission.form.student')}</label>
            <Combobox
              options={students.map((s) => ({
                value: String(s.id),
                label: `${s.nis} — ${s.first_name}${s.last_name ? ' ' + s.last_name : ''}`,
              }))}
              value={studentId}
              onChange={(val) => setStudentId(String(val))}
              placeholder={t('permission.form.selectStudent')}
              isLoading={false /* gunakan loading dari parent */}
            />
          </div>

          <div>
            <label className="block text-sm mb-1">{t('sidebar.leaveType')}</label>
            <Select value={leaveTypeId} onValueChange={setLeaveTypeId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t('permission.form.permitType')} />
              </SelectTrigger>
              <SelectContent>
                {leaveTypes.map((lt) => (
                  <SelectItem key={lt.id} value={String(lt.id)}>
                    {lt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm mb-1">Tahun Ajaran</label>
            <Select value={academicYearId} onValueChange={setAcademicYearId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t('teachingHoursPage.selectAcademicYear')} />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y.id} value={String(y.id)}>
                    {y.year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm mb-1">{t('permission.form.startDate')}</label>
            <div className="flex gap-2">
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-2/3" />
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-1/3" />
            </div>
          </div>

          <div>
            <label className="block text-sm mb-1">Tanggal Selesai</label>
            <div className="flex gap-2">
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-2/3" />
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-1/3" />
            </div>
          </div>

          <div>
            <label className="block text-sm mb-1">Kelas Pend. Diniyah</label>
            <Input value={kelasDiniyah} onChange={(e) => setKelasDiniyah(e.target.value)} placeholder="Contoh: 1 Ula" />
          </div>

          <div>
            <label className="block text-sm mb-1">Kelas MIQ</label>
            <Input value={kelasMiq} onChange={(e) => setKelasMiq(e.target.value)} placeholder="Contoh: Jilid 4" />
          </div>

          <div>
            <label className="block text-sm mb-1">Kelas Pend. 'Ammiyah</label>
            <Input value={kelasAmmiyah} onChange={(e) => setKelasAmmiyah(e.target.value)} placeholder="Contoh: VII SMP" />
          </div>

          <div>
            <label className="block text-sm mb-1">Alasan Izin</label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Contoh: Mengunjungi keluarga" />
          </div>

          <div>
            <label className="block text-sm mb-1">Penjemput</label>
            <Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="Nama penjemput" />
          </div>
          
          <div>
            <label className="block text-sm mb-1">No. HP</label>
            <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="Contoh: 08123456789" />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm mb-1">{t('permission.form.notes')}</label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('permission.form.notesPlaceholder')} />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSave} className="gap-2" disabled={isCreating}>
            <Save className="h-4 w-4" />
            {t('actions.save')}
          </Button>
          <Button onClick={handleSaveAndPrint} variant="outline" className="gap-2" disabled={isCreating}>
            <Printer className="h-4 w-4" />
            Simpan dan Print
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const ReturnReportDialog: React.FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leaves: StudentLeave[];
  onSubmitted?: () => void;
}> = ({ open, onOpenChange, leaves, onSubmitted }) => {
  const { t } = useTranslation();
  const currentUser = useSelector(selectCurrentUser);
  const openLeaves = leaves.filter((l) => !l.actual_return_date);

  const [selectedLeaveId, setSelectedLeaveId] = React.useState<string>('');
  // UPDATED: Field sesuai kebutuhan backend
  const [reportDate, setReportDate] = React.useState('');
  const [reportTime, setReportTime] = React.useState('');
  const [reportNotes, setReportNotes] = React.useState('');
  const [condition, setCondition] = React.useState<'sehat' | 'sakit' | 'lainnya'>('sehat');
  const [reportedTo, setReportedTo] = React.useState<string>(''); // id petugas

  React.useEffect(() => {
    if (open) {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      setReportDate(`${year}-${month}-${day}`);
      
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      setReportTime(`${hours}:${minutes}`);

      if (currentUser?.id) {
        setReportedTo(String(currentUser.id));
      }
    }
  }, [open, currentUser]);

  // UPDATED: gunakan hook langsung dari import
  const [submitReport, { isLoading: isSubmitting }] = useSubmitStudentLeaveReportMutation();

  // GANTI: Normalisasi waktu ke format HH:mm (tanpa detik)
  const normalizeTimeToHM = (raw?: string): string => {
    const src = String(raw || '').trim();
    // Cocokkan HH:mm atau H:mm (dengan opsional :ss)
    const m = src.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
    if (m) {
      const hh = String(m[1]).padStart(2, '0');
      const mm = m[2];
      return `${hh}:${mm}`;
    }
    // Fallback: jika hanya HH atau HH:MM tidak valid, paksa ke HH:mm
    const parts = src.split(':');
    const hh = String(Number(parts[0] || 0)).padStart(2, '0');
    const mm = String(Number(parts[1] || 0)).padStart(2, '0');
    return `${hh}:${mm}`;
  };

  const reset = () => {
    setSelectedLeaveId('');
    setReportDate('');
    setReportTime('');
    setReportNotes('');
    setCondition('sehat');
    setReportedTo('');
  };

  const handleSave = async () => {
    if (!selectedLeaveId || !reportDate || !reportTime || !reportedTo) {
      toast.showError(t('permission.form.validationRequired'));
      return;
    }
    const idNum = Number(selectedLeaveId);
    const payload = {
      report_date: new Date(`${reportDate}T00:00:00Z`).toISOString(),
      // UPDATED: kirim hanya HH:mm
      report_time: normalizeTimeToHM(reportTime),
      report_notes: reportNotes || undefined,
      condition,
      reported_to: Number(reportedTo),
    };

    const loadingId = toast.showLoading('Mengirim pelaporan...');
    try {
      await submitReport({ id: idNum, data: payload }).unwrap();
      toast.showSuccess('Pelaporan pengembalian izin berhasil dikirim.');
      onOpenChange(false);
      onSubmitted?.();
      reset();
    } catch (error: any) {
      console.error('Failed to submit return report:', error);
      const message = error.data?.message || 'Gagal mengirim pelaporan pengembalian.';
      toast.showError(message);
    } finally {
      toast.dismissToast(loadingId);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('permission.form.return.title')}</DialogTitle>
          <DialogDescription>{t('permission.form.return.desc')}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm mb-1">{t('permission.form.permitId')}</label>
            <Combobox
              options={openLeaves.map((l) => ({
                value: String(l.id),
                label: `${l.id} — ${l.student.nis} — ${l.student.name} — ${l.leave_type?.name} — ${l.start_date.split('T')[0]}`,
              }))}
              value={selectedLeaveId}
              onChange={(val) => setSelectedLeaveId(String(val))}
              placeholder={t('permission.form.permitIdPlaceholder')}
              allowCustomValue={true}
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Tanggal Laporan</label>
            <Input type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm mb-1">Waktu Laporan</label>
            <Input type="time" value={reportTime} onChange={(e) => setReportTime(e.target.value)} />
          </div>

          <div>
            <label className="block text-sm mb-1">Kondisi</label>
            <Select value={condition} onValueChange={(v) => setCondition(v as any)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pilih kondisi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sehat">Sehat</SelectItem>
                <SelectItem value="sakit">Sakit</SelectItem>
                <SelectItem value="lainnya">Lainnya</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-sm mb-1">Dilaporkan kepada (ID)</label>
            <Input
              type="number"
              value={reportedTo}
              onChange={(e) => setReportedTo(e.target.value)}
              placeholder="Masukkan ID petugas"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm mb-1">Catatan Laporan</label>
            <Input
              value={reportNotes}
              onChange={(e) => setReportNotes(e.target.value)}
              placeholder="Catatan tambahan (opsional)"
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSave} disabled={isSubmitting}>{isSubmitting ? 'Menyimpan...' : t('actions.save')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const PerizinanPage: React.FC = () => {
  const { t } = useTranslation();
  const { data: students = [], isFetching: isFetchingStudents } = useGetStudentsQuery({ page: 1, per_page: 10000 });
  const { data: leaves = [], isFetching: isFetchingLeaves, refetch: refetchLeaves } = useGetStudentLeavesQuery({ page: 1, per_page: 200 });
  const { data: settingsResponse } = useGetStudentCardSettingsQuery();
  const settings = settingsResponse?.data;
  const kopSuratUrl = getFullStorageUrl(settings?.kop_surat);
  
  const navigate = useNavigate();
  const { data: leaveStats, isLoading: isLoadingLeaveStats } = useGetStudentLeaveStatisticsQuery();

  const [issueOpen, setIssueOpen] = React.useState(false);
  const [returnOpen, setReturnOpen] = React.useState(false);
  // NEW: state untuk dialog ubah status
  const [statusOpen, setStatusOpen] = React.useState(false);
  const [selectedForStatus, setSelectedForStatus] = React.useState<StudentLeave | null>(null);

  const columns: ColumnDef<StudentLeave>[] = [
    { header: 'NIS', id: 'nis', accessorFn: (row) => row.student?.nis ?? '-' },
    { header: 'Nama', id: 'name', accessorFn: (row) => row.student?.name ?? '-' },
    // NEW: Kolom Nomor (leave_number)
    {
      header: 'Nomor',
      accessorKey: 'leave_number',
      cell: ({ row }) => {
        const num = row.original.leave_number;
        return <span>{num != null && String(num).trim() !== '' ? String(num) : '-'}</span>;
      },
    },
    { header: 'Jenis Izin', id: 'leave_type', accessorFn: (row) => row.leave_type?.name ?? '-' },
    { header: 'Mulai', id: 'start', accessorFn: (row) => row.start_date },
    { header: 'Kembali (perkiraan)', id: 'expected_return', accessorFn: (row) => row.expected_return_date || '-' },
    {
      header: 'Status',
      id: 'status',
      cell: ({ row }) => {
        const statusRaw = (row.original.status || '').toLowerCase();
        const statusVariant =
          statusRaw === 'approved' || statusRaw === 'returned' || statusRaw === 'completed'
            ? 'success'
            : statusRaw === 'pending' || statusRaw === 'requested' || statusRaw === 'in_progress'
              ? 'warning'
              : statusRaw === 'rejected' || statusRaw === 'cancelled' || statusRaw === 'overdue'
                ? 'destructive'
                : 'secondary';
        const STATUS_LABELS: Record<string, string> = {
          pending: 'Ditunda',
          requested: 'Diajukan',
          approved: 'Disetujui',
          rejected: 'Ditolak',
          cancelled: 'Dibatalkan',
          canceled: 'Dibatalkan',
          completed: 'Selesai',
          returned: 'Sudah Kembali',
          active: 'Aktif',
          in_progress: 'Berlangsung',
          overdue: 'Terlambat',
        };
        const label =
          STATUS_LABELS[statusRaw] ??
          (statusRaw
            ? statusRaw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
            : '-');
        return (
          <Badge
            variant={statusVariant as any}
            className="cursor-pointer select-none"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedForStatus(row.original);
              setStatusOpen(true);
            }}
            title="Klik untuk ubah status"
          >
            {label}
          </Badge>
        );
      },
    },
    { header: 'Pengembalian', id: 'return', accessorFn: (row) => row.actual_return_date || '-' },
    {
      header: 'Aksi',
      id: 'actions',
      cell: ({ row }) => {
        const leave = row.original;
        return (
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="ghost"
              aria-label="Print izin"
              onClick={(e) => {
                e.stopPropagation();
                openLeavePermitPdf(leave, kopSuratUrl);
              }}
              title="Print"
            >
              <Printer className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Edit izin"
              onClick={(e) => {
                e.stopPropagation();
                console.log('Edit leave', leave.id);
              }}
              title="Edit"
            >
              <Edit className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  const leftActions = (
    <div className="flex items-center gap-2">
      <Button onClick={() => setIssueOpen(true)} size="sm">
        {t('permission.tabs.issue')}
      </Button>
      <Button onClick={() => setReturnOpen(true)} variant="outline" size="sm">
        {t('permission.tabs.return')}
      </Button>
    </div>
  );

  return (
    <DashboardLayout title={t('sidebar.permission')} role="administrasi">
      <div className="container mx-auto pt-2 pb-4 px-4">
        <CustomBreadcrumb
          items={[
            { label: t('sidebar.securityManagement'), href: '/dashboard/manajemen-kamtib/pelanggaran' },
            { label: t('sidebar.permission') },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>{t('permissionPage.title')}</CardTitle>
                <CardDescription>{t('permissionPage.description')}</CardDescription>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={columns}
                  data={leaves}
                  isLoading={isFetchingLeaves}
                  exportFileName="data-perizinan"
                  exportTitle="Data Perizinan Santri"
                  leftActions={leftActions}
                  onRowClick={(row) => navigate(`/dashboard/manajemen-kamtib/perizinan/${(row as StudentLeave).id}`)}
                />
              </CardContent>
            </Card>
          </div>

          <div>
            <LeaveStatsCard stats={leaveStats} isLoading={isLoadingLeaveStats} />
          </div>
        </div>

        <IssuePermissionDialog
          open={issueOpen}
          onOpenChange={setIssueOpen}
          students={students}
          kopSuratUrl={kopSuratUrl}
          onCreated={() => refetchLeaves()}
        />
        <ReturnReportDialog
          open={returnOpen}
          onOpenChange={setReturnOpen}
          leaves={leaves}
          onSubmitted={() => refetchLeaves()}
        />
        {/* NEW: Modal ubah status */}
        <LeaveStatusUpdateDialog
          open={statusOpen}
          onOpenChange={setStatusOpen}
          leaveId={selectedForStatus?.id ?? null}
          currentStatus={selectedForStatus?.status}
          onUpdated={() => refetchLeaves()}
        />
      </div>
    </DashboardLayout>
  );
};

export default PerizinanPage;