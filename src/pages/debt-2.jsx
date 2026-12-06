import { useMemo } from 'react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MoneyTimeline } from '@/components/money-timeline'
import { RepaymentPlan } from '@/components/repayment-plan'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatShort, formatVND } from '@/lib/format'
import { planRepayment } from '@/lib/repayment'
import { paymentTimeline } from '@/lib/timelines'

// New debt page: the "Lãi" card reads its numbers straight from data.json (period.total),
// instead of computing them via calculateRoadmap/interestTimeline like /debts and /revenue do.
// A period missing a stored total just shows "—". Only shows from 2026-12 onward.
const FROM_MONTH = '2026-12'

function interestPointsFromJson(data) {
  return data.periods
    .filter((period) => period.payoutDate.slice(0, 7) >= FROM_MONTH)
    .map((period) => ({
      key: period.payoutDate,
      label: formatDate(period.payoutDate),
      value: period.total != null ? formatShort(period.total) : null,
    }))
}

export function Debt2Page({ data }) {
  const interestPoints = interestPointsFromJson(data)
  const debt2 = data.debt2 ?? []
  const total = debt2.reduce((sum, d) => sum + (Number(d.amount) || 0), 0)
  // Kế hoạch trả nợ: cùng cách tính như /debts (planRepayment, dùng chung principal/periods,
  // cùng repayStep mặc định 5tr), nhưng debts truyền vào là data.debt2 — danh sách riêng của /debt-2.
  const plan = useMemo(
    () =>
      planRepayment({
        principal: data.principal,
        interestRate: data.interestRate,
        interestCap: data.interestCap,
        periods: data.periods,
        debts: debt2,
      }),
    [data.principal, data.interestRate, data.interestCap, data.periods, debt2],
  )
  // "Nợ": chỉ là hiển thị của plan ở trên (không tính thêm) — cùng paymentTimeline như /debts
  // (giờ cũng ghi đầy đủ ngày). Bỏ điểm trước 12/2026 (start = 9/2026, 10/2026, 11/2026), giống "Lãi".
  const paymentPoints = paymentTimeline(data, plan).filter(
    (point) => point.key === 'end' || (point.key !== 'start' && point.key.slice(0, 7) >= FROM_MONTH),
  )

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Lãi</CardTitle>
          <CardDescription>Gốc + lãi ở mỗi mốc (lấy thẳng từ data.json, không tính lại)</CardDescription>
        </CardHeader>
        <CardContent>
          <MoneyTimeline points={interestPoints} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nợ</CardTitle>
          <CardDescription>Ngân sách và số trừ cho từng người ở mỗi mốc (✓ = trả xong) — tính từ debt2</CardDescription>
        </CardHeader>
        <CardContent>
          <MoneyTimeline points={paymentPoints} minColumn="5rem" />
        </CardContent>
      </Card>

      {/* /debt-2's own debt list (data.debt2) — independent of data.debts used by /debts và /revenue. */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách nợ</CardTitle>
          <CardDescription>Danh sách riêng của /debt-2, lấy từ data.debt2</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Chủ nợ</TableHead>
                <TableHead>Số tiền</TableHead>
                <TableHead>Hạn trả</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {debt2.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                    Chưa có khoản nợ nào.
                  </TableCell>
                </TableRow>
              )}
              {debt2.map((debt) => (
                <TableRow key={debt.id}>
                  <TableCell>{debt.name}</TableCell>
                  <TableCell className="tabular-nums">{formatVND(debt.amount)}</TableCell>
                  <TableCell className="tabular-nums">{debt.dueDate ? formatDate(debt.dueDate) : '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            {debt2.length > 0 && (
              <TableFooter>
                <TableRow>
                  <TableCell>Tổng</TableCell>
                  <TableCell className="tabular-nums">{formatVND(total)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </CardContent>
      </Card>

      {/* Cùng cách tính planRepayment() như /debts, nhưng chạy trên debt2 thay vì debts. */}
      <RepaymentPlan plan={plan} />
    </>
  )
}
