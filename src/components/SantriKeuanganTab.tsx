import React from 'react';
import {
  useGetStudentFinanceQuery,
  type StudentFinanceAccount,
  type StudentFinanceArrears,
  type StudentFinanceBill,
} from '@/store/slices/authApi';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { TransactionHistoryTable } from '@/components/TransactionHistoryTable';
import { AlertCircle, CheckCircle2, RefreshCw, Wallet } from 'lucide-react';

interface SantriKeuanganTabProps {
  studentId: number | string;
  accountNumber?: string | null;
}

const formatRp = (value?: number | null) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value || 0);

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'paid':
      return <Badge className="bg-green-500 hover:bg-green-600">Lunas</Badge>;
    case 'partial':
      return (
        <Badge variant="outline" className="text-orange-500 border-orange-500">
          Bayar Sebagian
        </Badge>
      );
    case 'overdue':
      return <Badge variant="destructive">Jatuh Tempo</Badge>;
    case 'unpaid':
      return <Badge variant="secondary">Belum Dibayar</Badge>;
    case 'waived':
      return <Badge variant="outline">Dibebaskan</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

export const SantriKeuanganTab: React.FC<SantriKeuanganTabProps> = ({
  studentId,
  accountNumber,
}) => {
  const {
    data: financeResponse,
    isLoading,
    isFetching,
    refetch,
  } = useGetStudentFinanceQuery(studentId, {
    skip: !studentId,
  });

  const account: StudentFinanceAccount | null = financeResponse?.data?.account ?? null;
  const arrears: StudentFinanceArrears | null = financeResponse?.data?.arrears ?? null;
  const bills: StudentFinanceBill[] = arrears?.bills || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Wallet className="h-4 w-4" />
          <span>
            Rekening: <strong className="text-foreground">{account?.account_number || accountNumber || '-'}</strong>
            {account && (
              <>
                {' '}· Saldo: <strong className="text-foreground">{formatRp(account.balance)}</strong>
              </>
            )}
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          Segarkan
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Tagihan Bulanan Santri</CardTitle>
            <CardDescription>
              Ringkasan tagihan dan tunggakan yang terhubung dengan Bank Santri.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {arrears?.has_arrears ? (
              <Alert variant="destructive" className="bg-red-50 border-red-200">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertTitle className="text-red-800">Terdapat Tunggakan Tagihan</AlertTitle>
                <AlertDescription className="text-red-700 text-xs">
                  Total tunggakan: <strong>{formatRp(arrears.total_arrears)}</strong> (
                  {arrears.overdue_months_count} bulan
                  {arrears.oldest_overdue_period
                    ? `, periode ${arrears.oldest_overdue_period} s.d. ${arrears.newest_overdue_period}`
                    : ''}
                  ).
                </AlertDescription>
              </Alert>
            ) : bills.length > 0 ? (
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertTitle className="text-green-800">Tagihan Tertib</AlertTitle>
                <AlertDescription className="text-green-700 text-xs">
                  Tidak ada tunggakan tagihan yang melewati jatuh tempo.
                </AlertDescription>
              </Alert>
            ) : null}

            {bills.length === 0 ? (
              <div className="text-center py-6 text-sm text-muted-foreground border rounded-md">
                Belum ada tagihan bulanan untuk santri ini.
              </div>
            ) : (
              <div className="rounded-md border overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="py-2 px-3 text-left font-medium text-muted-foreground">Periode</th>
                      <th className="py-2 px-3 text-left font-medium text-muted-foreground">Jatuh Tempo</th>
                      <th className="py-2 px-3 text-right font-medium text-muted-foreground">Tagihan</th>
                      <th className="py-2 px-3 text-right font-medium text-muted-foreground">Terbayar</th>
                      <th className="py-2 px-3 text-right font-medium text-muted-foreground">Sisa</th>
                      <th className="py-2 px-3 text-center font-medium text-muted-foreground">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bills.map((bill) => (
                      <tr key={bill.id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="py-2 px-3 font-medium">{bill.period}</td>
                        <td className="py-2 px-3 text-muted-foreground">{bill.due_date || '-'}</td>
                        <td className="py-2 px-3 text-right">{formatRp(bill.amount)}</td>
                        <td className="py-2 px-3 text-right text-green-600">{formatRp(bill.paid_amount)}</td>
                        <td className="py-2 px-3 text-right font-semibold">{formatRp(bill.remaining)}</td>
                        <td className="py-2 px-3 text-center">{getStatusBadge(bill.status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {accountNumber && <TransactionHistoryTable accountNumber={accountNumber} />}
    </div>
  );
};
