import { smpApi } from '../baseApi';
import { PaginationParams } from '@/types/master-data';

export interface StudentLeavePenaltySanction {
  id: number;
  name: string;
  type: string;
}

export interface StudentLeavePenaltyAssignedBy {
  id: number;
  name: string;
}

export interface StudentLeavePenalty {
  id: number;
  penalty_type: string;
  description: string;
  point_value: number;
  sanction: StudentLeavePenaltySanction;
  assigned_by: StudentLeavePenaltyAssignedBy;
  assigned_at: string;
  created_at: string;
}

export interface StudentLeaveReport {
  id: number;
  student_leave_id: number;
  report_date: string;
  report_time: string;
  report_notes: string;
  condition: string;
  is_late: boolean;
  late_days: number;
  reported_to: { id: number; name: string };
  verified_at: string;
  verified_by: { id: number; name: string };
  penalties: StudentLeavePenalty[];
  created_at: string;
}

export interface StudentLeave {
  id: number;
  // NEW: nomor izin dari backend
  leave_number?: string | number;
  student: {
    id: number;
    name: string;
    first_name?: string;
    last_name?: string | null;
    nis: string;
    born_in?: string | null;
    born_at?: string | null;
    address?: string | null;
    village?: string | null;
    district?: string | null;
    hostel?: { id: number; name: string } | null;
    room?: { id: number; name: string } | null;
    parents?: {
      id: number;
      name?: string;
      first_name?: string;
      last_name?: string | null;
    } | null;
  };
  leave_type: { id: number; name: string };
  academic_year: { id: number; name: string };
  start_date: string;
  end_date: string;
  duration_days: number;
  reason: string;
  destination: string;
  contact_person: string;
  contact_phone: string;
  status: string;
  approved_by: { id: number; name: string };
  approved_at: string;
  approval_notes: string;
  expected_return_date: string;
  actual_return_date: string;
  has_penalty: boolean;
  is_overdue: boolean;
  days_late: string;
  report?: StudentLeaveReport;
  penalties: StudentLeavePenalty[];
  notes: string;
  created_at: string;
  updated_at: string;
}

// TAMBAH: request body untuk membuat student leave
export interface CreateStudentLeaveRequest {
  student_id: number;
  leave_type_id: number;
  academic_year_id: number;
  start_date: string;
  end_date: string;
  reason?: string;
  destination?: string;
  contact_person?: string;
  contact_phone?: string;
  notes?: string;
}

export interface StudentLeaveActivity {
  id: number;
  activity_type: string;
  description: string;
  actor?: { id: number; name: string };
  actor_role?: string | null;
  role_display?: string | null;
  metadata?: any;
  timestamp: string; // "YYYY-MM-DD HH:MM:SS"
  ip_address?: string | null;
}

export interface StudentLeaveActivityHistory {
  leave_number?: string;
  status?: string;
  activities: StudentLeaveActivity[];
  total_activities?: number;
}

// NEW: Statistik Perizinan
export interface StudentLeaveStatistics {
  total_leaves: string | number;
  status_breakdown?: {
    pending?: string | number;
    approved?: string | number;
    rejected?: string | number;
    completed?: string | number;
  };
  leave_type_breakdown?: string | Array<{ name?: string; total?: string | number }>;
  overdue_count?: string | number;
  with_penalty_count?: string | number;
  monthly_trend?: string | Array<{ year?: string | number; month?: string | number; total?: string | number }>;
  top_students?: unknown;
}

interface GetStudentLeavesResponse {
  data: StudentLeave[] | { data: StudentLeave[] };
  links?: any;
  meta?: any;
}

export const studentLeaveApi = smpApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getStudentLeaves: builder.query<StudentLeave[], PaginationParams>({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params?.page) queryParams.append('page', String(params.page));
        if (params?.per_page) queryParams.append('per_page', String(params.per_page));
        if (params?.search) queryParams.append('search', params.search);
        if (params?.sort_by) queryParams.append('sort_by', params.sort_by);
        if (params?.sort_order) queryParams.append('sort_order', params.sort_order);
        const qs = queryParams.toString();
        return qs ? `main/student-leave?${qs}` : 'main/student-leave';
      },
      transformResponse: (response: GetStudentLeavesResponse): StudentLeave[] => {
        if (Array.isArray((response as any)?.data)) {
          return (response as any).data as StudentLeave[];
        }
        if (Array.isArray((response as any)?.data?.data)) {
          return (response as any).data.data as StudentLeave[];
        }
        return [];
      },
    }),

    createStudentLeave: builder.mutation<StudentLeave, CreateStudentLeaveRequest>({
      query: (body) => ({
        url: 'main/student-leave',
        method: 'POST',
        body,
      }),
    }),

    // UPDATED: Approve student leave (opsional kirim approval_notes via FormData)
    approveStudentLeave: builder.mutation<{ message?: string }, { id: number; approval_notes?: string }>({
      query: ({ id, approval_notes }) => {
        const formData = new FormData();
        if (approval_notes && approval_notes.trim()) {
          formData.append('approval_notes', approval_notes.trim());
        }
        return {
          url: `main/student-leave/${id}/approve`,
          method: 'POST',
          body: formData,
        };
      },
    }),

    // UPDATED: Reject student leave (WAJIB kirim approval_notes via FormData)
    rejectStudentLeave: builder.mutation<{ message?: string }, { id: number; approval_notes: string }>({
      query: ({ id, approval_notes }) => {
        const formData = new FormData();
        formData.append('approval_notes', approval_notes.trim());
        return {
          url: `main/student-leave/${id}/reject`,
          method: 'POST',
          body: formData,
        };
      },
    }),

    // UPDATED: Cancel (delete) student leave via POST spoof + FormData
    cancelStudentLeave: builder.mutation<{ message?: string }, { id: number; approval_notes: string }>({
      query: ({ id, approval_notes }) => {
        const formData = new FormData();
        formData.append('_method', 'DELETE');
        formData.append('approval_notes', approval_notes.trim());
        return {
          url: `main/student-leave/${id}`,
          method: 'POST',
          body: formData,
        };
      },
    }),

    // NEW: Ambil detail perizinan berdasarkan ID
    getStudentLeaveById: builder.query<StudentLeave, number>({
      query: (id) => `main/student-leave/${id}`,
      transformResponse: (response: any): StudentLeave => {
        // Normalisasi: jika API membungkus dengan { data }, ambil data-nya
        return (response?.data ?? response) as StudentLeave;
      },
    }),

    // NEW: Submit laporan pengembalian izin
    submitStudentLeaveReport: builder.mutation<
      { message?: string },
      {
        id: number;
        data: {
          report_date: string;
          report_time: string; // "HH:MM:SS"
          report_notes?: string;
          condition: string; // contoh: "sehat"
          reported_to: number;
        };
      }
    >({
      query: ({ id, data }) => ({
        url: `main/student-leave/${id}/submit-report`,
        method: 'POST',
        body: data,
      }),
    }),

    // NEW: Ambil riwayat aktivitas perizinan
    getStudentLeaveActivityHistory: builder.query<StudentLeaveActivityHistory, number>({
      query: (id) => `main/student-leave/${id}/activity-history`,
      transformResponse: (response: any): StudentLeaveActivityHistory => {
        const data = response?.data ?? {};
        const activities = Array.isArray(data?.activities) ? data.activities : [];
        return {
          leave_number: data?.leave_number,
          status: data?.status,
          activities,
          total_activities: data?.total_activities ?? activities.length,
        };
      },
    }),

    // NEW: Ambil statistik perizinan
    getStudentLeaveStatistics: builder.query<StudentLeaveStatistics, void>({
      query: () => 'main/student-leave/statistics',
      transformResponse: (response: { success: boolean; data: StudentLeaveStatistics }) => response.data,
      providesTags: [{ type: 'StudentLeave', id: 'STATISTICS' }],
    }),
  }),
});

export const {
  useGetStudentLeavesQuery,
  useCreateStudentLeaveMutation,
  useApproveStudentLeaveMutation,
  useRejectStudentLeaveMutation,
  useCancelStudentLeaveMutation,
  useGetStudentLeaveByIdQuery,
  useSubmitStudentLeaveReportMutation,
  // NEW: Export hook riwayat aktivitas
  useGetStudentLeaveActivityHistoryQuery,
  // NEW: Export hook statistik perizinan
  useGetStudentLeaveStatisticsQuery,
} = studentLeaveApi;