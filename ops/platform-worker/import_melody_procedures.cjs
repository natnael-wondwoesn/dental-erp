// One-time, idempotent Melody clinic procedure catalog import (price list photographed at the clinic).
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()
const hospitalId = process.argv[2]

if (!hospitalId) {
  console.error('Hospital id is required')
  process.exit(2)
}

const catalog = [
  ['MEL-001', 'Card', 'DIAGNOSTIC', 600],
  ['MEL-002', 'X-ray', 'DIAGNOSTIC', 1000],
  ['MEL-003', 'Normal Scaling', 'PREVENTIVE', 3000],
  ['MEL-004', 'Deep Scaling', 'PERIODONTIC', 4000],
  ['MEL-005', 'Bleaching (full arch)', 'COSMETIC', 18000],
  ['MEL-006', 'Bleaching (single tooth)', 'COSMETIC', 10000],
  ['MEL-007', 'Extraction (adult molar)', 'ORAL_SURGERY', 3000],
  ['MEL-008', 'Extraction (anterior)', 'ORAL_SURGERY', 2500],
  ['MEL-009', 'Wisdom Tooth Extraction', 'ORAL_SURGERY', 9000],
  ['MEL-010', 'Fully Impacted Extraction', 'ORAL_SURGERY', 10000],
  ['MEL-011', 'Extraction (pediatric)', 'ORAL_SURGERY', 1500],
  ['MEL-012', 'Scaling (pediatric)', 'PREVENTIVE', 1500],
  ['MEL-013', 'Clear Aligner / Invisalign', 'ORTHODONTIC', 120000],
  ['MEL-014', 'Braces with Metal (per arch)', 'ORTHODONTIC', 18000],
  ['MEL-015', 'Braces with Ceramic (per arch)', 'ORTHODONTIC', 25000],
  ['MEL-016', 'Removable Retainer (per arch)', 'ORTHODONTIC', 4000],
  ['MEL-017', 'Fixed Retainer (per arch)', 'ORTHODONTIC', 4000],
  ['MEL-018', 'Palatal Expander', 'ORTHODONTIC', 17000],
  ['MEL-019', 'Braces Removal', 'ORTHODONTIC', 6000],
  ['MEL-020', 'Zirconia', 'PROSTHODONTIC', 18000],
  ['MEL-021', 'Metal Ceramic', 'PROSTHODONTIC', 12000],
  ['MEL-022', 'Chromo Cobalt', 'PROSTHODONTIC', 7000],
  ['MEL-023', 'Acrylic', 'PROSTHODONTIC', 5000],
  ['MEL-024', 'Cementation', 'PROSTHODONTIC', 4000],
  ['MEL-025', 'Pink', 'PROSTHODONTIC', 1000],
  ['MEL-026', 'Full Denture (per arch)', 'PROSTHODONTIC', 35000],
  ['MEL-027', 'Partial Denture', 'PROSTHODONTIC', 30000],
  ['MEL-028', 'Root Canal Treatment (posterior)', 'ENDODONTIC', 8000],
  ['MEL-029', 'Root Canal Treatment (anterior)', 'ENDODONTIC', 7000],
  ['MEL-030', 'Root Canal Treatment (pediatric)', 'ENDODONTIC', 3500],
  ['MEL-031', 'Filling (adult)', 'RESTORATIVE', 6000],
  ['MEL-032', 'Filling (pediatric)', 'RESTORATIVE', 2500],
  ['MEL-033', 'Frenectomy', 'ORAL_SURGERY', 9000],
  ['MEL-034', 'Apicectomy', 'ORAL_SURGERY', 10000],
  ['MEL-035', 'Gingivectomy', 'ORAL_SURGERY', 5000],
  ['MEL-036', 'Implant', 'ORAL_SURGERY', 100000],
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
