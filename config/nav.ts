import { isBerhanuReception, isBerhanuBillingPage, isBerhanuInvoicePage } from '@/lib/clinic-flags'
import {
  LayoutDashboard,
  ListOrdered,
  Users,
  Calendar,
  Stethoscope,
  Receipt,
  Package,
  FlaskConical,
  UserCog,
  BarChart3,
  Settings,
  FileText,
  CreditCard,
  Shield,
  TrendingUp,
  MessageSquare,
  Pill,
  ClipboardList,
  ClipboardCheck,
  Building2,
  FileCheck,
  Heart,
  Crown,
  Gift,
  Share2,
  Clock,
  Link2,
  CalendarClock,
  Zap,
  Star,
  Cpu,
  DollarSign,
  Activity,
  Upload,
  BookOpen,
  WalletCards,
  Printer,
  Smile,
  ScanLine,
  type LucideIcon,
} from 'lucide-react'
import type { ProductTier } from '@/lib/product-tier'
import { isHiddenSegment, restrictedSegments, usesAbiyWorkflow } from '@/lib/clinic-flags'
import { modulesForPath, type ModuleId } from '@/lib/saas/catalog'

export interface NavItem {
  title: string
  href: string
  icon: LucideIcon
  roles?: string[]
  platformOwnerOnly?: boolean
  /** Listed only for clinics whose name passes. */
  onlyClinic?: (name: string | null | undefined) => boolean
  badge?: string
  subItems?: NavItem[]
}

export interface NavSection {
  title: string
  items: NavItem[]
}

export const navigation: NavSection[] = [
  {
    title: 'Overview',
    items: [
      {
        title: 'Dashboard',
        href: '/dashboard',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: 'Patient Care',
    items: [
      {
        title: 'Patients',
        href: '/patients',
        icon: Users,
      },
      {
        title: 'Treatment Queue',
        href: '/treatment-queue',
        icon: ListOrdered,
        roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST'],
        onlyClinic: usesAbiyWorkflow,
      },
      {
        title: 'Appointments',
        href: '/appointments',
        icon: Calendar,
        subItems: [
          {
            title: 'All Appointments',
            href: '/appointments',
            icon: Calendar,
          },
          {
            title: "Today's Queue",
            href: '/appointments/queue',
            icon: Clock,
            roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST'],
          },
          {
            title: 'Waitlist',
            href: '/appointments/waitlist',
            icon: Clock,
            roles: ['ADMIN', 'RECEPTIONIST'],
          },
        ],
      },
      {
        title: 'Assessment & Treatment',
        href: '/treatments',
        icon: Stethoscope,
        roles: ['ADMIN', 'DOCTOR'],
      },
      {
        // Shown only to clinics that have the Braces module (see modulesForPath).
        title: 'Orthodontics',
        href: '/braces',
        icon: Smile,
        roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST'],
      },
      {
        // Shown only to clinics that have the Imaging module (see modulesForPath).
        title: 'Imaging',
        href: '/imaging',
        icon: ScanLine,
        roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST'],
      },
      {
        // Shown only to clinics that have the HMS module (see modulesForPath).
        title: 'HMS Report',
        href: '/hms',
        icon: BarChart3,
        roles: ['ADMIN', 'DOCTOR'],
      },
      {
        title: 'Prescriptions',
        href: '/prescriptions',
        icon: ClipboardList,
        roles: ['ADMIN', 'DOCTOR'],
      },
      {
        title: 'Forms',
        href: '/forms',
        icon: FileCheck,
        roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST'],
        subItems: [
          {
            title: 'Forms workspace',
            href: '/forms',
            icon: FileCheck,
          },
          {
            title: 'Clinic printables',
            href: '/forms',
            icon: Printer,
          },
          {
            title: 'Medical certificates',
            href: '/forms/medical-certificates',
            icon: FileText,
          },
          {
            title: 'Prescription paper',
            href: '/prescriptions',
            icon: ClipboardList,
            roles: ['ADMIN', 'DOCTOR'],
          },
        ],
      },
      {
        title: 'Drug Catalog',
        href: '/medications',
        icon: Pill,
        roles: ['ADMIN', 'DOCTOR'],
      },
    ],
  },
  {
    title: 'Financial Management',
    items: [
      {
        title: 'Billing',
        href: '/billing',
        icon: Receipt,
        roles: ['ADMIN', 'ACCOUNTANT', 'RECEPTIONIST'],
        subItems: [
          {
            title: 'Overview',
            href: '/billing',
            icon: Receipt,
          },
          {
            title: 'Invoices',
            href: '/billing/invoices',
            icon: FileText,
          },
          {
            title: 'Payments',
            href: '/billing/payments',
            icon: CreditCard,
          },
          {
            title: 'Payment Plans',
            href: '/billing/payment-plans',
            icon: CalendarClock,
            roles: ['ADMIN', 'ACCOUNTANT', 'RECEPTIONIST'],
          },
          {
            title: 'Insurance Claims',
            href: '/billing/insurance',
            icon: Shield,
            roles: ['ADMIN', 'ACCOUNTANT'],
          },
          {
            title: 'Pre-Authorizations',
            href: '/billing/insurance/pre-auth',
            icon: FileCheck,
            roles: ['ADMIN', 'ACCOUNTANT'],
          },
          {
            title: 'Insurance Providers',
            href: '/billing/insurance/providers',
            icon: Building2,
            roles: ['ADMIN'],
          },
          {
            title: 'Financial Reports',
            href: '/billing/reports',
            icon: TrendingUp,
            roles: ['ADMIN', 'ACCOUNTANT'],
          },
        ],
      },
      {
        title: 'Accounting & Finance',
        href: '/finance',
        icon: WalletCards,
        roles: ['ADMIN', 'ACCOUNTANT'],
      },
    ],
  },
  {
    title: 'Engagement',
    items: [
      {
        title: 'CRM',
        href: '/crm',
        icon: Heart,
        roles: ['ADMIN', 'RECEPTIONIST'],
        subItems: [
          {
            title: 'Dashboard',
            href: '/crm',
            icon: Heart,
          },
          {
            title: 'Memberships',
            href: '/crm/memberships',
            icon: Crown,
          },
          {
            title: 'Loyalty',
            href: '/crm/loyalty',
            icon: Gift,
          },
          {
            title: 'Referrals',
            href: '/crm/referrals',
            icon: Share2,
          },
          {
            title: 'Segments',
            href: '/crm/segments',
            icon: Users,
            roles: ['ADMIN'],
          },
        ],
      },
    ],
  },
  {
    title: 'Operations',
    items: [
      {
        title: 'Inventory',
        href: '/inventory',
        icon: Package,
        roles: ['ADMIN'],
      },
      {
        title: 'Sterilization',
        href: '/sterilization',
        icon: Shield,
        roles: ['ADMIN', 'DOCTOR'],
        subItems: [
          {
            title: 'Dashboard',
            href: '/sterilization',
            icon: Shield,
          },
          {
            title: 'Instruments',
            href: '/sterilization/instruments',
            icon: Package,
          },
          {
            title: 'Cycle Logs',
            href: '/sterilization/logs',
            icon: ClipboardList,
          },
          {
            title: 'Compliance',
            href: '/sterilization/reports',
            icon: BarChart3,
            roles: ['ADMIN'],
          },
        ],
      },
      {
        title: 'Devices',
        href: '/devices',
        icon: Cpu,
        roles: ['ADMIN'],
      },
      {
        title: 'Dental Laboratory',
        href: '/lab',
        icon: FlaskConical,
        roles: ['ADMIN', 'DOCTOR', 'LAB_TECH'],
        subItems: [
          { title: 'Lab Orders', href: '/lab', icon: FlaskConical },
          { title: 'Lab Vendors', href: '/lab/vendors', icon: FlaskConical },
        ],
      },
      {
        title: 'Communications',
        href: '/communications',
        icon: MessageSquare,
        roles: ['ADMIN', 'RECEPTIONIST'],
        subItems: [
          {
            title: 'Send Messages',
            href: '/communications',
            icon: MessageSquare,
          },
          {
            title: 'Analytics',
            href: '/communications/analytics',
            icon: BarChart3,
            roles: ['ADMIN'],
          },
          {
            title: 'Automations',
            href: '/communications/automations',
            icon: Zap,
            roles: ['ADMIN'],
          },
          {
            title: 'Feedback',
            href: '/communications/feedback',
            icon: Star,
            roles: ['ADMIN'],
          },
        ],
      },
    ],
  },
  {
    title: 'Administration',
    items: [
      {
        title: 'Staff',
        href: '/staff',
        icon: UserCog,
        roles: ['ADMIN'],
        subItems: [
          {
            title: 'All Staff',
            href: '/staff',
            icon: UserCog,
          },
          {
            title: 'Attendance',
            href: '/staff/attendance',
            icon: Calendar,
          },
          {
            title: 'Leaves',
            href: '/staff/leaves',
            icon: Calendar,
          },
        ],
      },
      {
        title: 'Reports',
        href: '/reports',
        icon: BarChart3,
        roles: ['ADMIN', 'ACCOUNTANT', 'DOCTOR'],
        subItems: [
          {
            title: 'Overview',
            href: '/reports',
            icon: BarChart3,
          },
          {
            title: 'Audit Log',
            href: '/reports/audit-log',
            icon: Activity,
            roles: ['ADMIN'],
          },
        ],
      },
      {
        title: 'Settings',
        href: '/settings',
        icon: Settings,
        roles: ['ADMIN'],
        subItems: [
          {
            title: 'General',
            href: '/settings',
            icon: Settings,
          },
          {
            title: 'Setup Guide',
            href: '/settings/setup-guide',
            icon: BookOpen,
          },
          {
            title: 'Forms',
            href: '/settings/forms',
            icon: ClipboardCheck,
          },
          {
            title: 'Integrations',
            href: '/settings/integrations',
            icon: Link2,
          },
          {
            title: 'Pricing Advisor',
            href: '/settings/pricing',
            icon: DollarSign,
          },
          {
            title: 'Data Import',
            href: '/settings/import',
            icon: Upload,
          },
        ],
      },
      {
        title: 'Product Operations',
        href: '/owner',
        icon: Cpu,
        roles: ['ADMIN'],
        platformOwnerOnly: true,
      },
    ],
  },
]

export function getNavigationForRole(
  role: string,
  isPlatformOwner = false,
  isPlatformControlPlane = false,
  modules?: readonly ModuleId[],
  clinicName?: string | null
): NavSection[] {
  const restricted = restrictedSegments(role, clinicName)
  return navigation
    .map((section) => ({
      ...section,
      items: section.items
        .filter(
          (item) =>
            (!item.roles || item.roles.includes(role)) &&
            (!isBerhanuReception(role, clinicName) ||
              item.href === '/billing' ||
              !isBerhanuBillingPage(item.href)) &&
            (!item.platformOwnerOnly || isPlatformOwner) &&
            (!item.onlyClinic || item.onlyClinic(clinicName)) &&
            (!restricted || restricted.has(firstSegment(item.href))) &&
            !isHiddenSegment(role, clinicName, firstSegment(item.href)) &&
            (!isPlatformControlPlane || item.platformOwnerOnly) &&
            (!modules ||
              item.platformOwnerOnly ||
              modulesForPath(item.href)?.every((key) => modules.includes(key)))
        )
        .map((item) => ({
          ...item,
          href:
            isBerhanuReception(role, clinicName) && item.href === '/billing'
              ? '/billing/invoices'
              : role === 'DOCTOR' && item.title === 'Dashboard'
                ? '/doctor/dashboard'
                : item.href,
          subItems: item.subItems?.filter(
            (subItem) =>
              (!subItem.roles || subItem.roles.includes(role)) &&
              (!isBerhanuReception(role, clinicName) ||
                !isBerhanuBillingPage(subItem.href) ||
                isBerhanuInvoicePage(subItem.href)) &&
              (!restricted || restricted.has(firstSegment(subItem.href))) &&
              (!modules || modulesForPath(subItem.href)?.every((key) => modules.includes(key)))
          ),
        })),
    }))
    .filter((section) => section.items.length > 0)
}

/**
 * Navigation for a role within a tier.
 *
 * Presentation only. The landing tier's actual enforcement is proxy.ts,
 * which 404s these routes whether or not they appear in a menu.
 */
export function getNavigationForTier(
  role: string,
  tier: ProductTier,
  isPlatformOwner = false
): NavSection[] {
  if (tier === 'landing') return []
  return getNavigationForRole(role, isPlatformOwner)
}

const ALWAYS_ALLOWED_SEGMENTS = new Set(['dashboard', 'doctor', 'notifications', 'search', 'owner'])

function firstSegment(path: string) {
  return path.split('?')[0].split('/').filter(Boolean)[0] ?? ''
}

/** Top-level areas a role may open: whatever its sidebar offers, plus a few shared pages. */
export function allowedSegmentsForRole(role: string): Set<string> {
  const segments = new Set(ALWAYS_ALLOWED_SEGMENTS)
  for (const section of getNavigationForRole(role)) {
    for (const item of section.items) {
      segments.add(firstSegment(item.href))
      for (const sub of item.subItems ?? []) segments.add(firstSegment(sub.href))
    }
  }
  return segments
}

/** Page-level guard that mirrors the sidebar so hidden modules are not reachable by URL or tile. */
export function isPathAllowedForRole(
  role: string,
  path: string,
  clinicName?: string | null
): boolean {
  if (isBerhanuReception(role, clinicName) && isBerhanuBillingPage(path)) {
    return isBerhanuInvoicePage(path)
  }
  if (role === 'ADMIN') return !isHiddenSegment(role, clinicName, firstSegment(path))
  if (path === '/settings/password') return true
  const restricted = restrictedSegments(role, clinicName)
  if (restricted) return restricted.has(firstSegment(path))
  return allowedSegmentsForRole(role).has(firstSegment(path))
}
