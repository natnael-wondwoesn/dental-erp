import { SiteHeader } from '@/components/site/site-header'
import { PublicBookingForm, PublicBookingIntro } from '@/components/site/public-booking-form'
import { prisma } from '@/lib/prisma'
import { resolveBookingDoctor } from '@/lib/public-booking-doctor'
import { publicBrand } from '@/lib/saas/public-brand'

export const dynamic = 'force-dynamic'

export default async function PublicBookingPage() {
  const profile = await publicBrand()
  const clinicSlug = profile?.slug || process.env.PUBLIC_BOOKING_CLINIC_SLUG || 'demo-dental-clinic'
  // One bookable doctor means nothing to choose: the form skips the doctor and the server uses that doctor.
  const hospital = await prisma.hospital.findUnique({
    where: { slug: clinicSlug },
    select: { id: true },
  })
  const singleDoctor = hospital ? Boolean(await resolveBookingDoctor(hospital.id)) : false

  return (
    <main className="marketing-page min-h-screen bg-[#eef4ff] text-[#10233f]">
      <div className="relative min-h-screen overflow-hidden px-5 pb-20 pt-36 sm:px-8 sm:pt-40">
        <SiteHeader />
        <div className="marketing-ambient marketing-ambient-one" aria-hidden="true" />
        <div className="relative z-10 mx-auto grid max-w-6xl gap-10 lg:grid-cols-[.78fr_1.22fr] lg:items-start">
          <PublicBookingIntro singleDoctor={singleDoctor} />
          <PublicBookingForm clinicSlug={clinicSlug} singleDoctor={singleDoctor} />
        </div>
      </div>
    </main>
  )
}
