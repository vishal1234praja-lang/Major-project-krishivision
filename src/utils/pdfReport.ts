import { jsPDF } from 'jspdf';
import type { DetectionRecord } from '../types/krishi';

export function downloadDetectionPdfReport(
  record: DetectionRecord,
  farmerName?: string,
) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  const maxTextWidth = pageWidth - margin * 2;
  let y = 52;

  // Header band
  doc.setFillColor(22, 91, 58);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('KrishiVision', margin, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(
    'AI Crop Disease Detection & Smart Farming Advisory Report',
    margin,
    60,
  );
  doc.text(`Report #KV-${record.id}`, pageWidth - margin, 40, { align: 'right' });
  doc.text(
    new Date(record.createdAt).toLocaleString(),
    pageWidth - margin,
    60,
    { align: 'right' },
  );

  y = 118;
  doc.setTextColor(20, 34, 27);

  // Summary block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Diagnosis Summary', margin, y);
  y += 18;

  doc.setDrawColor(220, 228, 221);
  doc.line(margin, y - 8, pageWidth - margin, y - 8);

  const metaRows: Array<[string, string]> = [
    ['Farmer / Account', farmerName || record.userName || 'Registered Farmer'],
    ['Crop Identified', record.cropName],
    ['Health Status', record.isHealthy ? 'Healthy Foliage' : 'Disease Detected'],
    ['Predicted Condition', record.predictedDisease],
    ['Confidence Score', `${record.confidenceScore.toFixed(1)}%`],
    ['Estimated Severity', record.severity],
    ['Advisory Source', record.advisorySource],
  ];

  doc.setFontSize(10.5);
  for (const [label, value] of metaRows) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(79, 99, 88);
    doc.text(`${label}:`, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(20, 34, 27);
    doc.text(value, margin + 145, y);
    y += 18;
  }

  y += 10;

  const addSection = (title: string, body: string) => {
    if (y > 700) {
      doc.addPage();
      y = 56;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(22, 91, 58);
    doc.text(title, margin, y);
    y += 15;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(31, 41, 55);
    const lines = doc.splitTextToSize(body || 'Not recorded.', maxTextWidth);
    for (const line of lines) {
      if (y > 760) {
        doc.addPage();
        y = 56;
      }
      doc.text(line, margin, y);
      y += 14;
    }
    y += 12;
  };

  addSection('Visual Assessment & Biology', record.aiSummary);
  addSection('Observed Leaf Symptoms', record.visibleSymptoms);
  addSection('Recommended Treatment & Management', record.recommendedTreatment);
  addSection('Preventive Measures', record.preventionMethods);

  if (record.imageQualityNote) {
    addSection('Image Quality & Confidence Notes', record.imageQualityNote);
  }

  // Safety disclaimer footer
  if (y > 720) {
    doc.addPage();
    y = 56;
  }
  doc.setDrawColor(220, 228, 221);
  doc.line(margin, y, pageWidth - margin, y);
  y += 16;
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  const disclaimer = doc.splitTextToSize(
    'Agronomic Safety Notice: KrishiVision combines AI visual screening with curated Integrated Pest Management (IPM) references. It does not prescribe commercial pesticide dosages. Always confirm chemical interventions with a certified local agricultural extension officer or Krishi Vigyan Kendra (KVK).',
    maxTextWidth,
  );
  doc.text(disclaimer, margin, y);

  const safeSlug = `${record.cropName}_${record.predictedDisease}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');
  doc.save(`KrishiVision_Report_${record.id}_${safeSlug}.pdf`);
}
