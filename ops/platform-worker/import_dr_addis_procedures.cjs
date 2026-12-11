// One-time, idempotent Dr Addis Speciality Clinic procedure catalog import (price list supplied by the clinic as a Word document).
// Prices are as written there; the document's three typed-with-dots prices (3.500.00, 3.000.00, 1.500.00) are read as 3,500, 3,000 and 1,500.
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()
const hospitalId = process.argv[2]

if (!hospitalId) {
  console.error('Hospital id is required')
  process.exit(2)
}

const catalog = [
  ['DRA-001', 'Teeth whitening', 'COSMETIC', 20000],
  ['DRA-002', 'Dental bonding for chips/cracks', 'COSMETIC', 2000],
  ['DRA-003', 'Gum contouring and smile makeovers', 'COSMETIC', 3000],
  ['DRA-004', 'Porcelain or zirconium', 'PROSTHODONTIC', 20000],
  ['DRA-005', 'Ceramic', 'PROSTHODONTIC', 8000],
  ['DRA-006', 'Metal alloys', 'PROSTHODONTIC', 6500],
  ['DRA-007', 'Composite resin', 'PROSTHODONTIC', 4000],
  ['DRA-008', 'Complete dentures (per unit)', 'PROSTHODONTIC', 3000],
  ['DRA-009', 'Partial dentures (per unit)', 'PROSTHODONTIC', 3000],
  ['DRA-010', 'Implant-supported dentures', 'PROSTHODONTIC', 80000],
  ['DRA-011', 'Flexible dentures', 'PROSTHODONTIC', 6500],
  ['DRA-012', 'Porcelain or zirconium veneer', 'PROSTHODONTIC', 25000],
  ['DRA-013', 'Composite veneer', 'PROSTHODONTIC', 4000],
  ['DRA-014', 'Tooth extractions (simple and surgical)', 'ORAL_SURGERY', 2000],
  ['DRA-015', 'Wisdom teeth removal', 'ORAL_SURGERY', 3500],
  ['DRA-016', 'Dental implant placement', 'ORAL_SURGERY', 60000],
  ['DRA-017', 'Bone grafting and sinus lifts', 'ORAL_SURGERY', 25000],
  ['DRA-018', 'Denture adjustments and repairs', 'ORAL_SURGERY', 10000],
  ['DRA-019', 'Scaling and root planing (deep cleaning)', 'PERIODONTIC', 2500],
  ['DRA-020', 'Gum graft surgery for recession', 'PERIODONTIC', 10000],
  ['DRA-021', 'Periodontal disease management', 'PERIODONTIC', 2000],
  ['DRA-022', 'Root canal therapy', 'ENDODONTIC', 3000],
  ['DRA-023', 'Pulpotomy/pulpectomy', 'ENDODONTIC', 2000],
  ['DRA-024', 'Treatment for dental abscesses', 'ENDODONTIC', 2500],
  ['DRA-025', 'Metal braces', 'ORTHODONTIC', 20000],
  ['DRA-026', 'Clear aligners (Invisalign, ClearCorrect)', 'ORTHODONTIC', 150000],
  ['DRA-027', 'Ceramic braces', 'ORTHODONTIC', 20000],
  ['DRA-028', 'Lingual braces', 'ORTHODONTIC', 30000],
  ['DRA-029', 'Retainers', 'ORTHODONTIC', 2000],
  ['DRA-030', 'Space maintainers', 'ORTHODONTIC', 4000],
  ['DRA-031', 'Dental fillings (composite)', 'RESTORATIVE', 3500],
  ['DRA-032', 'Crowns (caps) and bridges (ceramics)', 'RESTORATIVE', 7000],
  ['DRA-033', 'Inlays and onlays', 'RESTORATIVE', 10000],
  ['DRA-034', 'Child-friendly exams and cleanings', 'PREVENTIVE', 500],
  ['DRA-035', 'Habit counseling (thumb-sucking, pacifiers)', 'PREVENTIVE', 3000],
  ['DRA-036', 'Early orthodontic assessments', 'PREVENTIVE', 1000],
  ['DRA-037', 'Milk teeth extraction', 'ORAL_SURGERY', 500],
  ['DRA-038', 'Pulpotomy (pediatric)', 'ENDODONTIC', 1500],
  ['DRA-039', 'Treatment for knocked-out/broken teeth', 'EMERGENCY', 2000],
  ['DRA-040', 'Severe toothache or infection management', 'EMERGENCY', 1500],
  ['DRA-041', 'Emergency repairs for restorations', 'EMERGENCY', 5000],
  ['DRA-042', 'Custom occlusal splints', 'PROSTHODONTIC', 2000],
  ['DRA-043', 'Night guards for bruxism', 'PROSTHODONTIC', 4000],
  ['DRA-044', 'Digital X-rays and 3D imaging (CBCT scans)', 'DIAGNOSTIC', 2000],
  ['DRA-045', 'Intraoral cameras and digital impressions', 'DIAGNOSTIC', 500],
  ['DRA-046', 'Treatment for halitosis (bad breath)', 'PREVENTIVE', 5000],
]

async function main() {
  const clinic = await prisma.hospital.findUnique({
    where: { id: hospitalId },
    select: { id: true },
  })
  if (!clinic) throw new Error('Clinic not found')

  const results = await prisma.$transaction(async (tx) => {
    const changed = []
    for (const [code, name, category, basePrice] of catalog) {
      const existing = await tx.procedure.findFirst({ where: { hospitalId, name } })
      if (existing) {
        const procedure = await tx.procedure.update({
          where: { id: existing.id },
          data: { category, basePrice, isActive: true },
        })
        changed.push({ action: 'updated', ...procedure })
      } else {
        const procedure = await tx.procedure.upsert({
          where: { hospitalId_code: { hospitalId, code } },
          update: { name, category, basePrice, isActive: true },
          create: {
            hospitalId,
            code,
            name,
            category,
            basePrice,
            defaultDuration: 30,
            isActive: true,
          },
        })
        changed.push({ action: 'created', ...procedure })
      }
    }
    return changed
  })

  console.log(
    JSON.stringify({
      count: results.length,
      created: results.filter((item) => item.action === 'created').length,
      updated: results.filter((item) => item.action === 'updated').length,
      procedures: results.map(({ code, name, category, basePrice }) => ({
        code,
        name,
        category,
        basePrice: String(basePrice),
      })),
    })
  )
}

main()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
