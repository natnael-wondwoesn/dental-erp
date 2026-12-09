'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { productUserRoles } from '@/lib/platform-owner-operations'

type User = {
  id: string
  name: string
  email: string
  phone?: string | null
  role: string
  roles?: string[]
  isActive: boolean
}
type Operation = {
  id: string
  status: string
  error?: string
  result?: {
    message?: string
    users?: User[]
    user?: User
    deleted?: string
    databaseRunning?: boolean
    databaseHealth?: string
    seeded?: boolean
    removed?: boolean
    counts?: Record<string, number>
  }
}
const field = 'w-full rounded-md border bg-background px-3 py-2 text-sm'

export function InstallationControls({
  installation,
  sharedWith = [],
}: {
  installation: { id: string; name: string; hostname: string; productKey: string; status: string }
  /** Names of the other clinics that run on the same database, if it is shared. */
  sharedWith?: string[]
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [users, setUsers] = useState<User[] | null>(null)
  const [password, setPassword] = useState<{
    login: string
    password: string
    reset?: boolean
  } | null>(null)
  const [copied, setCopied] = useState('')
  const [database, setDatabase] = useState<boolean | undefined>(
    installation.status === 'DATABASE_STOPPED' ? false : undefined
  )
  const [reason, setReason] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [roles, setRoles] = useState<Record<string, string>>({})
  const [edits, setEdits] = useState<Record<string, { name?: string; email?: string }>>({})
  const [filter, setFilter] = useState('')
  const availableRoles = productUserRoles[installation.productKey] || []
  const endpoint = `/api/platform/installations/${installation.id}/operations`
  const initialized = useRef(false)

  const resetPasswordButton = (user: User) => (
    <Button
      size="sm"
      variant="outline"
      disabled={busy || database === false}
      onClick={() => {
        if (
          window.confirm(
            `Reset the password for ${user.phone || user.email}? Their current password stops working. You will get a new temporary password to send them, and they will choose their own at first sign-in.`
          )
        )
          void run({
            action: 'USER_RESET_PASSWORD',
            userId: user.id,
            reason: reason.trim().length >= 3 ? reason : 'Password reset by owner',
          })
      }}
    >
      Reset password
    </Button>
  )

  async function run(input: Record<string, unknown>) {
    setBusy(true)
    setMessage('Operation queued…')
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      const queued = await response.json()
      if (!response.ok) throw new Error(queued.error || 'Unable to queue operation')
      let operation: Operation = queued
      for (let attempt = 0; attempt < 120; attempt++) {
        if (operation.status === 'SUCCEEDED' || operation.status === 'FAILED') break
        await new Promise((resolve) => setTimeout(resolve, 1000))
        const poll = await fetch(`${endpoint}?operationId=${encodeURIComponent(queued.id)}`, {
          cache: 'no-store',
        })
        if (!poll.ok) throw new Error('Unable to read operation status; check operation history')
        operation = await poll.json()
      }
      if (operation.status === 'FAILED') throw new Error(operation.error || 'Operation failed')
      if (operation.status !== 'SUCCEEDED')
        throw new Error('Operation still running. Check history before retrying.')
      const result = operation.result || {}
      if (result.users) setUsers(result.users)
      if (result.deleted)
        setUsers((previous) => previous && previous.filter((user) => user.id !== result.deleted))
      if (result.user) {
        setUsers((previous) =>
          previous
            ? [...previous.filter((user) => user.id !== result.user!.id), result.user!]
            : [result.user!]
        )
        if (queued.temporaryPassword)
          setPassword({
            login: result.user.phone || result.user.email,
            password: queued.temporaryPassword,
            reset: input.action === 'USER_RESET_PASSWORD',
          })
      }
      if (typeof result.databaseRunning === 'boolean') setDatabase(result.databaseRunning)
      setMessage(result.message || 'Operation completed')
      if (input.action === 'DB_STOP') setConfirmation('')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Operation failed')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    void (async () => {
      await run({ action: 'STATUS' })
      await run({ action: 'USER_LIST' })
    })()
    // The installation ID is immutable for this mounted card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint])
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void run({
      action: 'USER_CREATE',
      name: data.get('name'),
      phone: data.get('phone') || undefined,
      email: data.get('email') || undefined,
      role: data.get('role'),
      reason,
    })
  }
  return (
    <section className="rounded-xl border bg-white p-5 space-y-5">
      <div>
        <h2 className="text-xl font-semibold">{installation.name}</h2>
        <p className="text-sm text-slate-600">
          {installation.hostname} · {installation.productKey}
        </p>
      </div>
      <p role="status" className="text-sm">
        {message}
      </p>
      <div className="rounded-lg border p-4 space-y-3">
        <h3 className="font-semibold">
          Database:{' '}
          {database === undefined
            ? 'not checked'
            : database
              ? 'running'
              : 'stopped — clinic offline'}
        </h3>
        {sharedWith.length > 0 && (
          <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            Shared database: this clinic runs on the same database as {sharedWith.join(', ')}.
            Stopping it takes all of them offline.
          </p>
        )}
        <p className="text-sm text-slate-600">
          Stopping the database takes this clinic offline. Stored records remain intact. Start it
          here to restore database service.
        </p>
        <Button variant="outline" disabled={busy} onClick={() => void run({ action: 'STATUS' })}>
          Refresh database status
        </Button>
        <label className="block text-sm">
          Reason for account or database change
          <input
            className={field}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            placeholder="Explain this change for the audit history"
          />
          <span className="mt-1 block text-xs text-slate-500">
            Required for every change. Enter at least 3 characters; saved in audit history.
          </span>
        </label>
        <label className="block text-sm">
          To stop, type {installation.hostname}
          <input
            className={field}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="destructive"
            disabled={
              busy ||
              reason.trim().length < 3 ||
              confirmation !== installation.hostname ||
              database === false
            }
            onClick={() => void run({ action: 'DB_STOP', confirmHostname: confirmation, reason })}
          >
            Stop database
          </Button>
          <Button
            disabled={busy || reason.trim().length < 3 || database === true}
            onClick={() => void run({ action: 'DB_START', reason })}
          >
            Start database
          </Button>
        </div>
        <p className="text-xs text-slate-500">
          Stop requires running database, audit reason, and exact hostname. Start requires stopped
          database and audit reason.
        </p>
      </div>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Clinic administrators and staff</h3>
          <Button
            variant="outline"
            disabled={busy || database === false}
            onClick={() => void run({ action: 'USER_LIST' })}
          >
            Load users
          </Button>
        </div>
        {users?.length === 0 && <p className="text-sm">No clinic users found.</p>}
        {users && users.length > 0 && (
          <input
            aria-label="Search users"
            className={field}
            placeholder="Search users by name, email or role"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        )}
        {users
          ?.filter((user) =>
            `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(filter.toLowerCase())
          )
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((user) => (
            <div className="rounded-lg border p-3 space-y-2" key={user.id}>
              <p className="font-medium">
                {user.name} · {user.isActive ? 'Active' : 'Disabled'}
              </p>
              <p className="text-sm text-slate-600">
                {user.phone || user.email} · {user.roles?.join(', ') || user.role}
              </p>
              <div className="flex flex-wrap gap-2 items-center">
                <select
                  aria-label={`New role for ${user.email}`}
                  className={field + ' sm:w-auto'}
                  value={roles[user.id] || ''}
                  onChange={(event) =>
                    setRoles((previous) => ({ ...previous, [user.id]: event.target.value }))
                  }
                >
                  <option value="">Choose new role</option>
                  {availableRoles.map((role) => (
                    <option key={role}>{role}</option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={
                    busy || reason.trim().length < 3 || !roles[user.id] || database === false
                  }
                  onClick={() =>
                    void run({
                      action: 'USER_UPDATE',
                      userId: user.id,
                      role: roles[user.id],
                      reason,
                    })
                  }
                >
                  Apply role
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || reason.trim().length < 3 || database === false}
                  onClick={() =>
                    void run({
                      action: 'USER_UPDATE',
                      userId: user.id,
                      isActive: !user.isActive,
                      reason,
                    })
                  }
                >
                  {user.isActive ? 'Disable user' : 'Enable user'}
                </Button>
              </div>
              {installation.productKey !== 'dental-erp' && (
                <div className="flex flex-wrap gap-2 items-center">{resetPasswordButton(user)}</div>
              )}
              {installation.productKey === 'dental-erp' && (
                <div className="flex flex-wrap gap-2 items-center">
                  <input
                    aria-label={`Name for ${user.email}`}
                    className={field + ' sm:w-48'}
                    defaultValue={user.name}
                    onChange={(event) =>
                      setEdits((previous) => ({
                        ...previous,
                        [user.id]: { ...previous[user.id], name: event.target.value },
                      }))
                    }
                  />
                  <input
                    aria-label={`Email for ${user.email}`}
                    className={field + ' sm:w-64'}
                    type="email"
                    defaultValue={user.email}
                    onChange={(event) =>
                      setEdits((previous) => ({
                        ...previous,
                        [user.id]: { ...previous[user.id], email: event.target.value },
                      }))
                    }
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={
                      busy ||
                      reason.trim().length < 3 ||
                      database === false ||
                      !(
                        (edits[user.id]?.name && edits[user.id]?.name !== user.name) ||
                        (edits[user.id]?.email && edits[user.id]?.email !== user.email)
                      )
                    }
                    onClick={() =>
                      void run({
                        action: 'USER_UPDATE',
                        userId: user.id,
                        ...(edits[user.id]?.name && edits[user.id]?.name !== user.name
                          ? { name: edits[user.id]!.name }
                          : {}),
                        ...(edits[user.id]?.email && edits[user.id]?.email !== user.email
                          ? { email: edits[user.id]!.email }
                          : {}),
                        reason,
                      })
                    }
                  >
                    Save name / email
                  </Button>
                  {resetPasswordButton(user)}
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={busy || reason.trim().length < 3 || database === false}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Delete ${user.email}? This cannot be undone. Accounts with clinical records cannot be deleted; disable them instead.`
                        )
                      )
                        void run({ action: 'USER_DELETE', userId: user.id, reason })
                    }}
                  >
                    Delete user
                  </Button>
                </div>
              )}
              <p className="text-xs text-slate-500">
                Every change here uses the audit reason above.
              </p>
            </div>
          ))}
        <form onSubmit={create} className="grid gap-3 sm:grid-cols-2 rounded-lg border p-4">
          <h4 className="sm:col-span-2 font-medium">Create clinic account</h4>
          <input
            aria-label="New user name"
            className={field}
            name="name"
            placeholder="Full name"
            minLength={2}
            maxLength={120}
            required
          />
          <input
            aria-label="New user mobile number"
            className={field}
            name="phone"
            placeholder="Mobile number, e.g. 0911234567 (used to sign in)"
            inputMode="tel"
          />
          <input
            aria-label="New user email"
            className={field}
            name="email"
            placeholder="Email (optional if mobile number given)"
            type="email"
          />
          <select aria-label="New user role" className={field} name="role" required defaultValue="">
            <option value="" disabled>
              Choose role
            </option>
            {availableRoles.map((role) => (
              <option key={role}>{role}</option>
            ))}
          </select>
          <Button disabled={busy || reason.trim().length < 3 || database === false}>
            Create account
          </Button>
          <p className="text-xs text-slate-600 sm:col-span-2">
            Complete name, email, role, and audit reason above. A temporary password appears once
            after creation. No email is sent. Clinic accounts cannot access this owner console.
          </p>
        </form>
        {password && (
          <div className="rounded-lg border border-blue-300 bg-blue-50 p-4 space-y-3">
            <p className="font-semibold">
              {password.reset ? 'New temporary password' : 'Account created'} — shown only once
            </p>
            <div className="space-y-1">
              <p className="text-xs text-slate-600">Sign-in</p>
              <p className="font-medium">{password.login}</p>
              <p className="text-xs text-slate-600">Temporary password</p>
              <code className="block break-all select-all rounded bg-white px-3 py-2 text-base">
                {password.password}
              </code>
            </div>
            <ol className="list-decimal pl-5 text-sm text-slate-700 space-y-1">
              <li>Send them the sign-in and temporary password (use the copy button below).</li>
              <li>They sign in at https://{installation.hostname}/login.</li>
              <li>
                {installation.productKey === 'dental-erp'
                  ? 'The system makes them choose their own password before they can continue.'
                  : 'Ask them to change it after signing in; this product does not force a change.'}
              </li>
            </ol>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => {
                  const text = `Hello! Your login for ${installation.name}:\nSign-in: ${password.login}\nTemporary password: ${password.password}\nOpen https://${installation.hostname}/login and sign in. You will be asked to choose your own password.`
                  void navigator.clipboard
                    ?.writeText(text)
                    .then(() => setCopied('message'))
                    .catch(() => setCopied('failed'))
                }}
              >
                Copy message to send
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(password.password)
                    .then(() => setCopied('password'))
                    .catch(() => setCopied('failed'))
                }}
              >
                Copy password only
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setPassword(null)
                  setCopied('')
                }}
              >
                Hide password
              </Button>
            </div>
            {copied && (
              <p role="status" className="text-xs text-slate-700">
                {copied === 'failed'
                  ? 'Could not copy automatically. Select the password above and copy it.'
                  : copied === 'message'
                    ? 'Message copied. Paste it into your chat with the user.'
                    : 'Password copied.'}
              </p>
            )}
            <p className="text-xs text-slate-600">
              This password is not saved in the operation history or sent by email.
            </p>
          </div>
        )}
      </div>
      {installation.productKey === 'dental-erp' && (
        <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-4 space-y-3">
          <h3 className="font-semibold">Clinic demo data</h3>
          <p className="text-sm text-slate-600">
            Seed realistic synthetic records across patients, appointments, clinical work, billing,
            laboratory, inventory, prescriptions, recalls, and sterilization. Removing demo data
            deletes only records carrying the reserved demo identifiers; clinic records remain
            untouched.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={busy || database === false || reason.trim().length < 3}
              onClick={() => void run({ action: 'DEMO_SEED', reason })}
            >
              Seed demo data
            </Button>
            <Button
              variant="destructive"
              disabled={busy || database === false || reason.trim().length < 3}
              onClick={() => void run({ action: 'DEMO_RESET', reason })}
            >
              Remove demo data
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            Uses the audit reason above. Seed is repeatable; running it again refreshes the demo
            dataset. Removal never targets records outside this clinic or without demo IDs.
          </p>
        </div>
      )}
    </section>
  )
}
