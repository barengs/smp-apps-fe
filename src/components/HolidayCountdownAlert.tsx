import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CalendarClock, AlertTriangle } from 'lucide-react';

interface HolidayCountdownAlertProps {
  title: string;
  startDate?: string | null;
  endDate?: string | null;
  audience?: 'kamtib' | 'wali';
  pendingReturnCount?: number;
  className?: string;
}

function parseLocalDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const clean = String(dateStr).slice(0, 10);
  const parts = clean.split('-').map(Number);
  if (parts.length === 3 && !parts.some(isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function formatIndoDate(dateStr?: string | null): string {
  const d = parseLocalDate(dateStr);
  if (!d) return dateStr || '-';
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getHolidayRemainingDays(endDate?: string | null): number | null {
  const end = parseLocalDate(endDate);
  if (!end) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = end.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export const HolidayCountdownAlert: React.FC<HolidayCountdownAlertProps> = ({
  title,
  startDate,
  endDate,
  audience = 'kamtib',
  pendingReturnCount,
  className = '',
}) => {
  const diffDays = getHolidayRemainingDays(endDate);
  if (diffDays === null) return null;

  const formattedEnd = formatIndoDate(endDate);
  const formattedStart = startDate ? formatIndoDate(startDate) : null;

  let toneClasses = 'bg-blue-50 border-blue-200 text-blue-900';
  let titleClasses = 'text-blue-900';
  let descClasses = 'text-blue-800';
  let badgeClasses = 'bg-blue-600 text-white';
  let badgeText = `H-${diffDays} (${diffDays} Hari Lagi)`;
  let IconComponent = CalendarClock;
  let iconColor = 'text-blue-600';

  if (diffDays <= 0) {
    toneClasses = 'bg-red-50 border-red-200 text-red-900';
    titleClasses = 'text-red-900';
    descClasses = 'text-red-800';
    badgeClasses = 'bg-red-600 text-white';
    IconComponent = AlertTriangle;
    iconColor = 'text-red-600';
    badgeText =
      diffDays === 0
        ? 'Berakhir Hari Ini'
        : `Lewat ${Math.abs(diffDays)} Hari`;
  } else if (diffDays <= 3) {
    toneClasses = 'bg-amber-50 border-amber-200 text-amber-900';
    titleClasses = 'text-amber-900';
    descClasses = 'text-amber-800';
    badgeClasses = 'bg-amber-600 text-white';
    IconComponent = AlertTriangle;
    iconColor = 'text-amber-600';
    badgeText = diffDays === 1 ? 'Besok Berakhir (1 Hari Lagi)' : `H-${diffDays} (${diffDays} Hari Lagi)`;
  }

  let message = '';
  if (audience === 'wali') {
    if (diffDays > 1) {
      message = `Masa liburan berlangsung ${formattedStart ? `${formattedStart} s/d ` : 'sampai '}${formattedEnd}. Tersisa ${diffDays} hari lagi sebelum ananda wajib kembali ke pondok pesantren.`;
    } else if (diffDays === 1) {
      message = `Besok (${formattedEnd}) adalah batas akhir masa liburan. Mohon persiapkan kepulangan ananda tepat waktu ke pondok pesantren.`;
    } else if (diffDays === 0) {
      message = `Hari ini (${formattedEnd}) adalah batas akhir masa liburan. Ananda diharapkan sudah kembali ke pondok pesantren hari ini.`;
    } else {
      message = `Masa liburan telah berakhir ${Math.abs(diffDays)} hari yang lalu (${formattedEnd}). Jika ananda belum kembali ke pondok, mohon segera melapor ke pengurus Kamtib.`;
    }
  } else {
    if (diffDays > 1) {
      message = `Periode libur (${formattedStart ? `${formattedStart} s/d ` : ''}${formattedEnd}) akan berakhir dalam ${diffDays} hari lagi.`;
    } else if (diffDays === 1) {
      message = `Besok (${formattedEnd}) adalah batas akhir masa liburan santri. Pastikan pos verifikasi kepulangan siap.`;
    } else if (diffDays === 0) {
      message = `Hari ini (${formattedEnd}) adalah hari terakhir masa liburan santri. Pantau santri yang wajib kembali hari ini.`;
    } else {
      message = `Masa liburan telah berakhir ${Math.abs(diffDays)} hari yang lalu (${formattedEnd}).`;
    }
    if (typeof pendingReturnCount === 'number' && pendingReturnCount > 0) {
      message += ` Masih terdapat ${pendingReturnCount} santri belum kembali.`;
    }
  }

  return (
    <Alert className={`${toneClasses} ${className}`}>
      <IconComponent className={`h-5 w-5 ${iconColor}`} />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <AlertTitle className={`${titleClasses} font-semibold flex items-center gap-2 flex-wrap`}>
            <span>Pengingat Masa Liburan — {title}</span>
          </AlertTitle>
          <AlertDescription className={`${descClasses} text-sm mt-1`}>
            {message}
          </AlertDescription>
        </div>
        <Badge className={`${badgeClasses} shrink-0 self-start sm:self-center text-xs px-2.5 py-1`}>
          {badgeText}
        </Badge>
      </div>
    </Alert>
  );
};
