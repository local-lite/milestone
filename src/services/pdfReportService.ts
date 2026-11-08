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

export interface MedicalReportData {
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

export function generateMedicalReportHtml(data: MedicalReportData): string {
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

  const nowFormatted = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const reportId = `KNDR-${child.name.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`;

  // Vitals calculations
  const sortedGrowth = [...growthRecords].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  // Vaccine calculations
  const completedVaccinesCount = vaccineRecords.filter(
    (v) => v.status === 'completed',
  ).length;

  // Milestone calculations
  const achievedMilestonesCount = milestoneRecords.filter(
    (m) => m.status === 'achieved',
  ).length;

  // Active meds
  const activeMeds = medications.filter((m) => m.isActive);

  // Erupted teeth
  const eruptedTeethCount = teethRecords.filter((t) => t.isErupted).length;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Pediatric Medical Record - ${escapeHtml(child.name)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 16mm 14mm 16mm 14mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0F172A;
      background-color: #FFFFFF;
      font-size: 11px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* Header Banner */
    .header-banner {
      background: linear-gradient(135deg, #0F172A 0%, #1E293B 100%);
      color: #FFFFFF;
      border-radius: 14px;
      padding: 20px 24px;
      margin-bottom: 16px;
      position: relative;
    }
    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid rgba(255, 255, 255, 0.15);
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .brand-logo {
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.5px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .brand-logo span {
      color: #38BDF8;
    }
    .report-meta {
      font-size: 9px;
      text-align: right;
      color: #94A3B8;
      line-height: 1.35;
    }
    .report-meta strong {
      color: #E2E8F0;
      font-family: monospace;
    }
    .header-main {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .patient-hero {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .avatar-circle {
      width: 56px;
      height: 56px;
      border-radius: 28px;
      background: linear-gradient(135deg, #0284C7 0%, #0369A1 100%);
      color: #FFFFFF;
      font-size: 24px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid rgba(255, 255, 255, 0.3);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    }
    .patient-title h1 {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.4px;
      color: #FFFFFF;
    }
    .patient-sub {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 4px;
      font-size: 11px;
      color: #CBD5E1;
    }
    .pill {
      background-color: rgba(255, 255, 255, 0.15);
      padding: 2px 8px;
      border-radius: 9999px;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.2px;
    }
    .pill-blue {
      background-color: #0284C7;
      color: #FFFFFF;
    }
    .pill-green {
      background-color: #059669;
      color: #FFFFFF;
    }
    .pill-red {
      background-color: #E11D48;
      color: #FFFFFF;
    }
    .pill-amber {
      background-color: #D97706;
      color: #FFFFFF;
    }

    /* Executive Metrics Grid */
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 16px;
    }
    .metric-card {
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 10px 12px;
      text-align: center;
    }
    .metric-val {
      font-size: 17px;
      font-weight: 800;
      color: #0F172A;
      letter-spacing: -0.2px;
    }
    .metric-label {
      font-size: 9px;
      font-weight: 600;
      color: #64748B;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      margin-top: 2px;
    }

    /* Section Styling */
    .section-block {
      margin-bottom: 14px;
      page-break-inside: avoid;
    }
    .section-title {
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #0F172A;
      padding-bottom: 4px;
      border-bottom: 2px solid #0284C7;
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .section-title .badge-count {
      font-size: 9px;
      font-weight: 700;
      background-color: #E0F2FE;
      color: #0284C7;
      padding: 2px 7px;
      border-radius: 9999px;
    }

    /* Info Table */
    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 10px 14px;
    }
    .info-item {
      display: flex;
      flex-direction: column;
    }
    .info-key {
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #64748B;
      margin-bottom: 2px;
    }
    .info-value {
      font-size: 11px;
      font-weight: 600;
      color: #0F172A;
    }

    /* Data Tables */
    table.clinical-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
      background-color: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      overflow: hidden;
    }
    table.clinical-table th {
      background-color: #F1F5F9;
      color: #334155;
      font-weight: 700;
      text-align: left;
      padding: 6px 8px;
      border-bottom: 1px solid #CBD5E1;
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    table.clinical-table td {
      padding: 6px 8px;
      border-bottom: 1px solid #E2E8F0;
      color: #1E293B;
      vertical-align: middle;
    }
    table.clinical-table tr:nth-child(even) td {
      background-color: #F8FAFC;
    }

    /* Status Badges */
    .status-badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.2px;
    }
    .status-completed {
      background-color: #DCFCE7;
      color: #166534;
    }
    .status-active {
      background-color: #DBEAFE;
      color: #1E40AF;
    }
    .status-due {
      background-color: #FEF3C7;
      color: #92400E;
    }
    .status-achieved {
      background-color: #DCFCE7;
      color: #15803D;
    }

    /* Cards Grid */
    .cards-2col {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }
    .encounter-card {
      border: 1px solid #E2E8F0;
      background-color: #FFFFFF;
      border-radius: 8px;
      padding: 8px 10px;
    }
    .encounter-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }
    .encounter-title {
      font-size: 11px;
      font-weight: 700;
      color: #0F172A;
    }
    .encounter-date {
      font-size: 9px;
      color: #64748B;
      font-weight: 600;
    }
    .encounter-body {
      font-size: 10px;
      color: #334155;
      line-height: 1.4;
    }

    /* Disclaimer & Footer */
    .report-footer {
      margin-top: 20px;
      padding-top: 12px;
      border-top: 1px dashed #CBD5E1;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 8.5px;
      color: #64748B;
      page-break-inside: avoid;
    }
    .disclaimer-text {
      max-width: 70%;
      line-height: 1.4;
    }
    .signature-box {
      text-align: right;
      width: 140px;
    }
    .signature-line {
      border-bottom: 1px solid #0F172A;
      height: 24px;
      margin-bottom: 3px;
    }

    .empty-note {
      padding: 8px 12px;
      background-color: #F8FAFC;
      border: 1px dashed #CBD5E1;
      border-radius: 6px;
      color: #64748B;
      font-style: italic;
      font-size: 10px;
    }
  </style>
</head>
<body>

  <!-- Header Banner -->
  <div class="header-banner">
    <div class="header-top">
      <div class="brand-logo">
        KINDER <span>HEALTH</span> DOSSIER
      </div>
      <div class="report-meta">
        <div>RECORD ID: <strong>${reportId}</strong></div>
        <div>ISSUED: <strong>${nowFormatted}</strong></div>
      </div>
    </div>

    <div class="header-main">
      <div class="patient-hero">
        <div class="avatar-circle">
          ${escapeHtml(child.name.charAt(0).toUpperCase())}
        </div>
        <div class="patient-title">
          <h1>${escapeHtml(child.name)}</h1>
          <div class="patient-sub">
            <span class="pill pill-blue">${escapeHtml(age.formatted)}</span>
            <span>•</span>
            <span>Born ${escapeHtml(child.birthDate)}</span>
            <span>•</span>
            <span style="text-transform: capitalize;">${escapeHtml(child.gender)}</span>
            ${
              child.bloodType
                ? `<span>•</span> <span class="pill pill-red">Blood: ${escapeHtml(child.bloodType)}</span>`
                : ''
            }
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Executive Health Metrics -->
  <div class="metrics-grid">
    <div class="metric-card">
      <div class="metric-val">${growthRecords.length}</div>
      <div class="metric-label">Growth Vitals</div>
    </div>
    <div class="metric-card">
      <div class="metric-val">${completedVaccinesCount}</div>
      <div class="metric-label">Vaccines Given</div>
    </div>
    <div class="metric-card">
      <div class="metric-val">${achievedMilestonesCount}</div>
      <div class="metric-label">Milestones Met</div>
    </div>
    <div class="metric-card">
      <div class="metric-val">${activeMeds.length}</div>
      <div class="metric-label">Active Meds</div>
    </div>
  </div>

  <!-- Section 1: Demographics & Critical Alerts -->
  <div class="section-block">
    <div class="section-title">
      <span>1. Demographics & Clinical Contacts</span>
    </div>
    <div class="info-grid">
      <div class="info-item">
        <span class="info-key">Primary Family Doctor</span>
        <span class="info-value">
          ${primaryDoc ? escapeHtml(primaryDoc.name) : child.pediatricianName ? `Dr. ${escapeHtml(child.pediatricianName)}` : 'Not specified'}
        </span>
      </div>
      <div class="info-item">
        <span class="info-key">Clinic / Practice</span>
        <span class="info-value">${escapeHtml(primaryDoc?.clinic || child.pediatricianClinic || 'Not specified')}</span>
      </div>
      <div class="info-item">
        <span class="info-key">Known Allergies / Alerts</span>
        <span class="info-value">
          ${
            child.allergies && child.allergies.length > 0
              ? `<span class="pill pill-red">${escapeHtml(child.allergies.join(', '))}</span>`
              : '<span class="pill pill-green">No Known Allergies (NKDA)</span>'
          }
        </span>
      </div>
      <div class="info-item">
        <span class="info-key">Clinical Contact Phone</span>
        <span class="info-value">
          ${escapeHtml(primaryDoc?.phone || child.pediatricianPhone || child.emergencyContact || 'Not specified')}
        </span>
      </div>
    </div>
  </div>

  <!-- Section 2: Growth & Anthropometrics -->
  <div class="section-block">
    <div class="section-title">
      <span>2. Growth Surveillance & Anthropometrics</span>
      <span class="badge-count">${growthRecords.length} records</span>
    </div>
    ${
      growthRecords.length === 0
        ? '<div class="empty-note">No anthropometric measurements logged yet.</div>'
        : `
      <table class="clinical-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Weight</th>
            <th>Height / Length</th>
            <th>Head Circ.</th>
            <th>Clinical Observations</th>
          </tr>
        </thead>
        <tbody>
          ${sortedGrowth
            .map(
              (g) => `
            <tr>
              <td><strong>${escapeHtml(g.date)}</strong></td>
              <td>${g.weightKg ? `${g.weightKg} kg (${(g.weightKg * 2.20462).toFixed(1)} lbs)` : '—'}</td>
              <td>${g.heightCm ? `${g.heightCm} cm (${(g.heightCm / 2.54).toFixed(1)} in)` : '—'}</td>
              <td>${g.headCircumferenceCm ? `${g.headCircumferenceCm} cm` : '—'}</td>
              <td>${escapeHtml(g.notes || 'Routine surveillance')}</td>
            </tr>
          `,
            )
            .join('')}
        </tbody>
      </table>
    `
    }
  </div>

  <!-- Section 3: Immunizations -->
  <div class="section-block">
    <div class="section-title">
      <span>3. Immunization Record (ACIP / WHO Schedule)</span>
      <span class="badge-count">${completedVaccinesCount} administered</span>
    </div>
    ${
      vaccineRecords.length === 0
        ? '<div class="empty-note">No immunization records logged yet.</div>'
        : `
      <table class="clinical-table">
        <thead>
          <tr>
            <th>Vaccine</th>
            <th>Schedule</th>
            <th>Administered</th>
            <th>Clinic / Lot #</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${vaccineRecords
            .map((rec) => {
              const def = VACCINES_CATALOG.find((v) => v.id === rec.vaccineId);
              const label = def ? def.name : rec.vaccineId;
              const due = def ? def.dueAgeLabel : 'Scheduled';
              return `
              <tr>
                <td><strong>${escapeHtml(label)}</strong></td>
                <td>${escapeHtml(due)}</td>
                <td>${escapeHtml(rec.administeredDate || '—')}</td>
                <td>${escapeHtml(rec.clinic || rec.batchLot || 'Standard Pediatric Clinic')}</td>
                <td>
                  <span class="status-badge ${
                    rec.status === 'completed'
                      ? 'status-completed'
                      : 'status-due'
                  }">
                    ${rec.status === 'completed' ? '✓ Completed' : escapeHtml(rec.status)}
                  </span>
                </td>
              </tr>
            `;
            })
            .join('')}
        </tbody>
      </table>
    `
    }
  </div>

  <!-- Section 4: Medications & Prescriptions -->
  <div class="section-block">
    <div class="section-title">
      <span>4. Medications & Pharmacotherapy</span>
      <span class="badge-count">${medications.length} total</span>
    </div>
    ${
      medications.length === 0
        ? '<div class="empty-note">No active or historical medications recorded.</div>'
        : `
      <table class="clinical-table">
        <thead>
          <tr>
            <th>Medication</th>
            <th>Dosage & Route</th>
            <th>Frequency</th>
            <th>Indication / Reason</th>
            <th>Period</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${medications
            .map(
              (m) => `
            <tr>
              <td><strong>${escapeHtml(m.name)}</strong></td>
              <td>${escapeHtml(m.dosage)} • ${escapeHtml(m.route)}</td>
              <td>${escapeHtml(m.frequency)}</td>
              <td>${escapeHtml(m.reason)}</td>
              <td>${escapeHtml(m.startDate)} ${m.endDate ? `to ${escapeHtml(m.endDate)}` : ''}</td>
              <td>
                <span class="status-badge ${m.isActive ? 'status-active' : 'status-completed'}">
                  ${m.isActive ? 'Active' : 'Completed'}
                </span>
              </td>
            </tr>
          `,
            )
            .join('')}
        </tbody>
      </table>
    `
    }
  </div>

  <!-- Section 5: Developmental Milestones -->
  <div class="section-block">
    <div class="section-title">
      <span>5. Developmental Milestones (CDC & AAP Revised)</span>
      <span class="badge-count">${achievedMilestonesCount} achieved</span>
    </div>
    ${
      milestoneRecords.length === 0
        ? '<div class="empty-note">No developmental milestone records logged yet.</div>'
        : `
      <table class="clinical-table">
        <thead>
          <tr>
            <th>Milestone</th>
            <th>Domain</th>
            <th>Age Tier</th>
            <th>Achieved Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${milestoneRecords
            .slice(0, 15) // Highlight relevant milestones
            .map((rec) => {
              const def = MILESTONES_CATALOG.find(
                (m) => m.id === rec.milestoneId,
              );
              const title = def ? def.title : rec.milestoneId;
              const cat = def ? def.category : 'General';
              const tier = def ? def.ageTierLabel : '—';
              return `
              <tr>
                <td><strong>${escapeHtml(title)}</strong></td>
                <td style="text-transform: capitalize;">${escapeHtml(cat)}</td>
                <td>${escapeHtml(tier)}</td>
                <td>${escapeHtml(rec.achievedDate || '—')}</td>
                <td>
                  <span class="status-badge ${
                    rec.status === 'achieved' ? 'status-achieved' : 'status-due'
                  }">
                    ${rec.status === 'achieved' ? '✓ Achieved' : escapeHtml(rec.status)}
                  </span>
                </td>
              </tr>
            `;
            })
            .join('')}
        </tbody>
      </table>
    `
    }
  </div>

  <!-- Section 6: Clinical Encounters & Doctor Visits -->
  ${
    doctorVisits.length > 0
      ? `
    <div class="section-block">
      <div class="section-title">
        <span>6. Clinical Encounters & Well-Child Visits</span>
        <span class="badge-count">${doctorVisits.length} visits</span>
      </div>
      <div class="cards-2col">
        ${doctorVisits
          .map(
            (v) => `
          <div class="encounter-card">
            <div class="encounter-header">
              <span class="encounter-title">${escapeHtml(v.reason)}</span>
              <span class="encounter-date">${escapeHtml(v.date)}</span>
            </div>
            <div class="encounter-body">
              <div><strong>Clinician:</strong> Dr. ${escapeHtml(v.pediatricianName)} (${escapeHtml(v.clinic)})</div>
              ${v.diagnosis ? `<div><strong>Assessment:</strong> ${escapeHtml(v.diagnosis)}</div>` : ''}
              ${v.instructions ? `<div><strong>Plan:</strong> ${escapeHtml(v.instructions)}</div>` : ''}
              ${v.followUpDate ? `<div><strong>Follow-up:</strong> ${escapeHtml(v.followUpDate)}</div>` : ''}
            </div>
          </div>
        `,
          )
          .join('')}
      </div>
    </div>
  `
      : ''
  }

  <!-- Section 7: Primary Dentition -->
  ${
    teethRecords.length > 0
      ? `
    <div class="section-block">
      <div class="section-title">
        <span>7. Primary Dentition Surveillance</span>
        <span class="badge-count">${eruptedTeethCount} / 20 teeth erupted</span>
      </div>
      <table class="clinical-table">
        <thead>
          <tr>
            <th>Tooth Name</th>
            <th>Jaw</th>
            <th>Eruption Window</th>
            <th>Status</th>
            <th>Eruption Date</th>
          </tr>
        </thead>
        <tbody>
          ${teethRecords
            .filter((t) => t.isErupted)
            .map((t) => {
              const def = PRIMARY_TEETH.find((pt) => pt.id === t.toothId);
              return `
              <tr>
                <td><strong>${escapeHtml(def ? def.name : t.toothId)}</strong></td>
                <td style="text-transform: capitalize;">${escapeHtml(def?.jaw || 'Primary')}</td>
                <td>${def ? `${def.typicalEruptionMonthRange[0]}–${def.typicalEruptionMonthRange[1]} mo` : '—'}</td>
                <td><span class="status-badge status-completed">✓ Erupted</span></td>
                <td>${escapeHtml(t.eruptedDate || 'Observed')}</td>
              </tr>
            `;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  `
      : ''
  }

  <!-- Section 8: Recent Symptoms -->
  ${
    symptomLogs.length > 0
      ? `
    <div class="section-block">
      <div class="section-title">
        <span>8. Symptom & Illness Journal</span>
        <span class="badge-count">${symptomLogs.length} logged</span>
      </div>
      <table class="clinical-table">
        <thead>
          <tr>
            <th>Timestamp</th>
            <th>Symptom</th>
            <th>Severity</th>
            <th>Temp</th>
            <th>Notes / Resolution</th>
          </tr>
        </thead>
        <tbody>
          ${symptomLogs
            .slice(0, 8)
            .map(
              (s) => `
            <tr>
              <td><strong>${escapeHtml(s.timestamp.slice(0, 10))}</strong></td>
              <td>${escapeHtml(s.symptomType)}</td>
              <td>
                <span class="status-badge ${
                  s.severity === 'Severe'
                    ? 'status-due'
                    : s.severity === 'Moderate'
                      ? 'status-active'
                      : 'status-completed'
                }">
                  ${escapeHtml(s.severity)}
                </span>
              </td>
              <td>${s.temperatureC ? `${s.temperatureC}°C (${((s.temperatureC * 9) / 5 + 32).toFixed(1)}°F)` : 'Normal'}</td>
              <td>${escapeHtml(s.notes)} ${s.resolved ? '• <em>(Resolved)</em>' : ''}</td>
            </tr>
          `,
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `
      : ''
  }

  <!-- Legal & Confidentiality Footer -->
  <div class="report-footer">
    <div class="disclaimer-text">
      <strong>CLINICAL NOTICE:</strong> This pediatric dossier is generated automatically via Milestone Health Tracker for personal health record keeping and developmental surveillance. It does not replace certified hospital medical records. All data remains encrypted and stored under the parent's control.
    </div>
    <div class="signature-box">
      <div class="signature-line"></div>
      <div>Verified Caregiver / Clinician</div>
    </div>
  </div>

</body>
</html>
  `;
}

function escapeHtml(str?: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Compiles and generates a styled medical report PDF file, then opens the native system share/save dialog.
 */
export async function generateAndShareMedicalReportPdf(
  data: MedicalReportData,
): Promise<{ uri: string }> {
  const html = generateMedicalReportHtml(data);
  const { uri } = await Print.printToFileAsync({ html });

  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable) {
    await Sharing.shareAsync(uri, {
      UTI: '.pdf',
      mimeType: 'application/pdf',
      dialogTitle: `${data.child.name}'s Medical Health Report`,
    });
  }

  return { uri };
}

/**
 * Directly prints the child's medical report via AirPrint (iOS) or Android Print Spooler.
 */
export async function printMedicalReport(
  data: MedicalReportData,
): Promise<void> {
  const html = generateMedicalReportHtml(data);
  await Print.printAsync({ html });
}
