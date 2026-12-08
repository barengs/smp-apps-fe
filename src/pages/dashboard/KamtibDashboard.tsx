import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { HolidayCountdownAlert, getHolidayRemainingDays } from '@/components/HolidayCountdownAlert';
import { ShieldAlert, LogOut, FileWarning, CalendarCheck, PlaneTakeoff, PlaneLanding, Loader2, Search, X, Clock } from 'lucide-react';
import { useGetKamtibStatisticsQuery, useGetKamtibHolidayStudentsQuery } from '../../store/slices/dashboardApi';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';

const HolidayStudentsModal = ({ 
  isOpen, 
  onClose, 
  status, 
  title 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  status: 'checkout' | 'checkin' | 'not_returned' | null,
  title: string
}) => {
  const { data: response, isLoading } = useGetKamtibHolidayStudentsQuery(status || '', {
    skip: !status || !isOpen
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setSelectedRoom('');
    }
  }, [isOpen, status]);

  const students = response?.data || [];

  const roomOptions = useMemo(() => {
    const rooms = new Set<string>();
    students.forEach((s) => {
      if (s.room_name) rooms.add(s.room_name);
    });
    return Array.from(rooms).sort((a, b) => a.localeCompare(b));
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
      const matchesRoom = !selectedRoom || s.room_name === selectedRoom;
      const matchesSearch =
        !q ||
        (s.nis || '').toLowerCase().includes(q) ||
        (s.full_name || '').toLowerCase().includes(q) ||
        (s.room_name || '').toLowerCase().includes(q);
      return matchesRoom && matchesSearch;
    });
  }, [students, searchTerm, selectedRoom]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-6">
            <span>{title}</span>
            {!isLoading && (
              <span className="text-xs font-normal text-muted-foreground">
                Menampilkan {filteredStudents.length} dari {students.length} santri
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2">
          <div className="relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              placeholder="Cari NIS atau nama santri..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-8 h-9 text-sm"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <select
            value={selectedRoom}
            onChange={(e) => setSelectedRoom(e.target.value)}
            className="h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">Semua Asrama (Kamar)</option>
            {roomOptions.map((room) => (
              <option key={room} value={room}>
                {room}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 overflow-hidden mt-3">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <ScrollArea className="h-[55vh] rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[80px]">No</TableHead>
                    <TableHead>NIS</TableHead>
                    <TableHead>Nama Lengkap</TableHead>
                    <TableHead>Asrama (Kamar)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.length ? (
                    filteredStudents.map((student, index) => (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium">{index + 1}</TableCell>
                        <TableCell>{student.nis}</TableCell>
                        <TableCell>{student.full_name}</TableCell>
                        <TableCell>{student.room_name}</TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center h-24 text-muted-foreground">
                        Tidak ada data santri yang sesuai filter.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

const formatShortDate = (dateStr?: string | null) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const renderRemainingBadge = (remainingDays: number) => {
  if (remainingDays < 0) {
    return (
      <Badge variant="destructive" className="gap-1">
        <Clock className="h-3 w-3" />
        Terlambat {Math.abs(remainingDays)} hari
      </Badge>
    );
  }
  if (remainingDays === 0) {
    return (
      <Badge className="gap-1 bg-amber-500 text-white hover:bg-amber-600">
        <Clock className="h-3 w-3" />
        Berakhir hari ini
      </Badge>
    );
  }
  if (remainingDays === 1) {
    return (
      <Badge className="gap-1 bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100">
        <Clock className="h-3 w-3" />
        Sisa 1 hari
      </Badge>
    );
  }
  return (
    <Badge className="gap-1 bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-100">
      <Clock className="h-3 w-3" />
      Sisa {remainingDays} hari
    </Badge>
  );
};

const KamtibDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { data: response, isLoading, isError } = useGetKamtibStatisticsQuery();
  const [modalStatus, setModalStatus] = useState<'checkout' | 'checkin' | 'not_returned' | null>(null);
  const [modalTitle, setModalTitle] = useState('');
  const [leaveSearchTerm, setLeaveSearchTerm] = useState('');

  const activeLeavesList = response?.data?.active_leaves_list || [];

  const filteredActiveLeaves = useMemo(() => {
    const q = leaveSearchTerm.trim().toLowerCase();
    if (!q) return activeLeavesList;
    return activeLeavesList.filter((leave) =>
      (leave.student_name || '').toLowerCase().includes(q) ||
      (leave.nis || '').toLowerCase().includes(q) ||
      (leave.hostel_name || '').toLowerCase().includes(q) ||
      (leave.room_name || '').toLowerCase().includes(q) ||
      (leave.leave_type || '').toLowerCase().includes(q) ||
      (leave.leave_number || '').toLowerCase().includes(q)
    );
  }, [activeLeavesList, leaveSearchTerm]);

  const handleOpenModal = (status: 'checkout' | 'checkin' | 'not_returned', title: string) => {
    setModalStatus(status);
    setModalTitle(title);
  };

  if (isLoading) {
    return (
      <DashboardLayout title="Dashboard Manajemen Kamtib" role="administrasi">
        <div className="flex h-[400px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (isError || !response || response.status !== 'success') {
    return (
      <DashboardLayout title="Dashboard Manajemen Kamtib" role="administrasi">
        <div className="p-4 bg-red-50 text-red-600 rounded-lg">
          Gagal memuat data statistik.
        </div>
      </DashboardLayout>
    );
  }

  const stats = response.data;
  const holiday = stats.holiday;

  // Calculate return progress
  let returnProgress = 0;
  if (holiday && holiday.checkout_count > 0) {
    returnProgress = Math.round((holiday.checkin_count / holiday.checkout_count) * 100);
  }

  return (
    <DashboardLayout title="Dashboard Manajemen Kamtib" role="administrasi">
      {holiday && (
        <HolidayCountdownAlert
          title={holiday.title}
          startDate={holiday.start_date}
          endDate={holiday.end_date}
          pendingReturnCount={holiday.pending_count}
          audience="kamtib"
          className="mb-6"
        />
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card
          onClick={() => navigate('/dashboard/manajemen-kamtib/pelanggaran')}
          className="cursor-pointer transition-all hover:shadow-md hover:border-red-300"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pelanggaran Hari Ini</CardTitle>
            <ShieldAlert className="h-6 w-6 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.violations_today}</div>
            <p className="text-xs text-muted-foreground mt-1">Santri melanggar tata tertib hari ini</p>
          </CardContent>
        </Card>

        <Card
          onClick={() => navigate('/dashboard/manajemen-kamtib/perizinan')}
          className="cursor-pointer transition-all hover:shadow-md hover:border-amber-300"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Izin Aktif</CardTitle>
            <FileWarning className="h-6 w-6 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.active_leaves}</div>
            <p className="text-xs text-muted-foreground mt-1">Santri sedang dalam masa izin hari ini</p>
          </CardContent>
        </Card>

        <Card
          onClick={() =>
            navigate(
              holiday?.id
                ? `/dashboard/manajemen-kamtib/libur-santri/${holiday.id}`
                : '/dashboard/manajemen-kamtib/manajemen-libur'
            )
          }
          className="cursor-pointer transition-all hover:shadow-md hover:border-blue-300"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status Liburan</CardTitle>
            <CalendarCheck className="h-6 w-6 text-blue-500" />
          </CardHeader>
          <CardContent>
            {holiday ? (
              <>
                <div className="text-2xl font-bold truncate" title={holiday.title}>{holiday.title}</div>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {holiday.start_date} s/d {holiday.end_date}
                  {(() => {
                    const rem = getHolidayRemainingDays(holiday.end_date);
                    if (rem === null) return '';
                    if (rem > 0) return ` • ${rem} hari lagi`;
                    if (rem === 0) return ' • Berakhir hari ini';
                    return ` • Lewat ${Math.abs(rem)} hari`;
                  })()}
                </p>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold">Tidak Ada</div>
                <p className="text-xs text-muted-foreground mt-1">Belum ada agenda libur aktif</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Holiday Progress Section */}
        <Card className="lg:col-span-1 flex flex-col">
          <CardHeader>
            <CardTitle>Pantauan Kepulangan Libur</CardTitle>
            <CardDescription>
              {holiday ? `Statistik untuk: ${holiday.title}` : 'Tidak ada data liburan aktif'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-center">
            {holiday ? (
              <div className="space-y-6">
                <div 
                  className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors"
                  onClick={() => handleOpenModal('checkout', 'Daftar Santri Sudah Pulang')}
                >
                  <div className="flex items-center gap-2">
                    <PlaneTakeoff className="h-5 w-5 text-gray-500" />
                    <span className="text-sm font-medium text-gray-600">Sudah Pulang</span>
                  </div>
                  <span className="text-xl font-bold">{holiday.checkout_count}</span>
                </div>
                
                <div 
                  className="flex items-center justify-between p-2 hover:bg-green-50 rounded-lg cursor-pointer transition-colors"
                  onClick={() => handleOpenModal('checkin', 'Daftar Santri Sudah Kembali')}
                >
                  <div className="flex items-center gap-2">
                    <PlaneLanding className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium text-gray-600">Sudah Kembali</span>
                  </div>
                  <span className="text-xl font-bold text-green-600">{holiday.checkin_count}</span>
                </div>

                <div 
                  className="flex items-center justify-between p-2 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                  onClick={() => handleOpenModal('not_returned', 'Daftar Santri Belum Kembali')}
                >
                  <div className="flex items-center gap-2">
                    <LogOut className="h-5 w-5 text-red-500" />
                    <span className="text-sm font-medium text-gray-600">Belum Kembali</span>
                  </div>
                  <span className="text-xl font-bold text-red-500">{holiday.not_returned_count}</span>
                </div>

                <div className="pt-4 border-t">
                  <div className="flex justify-between mb-2 text-sm font-medium">
                    <span>Progress Kembali</span>
                    <span>{returnProgress}%</span>
                  </div>
                  <Progress value={returnProgress} className="h-2" />
                </div>
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                Data kepulangan santri akan muncul di sini saat ada libur aktif.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Charts Section */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Tren 6 Bulan Terakhir</CardTitle>
            <CardDescription>Grafik perbandingan Pelanggaran dan Perizinan</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.trends.violations.map((item, index) => ({
                    name: item.name,
                    pelanggaran: item.total,
                    izin: stats.trends.leaves[index]?.total || 0,
                  }))}
                  margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{fill: 'rgba(0,0,0,0.05)'}} 
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                  />
                  <Legend />
                  <Bar dataKey="pelanggaran" name="Pelanggaran" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={30} />
                  <Bar dataKey="izin" name="Perizinan" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Leaves Table */}
      <Card className="mb-6">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Daftar Santri Sedang Izin</CardTitle>
            <CardDescription>
              Menampilkan {filteredActiveLeaves.length} dari {activeLeavesList.length} santri sedang izin
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              placeholder="Cari nama, NIS, asrama, jenis izin..."
              value={leaveSearchTerm}
              onChange={(e) => setLeaveSearchTerm(e.target.value)}
              className="pl-8 pr-8 h-9 text-sm"
            />
            {leaveSearchTerm && (
              <button
                type="button"
                onClick={() => setLeaveSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="max-h-[420px] rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[60px]">No</TableHead>
                  <TableHead>Santri</TableHead>
                  <TableHead>Asrama / Kamar</TableHead>
                  <TableHead>Jenis Izin</TableHead>
                  <TableHead>Periode Izin</TableHead>
                  <TableHead>Waktu Tersisa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredActiveLeaves.length > 0 ? (
                  filteredActiveLeaves.map((leave, index) => (
                    <TableRow
                      key={leave.id}
                      onClick={() => navigate(`/dashboard/manajemen-kamtib/perizinan/${leave.id}`)}
                      className="cursor-pointer hover:bg-muted/50"
                    >
                      <TableCell className="font-medium">{index + 1}</TableCell>
                      <TableCell>
                        <div className="font-medium">{leave.student_name}</div>
                        <div className="text-xs text-muted-foreground">NIS: {leave.nis}</div>
                      </TableCell>
                      <TableCell>
                        <div>{leave.hostel_name}</div>
                        <div className="text-xs text-muted-foreground">{leave.room_name}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{leave.leave_type}</div>
                        {leave.leave_number && (
                          <div className="text-xs text-muted-foreground">{leave.leave_number}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {formatShortDate(leave.start_date)} – {formatShortDate(leave.end_date)}
                        </div>
                        <div className="text-xs text-muted-foreground">{leave.duration_days} hari</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          {renderRemainingBadge(leave.remaining_days)}
                          {leave.expected_return_date && (
                            <span className="text-xs text-muted-foreground">
                              Batas kembali: {formatShortDate(leave.expected_return_date)}
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                      {activeLeavesList.length === 0
                        ? 'Tidak ada santri yang sedang izin hari ini.'
                        : 'Tidak ada data santri izin yang sesuai pencarian.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {holiday && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Kepulangan Berdasarkan Program</CardTitle>
              <CardDescription>Rincian status kepulangan per program pendidikan</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Program</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Pulang</TableHead>
                      <TableHead className="text-right text-green-600">Kembali</TableHead>
                      <TableHead className="text-right text-red-500">Belum</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {holiday.by_program?.map((item) => (
                      <TableRow key={item.name}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-right">{item.total}</TableCell>
                        <TableCell className="text-right">{item.checkout_count}</TableCell>
                        <TableCell className="text-right text-green-600 font-medium">{item.checkin_count}</TableCell>
                        <TableCell className="text-right text-red-500 font-medium">{item.not_returned_count}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Kepulangan Berdasarkan Asrama</CardTitle>
              <CardDescription>Rincian status kepulangan per asrama/kamar</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Asrama</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Pulang</TableHead>
                      <TableHead className="text-right text-green-600">Kembali</TableHead>
                      <TableHead className="text-right text-red-500">Belum</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {holiday.by_asrama?.map((item) => (
                      <TableRow key={item.name}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-right">{item.total}</TableCell>
                        <TableCell className="text-right">{item.checkout_count}</TableCell>
                        <TableCell className="text-right text-green-600 font-medium">{item.checkin_count}</TableCell>
                        <TableCell className="text-right text-red-500 font-medium">{item.not_returned_count}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      )}
      
      <HolidayStudentsModal 
        isOpen={modalStatus !== null} 
        onClose={() => setModalStatus(null)} 
        status={modalStatus} 
        title={modalTitle} 
      />
    </DashboardLayout>
  );
};

export default KamtibDashboard;
