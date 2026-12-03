/**
 * Ready-made disease lines a clinic can add to its OPD disease form with one click. The clinic can
 * always type its own instead (see ManageDiseases on the HMS page).
 *
 * - "paper": the dental lines of Golden Speciality Dental Clinic's own monthly OPD disease form, as
 *   read from the clinic's paper. DA07's name was unclear on the paper; "Infected root stumps" has no
 *   code written on it.
 * - "esv": the oral and dental entries (DA00-DA0Y) of the Ethiopia Simplified Version of ICD-11,
 *   Complete Edition, Chapter 13 (printed pages 66-68). Published by the South West Ethiopia
 *   Regional Health Bureau: https://swerhb.gov.et/fileadmin/user_upload/Complete_Edition_.pdf
 */
export type StandardDisease = { code: string; name: string; group: 'paper' | 'esv' }

const paper = (code: string, name: string): StandardDisease => ({ code, name, group: 'paper' })
const esv = (code: string, name: string): StandardDisease => ({ code, name, group: 'esv' })

export const STANDARD_DISEASES: StandardDisease[] = [
  paper('DA09.0', 'Pulpitis'),
  paper('DA0B', 'Gingival diseases'),
  paper('DA0E.5', 'Malocclusion'),
  paper('DA0C', 'Periodontal disease'),
  paper('DA09', 'Diseases of pulp or periapical tissues'),
  paper('DA0C.0', 'Acute periodontitis'),
  paper('DA08', 'Diseases of hard tissues of teeth'),
  paper('DA07.8', 'Impacted teeth'),
  paper('DA07', 'Disorders of tooth development or eruption'),
  paper('DA0A', 'Certain specified disorders of teeth or supporting structures'),
  paper('', 'Infected root stumps'),
  esv('DA00.0', 'Cheilitis'),
  esv('DA01.00', 'Leukoplakia'),
  esv('DA01.10', 'Oral aphthae or aphtha-like ulceration'),
  esv('DA01.11', 'Oral mucositis'),
  esv('DA01.15', 'Mouth ulcers'),
  esv('DA01.20', 'Giant cell granuloma, central'),
  esv('DA01.30', 'Cellulitis or abscess of soft tissues of the mouth'),
  esv('DA01.41', 'Denture hyperplasia'),
  esv('DA02.1', 'Xerostomia'),
  esv('DA03.0', 'Glossitis'),
  esv('DA03.1', 'Geographic tongue'),
  esv('DA03.5', 'Macroglossia'),
  esv('DA04.2', 'Sialoadenitis'),
  esv('DA04.3', 'Abscess of salivary gland'),
  esv('DA04.4', 'Sialolithiasis'),
  esv('DA04.5', 'Mucocele of salivary gland'),
  esv('DA05', 'Cysts of oral or facial-neck region'),
  esv('DA05.0', 'Developmental odontogenic cysts'),
  esv('DA05.1', 'Developmental nonodontogenic cysts of oral region'),
  esv('DA06.0', 'Inflammatory conditions of jaws'),
  esv('DA08.0', 'Dental caries'),
  esv('DA09.6', 'Periapical abscess'),
  esv('DA09.60', 'Periapical abscess with facial involvement'),
  esv('DA0C.31', 'Noma'),
  esv('DA0C.4', 'Abscess of periodontium'),
  esv('DA0D.1', 'Gingival enlargement'),
  esv('DA0E', 'Dentofacial anomalies'),
  esv('DA0E.0', 'Major anomalies of jaw size'),
  esv('DA0E.8', 'Temporomandibular joint disorders'),
  esv('DA0F', 'Sensory disturbances affecting orofacial complex'),
  esv('DA0Y', 'Other specified diseases or disorders of orofacial complex'),
]
