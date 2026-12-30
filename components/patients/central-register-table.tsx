import type { CentralRegister } from '@/lib/hms/central-register'

const th = 'border px-2 py-1 text-left align-bottom'
const td = 'border px-2 py-1'

export function CentralRegisterTable({ register }: { register: CentralRegister }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">Central Register</h2>
      <p className="text-xs text-muted-foreground">
        Disability: 1 Vision loss, 2 Hearing loss, 3 Mobility impairment, 4 No disability. Payment:
        1 CBHI, 2 Credit, 3 Cash, 4 Exempted, 5 Fee waiver.
      </p>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-sm" data-testid="hms-register">
          <thead>
            <tr>
              {[
                'S.N.',
                'Date',
                'MRN',
                'Name',
                'Age',
                'Sex',
                'Disability status',
                'Payment type',
              ].map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {register.rows.map((r) => (
              <tr key={r.key}>
                {[r.sn, r.date, r.mrn, r.name, r.age, r.sex, r.disability, r.payment].map(
                  (value, i) => (
                    <td key={i} className={td}>
                      {value}
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {register.rows.length === 0 && (
        <p className="text-sm text-muted-foreground">No attendances in this period.</p>
      )}
      <table className="w-full max-w-sm border-collapse text-sm" data-testid="hms-register-totals">
        <thead>
          <tr>
            <th className={th} colSpan={2}>
              Count Total
            </th>
          </tr>
        </thead>
        <tbody>
          {register.totals.map((t) => (
            <tr key={t.label}>
              <td className={td}>{t.label}</td>
              <td className={td}>{t.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {register.noPayment > 0 && (
        <p className="text-sm text-amber-700">
          {register.noPayment} line(s) have no payment type and are not in the totals.
        </p>
      )}
    </section>
  )
}
