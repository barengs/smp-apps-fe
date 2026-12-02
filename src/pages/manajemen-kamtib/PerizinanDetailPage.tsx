"use client";

import React from "react";
import DashboardLayout from "@/layouts/DashboardLayout";
import CustomBreadcrumb from "@/components/CustomBreadcrumb";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableHead, TableRow, TableBody, TableCell } from "@/components/ui/table";
import { useParams, Link } from "react-router-dom";
import { useGetStudentLeaveByIdQuery, type StudentLeave } from "@/store/slices/studentLeaveApi";
import { useGetStudentCardSettingsQuery } from "@/store/slices/studentCardApi";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Printer } from "lucide-react";
import { openLeavePermitPdf } from "@/components/LeavePermitPdf";
import { getFullStorageUrl } from "@/utils/pdfExport";
import LeaveStatusUpdateDialog from "@/components/LeaveStatusUpdateDialog";
import { CheckCircle } from "lucide-react";
import LeaveActivityTimeline from "@/components/LeaveActivityTimeline";

const formatDate = (iso?: string) => {
  if (!iso) return "-";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleString("id-ID");
};

const toYesNo = (v?: boolean) => (v ? "Ya" : "Tidak");

const statusVariant = (status?: string): "success" | "warning" | "destructive" | "secondary" | "outline" | "default" => {
  const s = String(status || "").toLowerCase();
  if (s === "approved" || s === "returned" || s === "completed") return "success";
  if (s === "pending" || s === "requested" || s === "in_progress") return "warning";
  if (s === "rejected" || s === "cancelled" || s === "overdue") return "destructive";
  return "secondary";
};

const PerizinanDetailPage: React.FC = () => {
  const { id } = useParams();
  const leaveId = Number(id);
  const { data: leave, refetch } = useGetStudentLeaveByIdQuery(leaveId, { skip: isNaN(leaveId) });
  const { data: settingsResponse } = useGetStudentCardSettingsQuery();
  const settings = settingsResponse?.data;
  const kopSuratUrl = getFullStorageUrl(settings?.kop_surat);

  const [statusOpen, setStatusOpen] = React.useState(false);

  const renderNotes = (rawNotes?: string | null): React.ReactNode => {
    if (!rawNotes || rawNotes.trim() === "") return "-";
    if (rawNotes.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(rawNotes) as {
          kelasDiniyah?: string;
          kelasMiq?: string;
          kelasAmmiyah?: string;
          startTime?: string;
          endTime?: string;
          notes?: string;
        };
        const items: Array<{ label: string; value: string }> = [];
        if (parsed.kelasDiniyah) items.push({ label: "Kelas Diniyah", value: parsed.kelasDiniyah });
        if (parsed.kelasMiq) items.push({ label: "Kelas MIQ", value: parsed.kelasMiq });
        if (parsed.kelasAmmiyah) items.push({ label: "Kelas 'Ammiyah", value: parsed.kelasAmmiyah });
        if (parsed.startTime || parsed.endTime) {
          items.push({
            label: "Jam Izin",
            value: `${parsed.startTime || "-"} s/d ${parsed.endTime || "-"} WIB`,
          });
        }
        if (parsed.notes && parsed.notes.trim() !== "") {
          items.push({ label: "Keterangan", value: parsed.notes });
        }
        if (items.length === 0) return "-";
        return (
          <div className="space-y-1">
            {items.map((item) => (
              <div key={item.label} className="text-xs">
                <span className="text-muted-foreground">{item.label}: </span>
                <span className="font-medium">{item.value}</span>
              </div>
            ))}
          </div>
        );
      } catch {
        return rawNotes;
      }
    }
    return rawNotes;
  };

  const rows: Array<{ label: string; value: React.ReactNode }> = [
    { label: "Nomor Izin", value: leave?.leave_number != null && String(leave.leave_number).trim() !== "" ? String(leave.leave_number) : "-" },
    { label: "Nama Santri", value: leave?.student?.name ?? "-" },
    { label: "NIS", value: leave?.student?.nis ?? "-" },
    { label: "Tahun Ajaran", value: leave?.academic_year?.name ?? "-" },
    { label: "Jenis Izin", value: leave?.leave_type?.name ?? "-" },
    { label: "Tanggal Mulai", value: formatDate(leave?.start_date) },
    { label: "Tanggal Selesai", value: formatDate(leave?.end_date) },
    { label: "Durasi (hari)", value: leave?.duration_days ?? "-" },
    { label: "Perkiraan Kembali", value: formatDate(leave?.expected_return_date) },
    { label: "Tanggal Kembali", value: formatDate(leave?.actual_return_date) },
    { label: "Tujuan", value: leave?.destination ?? "-" },
    { label: "Alasan", value: leave?.reason ?? "-" },
    { label: "Kontak", value: [leave?.contact_person, leave?.contact_phone].filter(Boolean).join(" · ") || "-" },
    {
      label: "Status",
      value: (
        <Badge variant={statusVariant(leave?.status)} className="capitalize">
          {String(leave?.status || "-").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
        </Badge>
      ),
    },
    { label: "Disetujui Oleh", value: leave?.approved_by?.name ?? "-" },
    { label: "Tanggal Persetujuan", value: formatDate(leave?.approved_at) },
    { label: "Catatan Persetujuan", value: leave?.approval_notes ?? "-" },
    { label: "Ada Sanksi?", value: toYesNo(leave?.has_penalty) },
    { label: "Terlambat?", value: toYesNo(leave?.is_overdue) },
    { label: "Hari Terlambat", value: leave?.days_late ?? "-" },
    { label: "Catatan", value: renderNotes(leave?.notes) },
    { label: "Dibuat", value: formatDate(leave?.created_at) },
    { label: "Diperbarui", value: formatDate(leave?.updated_at) },
  ];

  return (
    <DashboardLayout title="Detail Perizinan" role="administrasi">
      <div className="container mx-auto pt-2 pb-4 px-4">
        <CustomBreadcrumb
          items={[
            { label: "Perizinan", href: "/dashboard/manajemen-kamtib/perizinan" },
            { label: "Detail Perizinan" },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="p-6 flex-row items-center justify-between gap-2 space-y-0">
              <div>
                <CardTitle>Detail Perizinan</CardTitle>
                <CardDescription>Informasi lengkap data perizinan santri.</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button size="icon" variant="outline" asChild aria-label="Kembali">
                  <Link to="/dashboard/manajemen-kamtib/perizinan">
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  size="icon"
                  aria-label="Print kartu izin"
                  onClick={() => leave && openLeavePermitPdf(leave, kopSuratUrl)}
                  disabled={!leave}
                  title="Print kartu izin"
                >
                  <Printer className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Persetujuan"
                  onClick={() => setStatusOpen(true)}
                  disabled={isNaN(leaveId)}
                  title="Persetujuan"
                >
                  <CheckCircle className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <table className="w-full text-sm">
                  <tbody>
                    {rows.map((row, idx) => (
                      <tr key={idx} className="border-b last:border-0">
                        <td className="w-1/3 px-3 py-1.5 text-muted-foreground align-top">{row.label}</td>
                        <td className="px-3 py-1.5 font-medium align-top">{row.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-md border p-2 mt-2">
                <div className="text-sm text-muted-foreground mb-1">Laporan Pengembalian</div>
                {leave?.report ? (
                  <div className="grid grid-cols-1 gap-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Tanggal Laporan</span>
                      <span className="font-medium">{formatDate(leave.report.report_date)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Waktu Laporan</span>
                      <span className="font-medium">{leave.report.report_time ?? "-"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Catatan Laporan</span>
                      <span className="font-medium">{leave.report.report_notes ?? "-"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Kondisi</span>
                      <span className="font-medium">{leave.report.condition ?? "-"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Terlambat</span>
                      <span className="font-medium">{toYesNo(leave.report.is_late)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Hari Terlambat</span>
                      <span className="font-medium">{leave.report.late_days ?? "-"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Dilaporkan ke</span>
                      <span className="font-medium">{leave.report.reported_to?.name ?? "-"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Verifikasi</span>
                      <span className="font-medium">{formatDate(leave.report.verified_at)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Diverifikasi oleh</span>
                      <span className="font-medium">{leave.report.verified_by?.name ?? "-"}</span>
                    </div>

                    <div className="mt-2">
                      <div className="text-sm text-muted-foreground mb-1">Penalti dari Laporan</div>
                      {Array.isArray(leave.report.penalties) && leave.report.penalties.length ? (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Jenis Penalti</TableHead>
                              <TableHead>Deskripsi</TableHead>
                              <TableHead>Poin</TableHead>
                              <TableHead>Sanksi</TableHead>
                              <TableHead>Ditugaskan Oleh</TableHead>
                              <TableHead>Tanggal</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {leave.report.penalties.map((p, idx) => (
                              <TableRow key={idx}>
                                <TableCell>{p.penalty_type ?? "-"}</TableCell>
                                <TableCell>{p.description ?? "-"}</TableCell>
                                <TableCell>{p.point_value ?? "-"}</TableCell>
                                <TableCell>
                                  {p.sanction ? `${p.sanction.name} (${p.sanction.type})` : "-"}
                                </TableCell>
                                <TableCell>{p.assigned_by?.name ?? "-"}</TableCell>
                                <TableCell>{formatDate(p.assigned_at)}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      ) : (
                        <div className="text-sm">Tidak ada penalti dari laporan.</div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm">Belum ada laporan pengembalian.</div>
                )}
              </div>

              <div className="rounded-md border p-2 mt-2">
                <div className="text-sm text-muted-foreground mb-1">Penalti Perizinan</div>
                {Array.isArray(leave?.penalties) && leave!.penalties.length ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Jenis Penalti</TableHead>
                        <TableHead>Deskripsi</TableHead>
                        <TableHead>Poin</TableHead>
                        <TableHead>Sanksi</TableHead>
                        <TableHead>Ditugaskan Oleh</TableHead>
                        <TableHead>Tanggal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {leave!.penalties.map((p, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{p.penalty_type ?? "-"}</TableCell>
                          <TableCell>{p.description ?? "-"}</TableCell>
                          <TableCell>{p.point_value ?? "-"}</TableCell>
                          <TableCell>{p.sanction ? `${p.sanction.name} (${p.sanction.type})` : "-"}</TableCell>
                          <TableCell>{p.assigned_by?.name ?? "-"}</TableCell>
                          <TableCell>{formatDate(p.assigned_at)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-sm">Tidak ada penalti pada perizinan ini.</div>
                )}
              </div>
            </CardContent>
          </Card>

          {!isNaN(leaveId) && <LeaveActivityTimeline leaveId={leaveId} />}
        </div>
      </div>

      {!isNaN(leaveId) && (
        <LeaveStatusUpdateDialog
          open={statusOpen}
          onOpenChange={setStatusOpen}
          leaveId={leaveId}
          currentStatus={leave?.status}
          onUpdated={() => refetch()}
        />
      )}
    </DashboardLayout>
  );
};

export default PerizinanDetailPage;