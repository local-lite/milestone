import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { MILESTONES_CATALOG } from '../constants/milestonesData';
import { PRIMARY_TEETH } from '../constants/teethData';
import { VACCINES_CATALOG } from '../constants/vaccinesData';
import type {
  Child,
  ChildMilestoneRecord,
  ChildToothRecord,
  ChildVaccineRecord,
  DoctorVisit,
  FamilyDoctor,
  GrowthRecord,
  Medication,
  SymptomLog,
} from '../types';
import type { AgeBreakdown } from '../utils/age';

interface MedicalReportData {
  child: Child;
  age: AgeBreakdown;
  growthRecords: GrowthRecord[];
  vaccineRecords: ChildVaccineRecord[];
  medications: Medication[];
  milestoneRecords: ChildMilestoneRecord[];
  teethRecords: ChildToothRecord[];
  doctorVisits: DoctorVisit[];
  symptomLogs: SymptomLog[];
  doctors?: FamilyDoctor[];
}

const esc = (v?: string | number | null) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const table = (headers: string[], rows: string[][], empty: string) =>
  rows.length === 0
    ? `<p class="empty">${empty}</p>`
    : `<table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody></table>`;

function generateMedicalReportHtml(data: MedicalReportData): string {
  const {
    child,
    age,
    growthRecords,
    vaccineRecords,
    medications,
    milestoneRecords,
    teethRecords,
    doctorVisits,
    symptomLogs,
    doctors,
  } = data;

  const primaryDoc = doctors?.find((d) => d.isPrimary) || doctors?.[0];
  const completedVax = vaccineRecords.filter((v) => v.status === 'completed');
  const achievedMilestones = milestoneRecords.filter(
    (m) => m.status === 'achieved',
  );
  const eruptedTeeth = teethRecords.filter((t) => t.isErupted);
  const allergies = Array.isArray(child.allergies)
    ? child.allergies.join(', ')
    : '';

  const growthRows = [...growthRecords]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((g) => [
      g.date.slice(0, 10),
      g.weightKg ? `${g.weightKg} kg` : '—',
      g.heightCm ? `${g.heightCm} cm` : '—',
      g.headCircumferenceCm ? `${g.headCircumferenceCm} cm` : '—',
      g.notes || '—',
    ]);

  const vaccineRows = completedVax.map((rec) => {
    const def = VACCINES_CATALOG.find((v) => v.id === rec.vaccineId);
    return [
      def?.name || rec.vaccineId,
      def?.targetDisease || '—',
      rec.administeredDate?.slice(0, 10) || 'Recorded',
      rec.clinic || '—',
      rec.batchLot || '—',
    ];
  });

  const medRows = medications.map((m) => [
    m.name,
    m.dosage,
    m.frequency,
    m.reason,
    m.isActive ? 'Active' : 'Paused',
  ]);

  const milestoneRows = achievedMilestones.slice(0, 25).map((rec) => {
    const def = MILESTONES_CATALOG.find((m) => m.id === rec.milestoneId);
    return [
      def?.ageTierLabel || '—',
      def?.category || '—',
      def?.title || rec.milestoneId,
      rec.achievedDate?.slice(0, 10) || 'Achieved',
    ];
  });

  const visitRows = doctorVisits.map((v) => [
    v.date.slice(0, 10),
    v.reason,
    v.pediatricianName,
    v.clinic,
    v.diagnosis || '—',
  ]);

  const symptomRows = symptomLogs
    .slice(0, 15)
    .map((s) => [
      s.timestamp.slice(0, 10),
      s.symptomType,
      s.severity,
      s.temperatureC ? `${s.temperatureC}°C` : '—',
      s.notes,
    ]);

  const teethList = eruptedTeeth
    .map(
      (t) => PRIMARY_TEETH.find((pt) => pt.id === t.toothId)?.name || t.toothId,
    )
    .join(', ');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
    body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#0F172A;padding:24px;font-size:12px;line-height:1.45}
    h1{font-size:20px;margin:0 0 4px;color:#0284C7}
    h2{font-size:13px;margin:18px 0 6px;border-bottom:1px solid #E2E8F0;padding-bottom:4px;color:#0369A1;text-transform:uppercase;letter-spacing:.4px}
    .meta{color:#475569;margin-bottom:14px}
    .stats{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px}
    .stat{border:1px solid #E2E8F0;border-radius:8px;padding:8px 12px;min-width:110px;background:#F8FAFC}
    .stat b{display:block;font-size:15px;color:#0F172A}
    table{width:100%;border-collapse:collapse;margin-top:6px}
    th,td{border:1px solid #E2E8F0;padding:6px 8px;text-align:left;font-size:11px}
    th{background:#F1F5F9;font-weight:700}
    .empty{color:#64748B;font-style:italic;margin:4px 0}
    .footer{margin-top:22px;font-size:10px;color:#64748B;border-top:1px solid #E2E8F0;padding-top:8px}
  </style></head><body>
    <h1>Child Health Summary Report</h1>
    <div class="meta">
      <strong>${esc(child.name)}</strong> • Born ${esc(child.birthDate)} (${esc(age.formatted)}) • Gender: ${esc(child.gender)}
      ${child.bloodType ? ` • Blood Type: ${esc(child.bloodType)}` : ''}
      ${allergies ? `<br/><strong>Allergies:</strong> ${esc(allergies)}` : ''}
      ${primaryDoc ? `<br/><strong>Primary Doctor:</strong> ${esc(primaryDoc.name)}${primaryDoc.clinic ? ` (${esc(primaryDoc.clinic)})` : ''}${primaryDoc.phone ? ` • ${esc(primaryDoc.phone)}` : ''}` : ''}
    </div>

    <div class="stats">
      <div class="stat"><span>Vaccines</span><b>${completedVax.length} / ${VACCINES_CATALOG.length}</b></div>
      <div class="stat"><span>Milestones</span><b>${achievedMilestones.length} / ${MILESTONES_CATALOG.length}</b></div>
      <div class="stat"><span>Baby Teeth</span><b>${eruptedTeeth.length} / 20</b></div>
      <div class="stat"><span>Growth Logs</span><b>${growthRecords.length}</b></div>
      <div class="stat"><span>Medicines</span><b>${medications.length}</b></div>
    </div>

    <h2>Growth Measurements</h2>
    ${table(['Date', 'Weight', 'Height', 'Head Size', 'Notes'], growthRows, 'No growth measurements recorded yet.')}

    <h2>Completed Vaccines</h2>
    ${table(['Vaccine', 'Protects Against', 'Date', 'Clinic', 'Lot #'], vaccineRows, 'No vaccines recorded yet.')}

    <h2>Medicines &amp; Supplements</h2>
    ${table(['Medicine', 'Dose', 'Schedule', 'Reason', 'Status'], medRows, 'No medicines recorded.')}

    <h2>Doctor Visits</h2>
    ${table(['Date', 'Reason', 'Doctor', 'Clinic', 'Summary'], visitRows, 'No doctor visits recorded.')}

    <h2>Recent Symptoms</h2>
    ${table(['Date', 'Symptom', 'Strength', 'Temp', 'Notes'], symptomRows, 'No symptoms logged.')}

    <h2>Milestones Achieved (${achievedMilestones.length})</h2>
    ${table(['Age', 'Area', 'Milestone', 'Date'], milestoneRows, 'No milestones marked yet.')}

    <h2>Baby Teeth (${eruptedTeeth.length} of 20)</h2>
    <p>${teethList ? esc(teethList) : '<span class="empty">No baby teeth logged yet.</span>'}</p>

    <div class="footer">
      Generated by Milestone Health on ${new Date().toLocaleDateString()}. For everyday tracking and sharing with your doctor; not a substitute for medical advice.
    </div>
  </body></html>`;
}

export async function generateAndShareMedicalReportPdf(
  data: MedicalReportData,
): Promise<void> {
  const html = generateMedicalReportHtml(data);
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `${data.child.name} Health Summary`,
      UTI: 'com.adobe.pdf',
    });
  } else {
    await Print.printAsync({ html });
  }
}

export async function printMedicalReport(
  data: MedicalReportData,
): Promise<void> {
  await Print.printAsync({ html: generateMedicalReportHtml(data) });
}
