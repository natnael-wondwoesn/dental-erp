// @ts-nocheck
import { describe, it, expect } from 'vitest'
import { navigation, getNavigationForRole, getNavigationForTier } from '@/config/nav'

describe('navigation config', () => {
  it('exports navigation as an array of sections', () => {
    expect(Array.isArray(navigation)).toBe(true)
    expect(navigation.length).toBeGreaterThan(0)
  })

  it('each section has title and items', () => {
    navigation.forEach((section) => {
      expect(section.title).toBeDefined()
      expect(Array.isArray(section.items)).toBe(true)
    })
  })

  it('each item has title, href, and icon', () => {
    navigation.forEach((section) => {
      section.items.forEach((item) => {
        expect(item.title).toBeDefined()
        expect(item.href).toBeDefined()
        expect(item.icon).toBeDefined()
      })
    })
  })

  it('contains expected sections', () => {
    const titles = navigation.map((s) => s.title)
    expect(titles).toContain('Overview')
    expect(titles).toContain('Patient Care')
    expect(titles).toContain('Financial Management')
    expect(titles).toContain('Operations')
    expect(titles).toContain('Administration')
  })

  it('Overview section has Dashboard and no AI Chat', () => {
    const overview = navigation.find((s) => s.title === 'Overview')!
    const titles = overview.items.map((i) => i.title)
    expect(titles).toContain('Dashboard')
    expect(titles).not.toContain('AI Chat')
  })

  it('Dashboard has no role restriction', () => {
    const overview = navigation.find((s) => s.title === 'Overview')!
    const dashboard = overview.items.find((i) => i.title === 'Dashboard')!
    expect(dashboard.roles).toBeUndefined()
  })

  it('Settings requires ADMIN role', () => {
    const admin = navigation.find((s) => s.title === 'Administration')!
    const settings = admin.items.find((i) => i.title === 'Settings')!
    expect(settings.roles).toEqual(['ADMIN'])
  })

  it('Billing has subItems', () => {
    const finance = navigation.find((s) => s.title === 'Financial Management')!
    const billing = finance.items.find((i) => i.title === 'Billing')!
    expect(billing.subItems).toBeDefined()
    expect(billing.subItems!.length).toBeGreaterThan(0)
  })

  it('Appointments has subItems with Waitlist', () => {
    const care = navigation.find((s) => s.title === 'Patient Care')!
    const appointments = care.items.find((i) => i.title === 'Appointments')!
    expect(appointments.subItems).toBeDefined()
    const waitlist = appointments.subItems!.find((i) => i.title === 'Waitlist')
    expect(waitlist).toBeDefined()
    expect(waitlist!.roles).toContain('ADMIN')
  })
})

describe('getNavigationForRole', () => {
  it('shows only product operations in the vendor control plane', () => {
    const nav = getNavigationForRole('ADMIN', true, true)
    expect(nav.flatMap((section) => section.items.map((item) => item.title))).toEqual([
      'Product Operations',
    ])
  })

  it('ADMIN sees all sections', () => {
    const nav = getNavigationForRole('ADMIN')
    const titles = nav.map((s) => s.title)
    expect(titles).toContain('Overview')
    expect(titles).toContain('Patient Care')
    expect(titles).toContain('Financial Management')
    expect(titles).toContain('Operations')
    expect(titles).toContain('Administration')
  })

  it('ADMIN sees Settings', () => {
    const nav = getNavigationForRole('ADMIN')
    const admin = nav.find((s) => s.title === 'Administration')!
    const items = admin.items.map((i) => i.title)
    expect(items).toContain('Settings')
  })

  it('DOCTOR does not see Settings', () => {
    const nav = getNavigationForRole('DOCTOR')
    const admin = nav.find((s) => s.title === 'Administration')
    if (admin) {
      const items = admin.items.map((i) => i.title)
      expect(items).not.toContain('Settings')
    }
  })

  it('DOCTOR sees Treatments', () => {
    const nav = getNavigationForRole('DOCTOR')
    const care = nav.find((s) => s.title === 'Patient Care')!
    const items = care.items.map((i) => i.title)
    expect(items).toContain('Assessment & Treatment')
  })

  it('DOCTOR dashboard link opens the dedicated doctor workspace', () => {
    const nav = getNavigationForRole('DOCTOR')
    const overview = nav.find((section) => section.title === 'Overview')!
    const dashboard = overview.items.find((item) => item.title === 'Dashboard')!

    expect(dashboard.href).toBe('/doctor/dashboard')
  })

  it('RECEPTIONIST does not see Treatments', () => {
    const nav = getNavigationForRole('RECEPTIONIST')
    const care = nav.find((s) => s.title === 'Patient Care')!
    const items = care.items.map((i) => i.title)
    expect(items).not.toContain('Assessment & Treatment')
  })

  it('RECEPTIONIST sees Billing', () => {
    const nav = getNavigationForRole('RECEPTIONIST')
    const finance = nav.find((s) => s.title === 'Financial Management')!
    const items = finance.items.map((i) => i.title)
    expect(items).toContain('Billing')
  })

  it('ACCOUNTANT sees Billing but not Inventory', () => {
    const nav = getNavigationForRole('ACCOUNTANT')
    const finance = nav.find((s) => s.title === 'Financial Management')!
    expect(finance.items.map((i) => i.title)).toContain('Billing')

    const ops = nav.find((s) => s.title === 'Operations')
    if (ops) {
      expect(ops.items.map((i) => i.title)).not.toContain('Inventory')
    }
  })

  it('LAB_TECH sees Dental Laboratory', () => {
    const nav = getNavigationForRole('LAB_TECH')
    const ops = nav.find((s) => s.title === 'Operations')!
    const items = ops.items.map((i) => i.title)
    expect(items).toContain('Dental Laboratory')
  })

  it('LAB_TECH does not see Sterilization', () => {
    const nav = getNavigationForRole('LAB_TECH')
    const ops = nav.find((s) => s.title === 'Operations')
    if (ops) {
      expect(ops.items.map((i) => i.title)).not.toContain('Sterilization')
    }
  })

  it('filters out empty sections', () => {
    const nav = getNavigationForRole('UNKNOWN_ROLE')
    // Should still have Overview (no role restrictions) but may lack restricted sections
    nav.forEach((section) => {
      expect(section.items.length).toBeGreaterThan(0)
    })
  })

  it('filters subItems by role', () => {
    const nav = getNavigationForRole('RECEPTIONIST')
    const care = nav.find((s) => s.title === 'Patient Care')!
    const appointments = care.items.find((i) => i.title === 'Appointments')
    if (appointments?.subItems) {
      const waitlist = appointments.subItems.find((i) => i.title === 'Waitlist')
      expect(waitlist).toBeDefined() // RECEPTIONIST is in waitlist roles
    }
  })

  it('DOCTOR does not see Waitlist subItem', () => {
    const nav = getNavigationForRole('DOCTOR')
    const care = nav.find((s) => s.title === 'Patient Care')!
    const appointments = care.items.find((i) => i.title === 'Appointments')
    if (appointments?.subItems) {
      const waitlist = appointments.subItems.find((i) => i.title === 'Waitlist')
      expect(waitlist).toBeUndefined()
    }
  })

  it('everyone sees Dashboard (no role restriction)', () => {
    const roles = ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'ACCOUNTANT', 'LAB_TECH']
    roles.forEach((role) => {
      const nav = getNavigationForRole(role)
      const overview = nav.find((s) => s.title === 'Overview')!
      expect(overview.items.map((i) => i.title)).toContain('Dashboard')
    })
  })
})

describe('getNavigationForTier', () => {
  it('returns the full role-filtered navigation in full tier', () => {
    const forRole = getNavigationForRole('ADMIN')
    expect(getNavigationForTier('ADMIN', 'full')).toEqual(forRole)
  })

  it('returns no ERP navigation at all in landing tier', () => {
    expect(getNavigationForTier('ADMIN', 'landing')).toEqual([])
  })

  it('returns no navigation in landing tier regardless of role', () => {
    expect(getNavigationForTier('DOCTOR', 'landing')).toEqual([])
    expect(getNavigationForTier('RECEPTIONIST', 'landing')).toEqual([])
  })
})

describe('role page guard', () => {
  it('limits a receptionist to the areas in their sidebar', async () => {
    const { isPathAllowedForRole } = await import('@/config/nav')
    expect(isPathAllowedForRole('RECEPTIONIST', '/patients/abc')).toBe(true)
    expect(isPathAllowedForRole('RECEPTIONIST', '/billing/invoices/new')).toBe(true)
    expect(isPathAllowedForRole('RECEPTIONIST', '/settings/password')).toBe(true)
    expect(isPathAllowedForRole('RECEPTIONIST', '/staff')).toBe(false)
    expect(isPathAllowedForRole('RECEPTIONIST', '/inventory')).toBe(false)
    expect(isPathAllowedForRole('ADMIN', '/staff')).toBe(true)
  })
})

describe('orthodontics (braces module) sidebar entry', () => {
  const titles = (role: string, modules?: any) =>
    getNavigationForRole(role, false, false, modules).flatMap((s) => s.items.map((i) => i.title))

  it('sits right after Assessment & Treatment and needs the braces module', () => {
    const all = titles('ADMIN')
    expect(all.indexOf('Orthodontics')).toBe(all.indexOf('Assessment & Treatment') + 1)
    expect(titles('ADMIN', ['patients', 'clinical', 'braces'])).toContain('Orthodontics')
    expect(titles('ADMIN', ['patients', 'clinical'])).not.toContain('Orthodontics')
  })
})

describe('Dr Addis reception scope', () => {
  const addis = 'Dr Addis Speciality Clinic'
  const titles = (role: string, clinic?: string) =>
    getNavigationForRole(role, false, false, undefined, clinic).flatMap((s) =>
      s.items.map((i) => i.title)
    )

  it('shows the Dr Addis receptionist only dashboard, patients, appointments, forms and billing', () => {
    expect(titles('RECEPTIONIST', addis)).toEqual([
      'Dashboard',
      'Patients',
      'Appointments',
      'Forms',
      'Billing',
    ])
  })

  it('leaves every other clinic and every other role at Dr Addis unchanged', () => {
    const other = titles('RECEPTIONIST', 'D/R Abiy Special Dental Clinic')
    expect(other).toEqual(titles('RECEPTIONIST'))
    for (const hidden of ['CRM', 'Communications', 'Orthodontics', 'Imaging'])
      expect(other).toContain(hidden)
    expect(titles('ADMIN', addis)).toEqual(titles('ADMIN'))
    expect(titles('DOCTOR', addis)).toEqual(titles('DOCTOR'))
  })

  it('blocks the pages of the hidden modules for the Dr Addis receptionist', async () => {
    const { isPathAllowedForRole } = await import('@/config/nav')
    for (const ok of [
      '/dashboard',
      '/patients/abc',
      '/appointments/queue',
      '/forms',
      '/billing/payments',
      '/settings/password',
    ])
      expect(isPathAllowedForRole('RECEPTIONIST', ok, addis)).toBe(true)
    for (const no of [
      '/crm',
      '/communications/sms',
      '/braces',
      '/imaging',
      '/lab',
      '/staff',
      '/reports',
      '/settings',
    ])
      expect(isPathAllowedForRole('RECEPTIONIST', no, addis)).toBe(false)
    expect(isPathAllowedForRole('RECEPTIONIST', '/crm', 'D/R Abiy Special Dental Clinic')).toBe(
      true
    )
  })
})
