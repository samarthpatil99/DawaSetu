import { PickupReservation, ConsentLog, Prescription } from '../types';

/**
 * Deterministically generates a 21x21 QR-style matrix (with authentic 3-corner
 * finder patterns) derived from the token string so each reservation renders
 * a distinct visual token pass without external dependencies.
 */
export function buildDeterministicQrMatrix(token: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const drawFinder = (startRow: number, startCol: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[startRow + r][startCol + c] = isBorder || isInner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing strips
  for (let i = 8; i < size - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic hash seed from token
  let hash = 2166136261;
  for (let i = 0; i < token.length; i++) {
    hash ^= token.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isReserved = (r: number, c: number) => {
    if (r < 8 && c < 8) return true;
    if (r < 8 && c >= size - 8) return true;
    if (r >= size - 8 && c < 8) return true;
    if (r === 6 || c === 6) return true;
    return false;
  };

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isReserved(r, c)) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 28) % 2 === 0;
    }
  }

  return grid;
}

export function buildQrSvgMarkup(token: string, pixelSize: number = 140): string {
  const matrix = buildDeterministicQrMatrix(token);
  const size = matrix.length;
  const rects: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) {
        rects.push(`<rect x="${c + 1}" y="${r + 1}" width="1" height="1" fill="#0f172a"/>`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + 2} ${size + 2}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges"><rect width="${size + 2}" height="${size + 2}" fill="#ffffff"/>${rects.join('')}</svg>`;
}

function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates and downloads a clean, self-contained printable Counter Pickup Token Pass (HTML).
 */
export function downloadPickupTokenPass(reservation: PickupReservation): void {
  const qrSvg = buildQrSvgMarkup(reservation.qrToken, 148);
  const rowsHtml = reservation.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtml(item.medicineName)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:center;font-family:monospace;">${item.quantity}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;">₹${item.unitPrice}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-weight:700;">₹${item.unitPrice * item.quantity}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>MediFind India Pickup Pass - ${escapeHtml(reservation.reservationNumber)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px; }
    .card { max-width: 680px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06); }
    .header { background: #0f172a; color: #ffffff; padding: 24px 28px; display: flex; justify-content: space-between; align-items: center; }
    .badge { background: #059669; color: #ffffff; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 6px; letter-spacing: 0.04em; text-transform: uppercase; }
    .body { padding: 24px 28px; }
    .grid { display: flex; justify-content: space-between; gap: 24px; align-items: center; padding-bottom: 20px; border-bottom: 1px dashed #cbd5e1; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
    th { background: #f1f5f9; text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; color: #475569; }
    .notice { margin-top: 20px; padding: 12px 14px; border-radius: 10px; background: #fffbeb; border: 1px solid #fde68a; font-size: 12px; color: #92400e; }
    .footer { padding: 16px 28px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
    @media print { body { background: #ffffff; padding: 0; } .card { box-shadow: none; border: 1px solid #94a3b8; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;">MediFind<span style="color:#34d399;">.in</span> Counter Pickup Pass</div>
        <div style="font-size:12px;color:#94a3b8;margin-top:4px;">Zero Online Dispensing · Pay Directly at Licensed Pharmacy Counter</div>
      </div>
      <div class="badge">${escapeHtml(reservation.status.replace(/_/g, ' '))}</div>
    </div>
    <div class="body">
      <div class="grid">
        <div>
          <div style="font-size:11px;color:#64748b;text-transform:uppercase;font-weight:700;">Reservation Token</div>
          <div style="font-size:24px;font-weight:800;font-family:monospace;margin:4px 0;">#${escapeHtml(reservation.reservationNumber)}</div>
          <div style="font-size:14px;font-weight:700;margin-top:10px;">${escapeHtml(reservation.pharmacyName)}</div>
          <div style="font-size:12px;color:#475569;margin-top:2px;">${escapeHtml(reservation.pharmacyAddress)}</div>
          <div style="font-size:12px;color:#0f172a;font-family:monospace;margin-top:6px;">
            Phone: ${escapeHtml(reservation.pharmacyPhone)}${reservation.pharmacyDlNumber ? ` · DL: ${escapeHtml(reservation.pharmacyDlNumber)}` : ''}
          </div>
          <div style="font-size:12px;color:#475569;margin-top:8px;">
            Patient: <strong>${escapeHtml(reservation.customerName)}</strong> (${escapeHtml(reservation.customerPhone)})
          </div>
          <div style="font-size:11px;color:#059669;font-weight:600;margin-top:4px;">
            Reserved: ${escapeHtml(reservation.reservedAt)} · ${escapeHtml(reservation.expiresAt)}
          </div>
        </div>
        <div style="text-align:center;border:1px solid #e2e8f0;padding:10px;border-radius:12px;background:#ffffff;">
          ${qrSvg}
          <div style="font-family:monospace;font-size:10px;color:#64748b;margin-top:6px;">${escapeHtml(reservation.qrToken)}</div>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Medicine & Pack</th>
            <th style="text-align:center;">Qty</th>
            <th style="text-align:right;">Shelf Price</th>
            <th style="text-align:right;">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          <tr>
            <td colspan="3" style="padding:12px;text-align:right;font-weight:700;color:#0f172a;">Total Payable at Pharmacy Counter:</td>
            <td style="padding:12px;text-align:right;font-family:monospace;font-size:16px;font-weight:800;color:#059669;">₹${reservation.totalAmount}</td>
          </tr>
        </tbody>
      </table>
      ${
        reservation.prescriptionRequired
          ? `<div class="notice"><strong>Schedule H / H1 Statutory Checklist:</strong> Please carry your original signed doctor's prescription (paper or valid e-Rx). The registered pharmacist will verify and stamp it before dispensing.</div>`
          : ''
      }
    </div>
    <div class="footer">
      <span>Generated via MediFind India · CDSCO & DPDP Act 2023 Compliant</span>
      <span>Print or show on mobile at counter</span>
    </div>
  </div>
</body>
</html>`;

  triggerFileDownload(
    `MediFind-Pass-${reservation.reservationNumber}.html`,
    html,
    'text/html;charset=utf-8'
  );
}

/**
 * Generates and downloads a printable DPDP Privacy & Prescription Audit Report (HTML).
 */
export function downloadPrintableAuditSummary(options: {
  logs: ConsentLog[];
  prescriptions: Prescription[];
  userName: string;
}): void {
  const rxHtml =
    options.prescriptions.length === 0
      ? `<p style="font-size:12px;color:#64748b;">No active prescriptions stored on device.</p>`
      : options.prescriptions
          .map(
            (rx) => `
      <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;margin-bottom:10px;">
        <div style="font-weight:700;font-size:13px;">${escapeHtml(rx.patientName)} — ${escapeHtml(rx.doctorName)}</div>
        <div style="font-size:11px;color:#64748b;margin-top:2px;">${escapeHtml(rx.hospitalOrClinic)} · Uploaded: ${escapeHtml(rx.uploadedAt)} · Hash: <span style="font-family:monospace;">${escapeHtml(rx.encryptedHash)}</span></div>
        <div style="font-size:12px;margin-top:6px;">Medicines: ${rx.extractedMedicines.map((m) => `${escapeHtml(m.name)} (${escapeHtml(m.strength)}, ${escapeHtml(m.scheduleType)})`).join(', ')}</div>
      </div>`
          )
          .join('');

  const logRows = options.logs
    .map(
      (log) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-size:11px;white-space:nowrap;">${escapeHtml(log.timestamp)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;font-size:11px;text-transform:uppercase;">${escapeHtml(log.action.replace(/_/g, ' '))}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:12px;">${escapeHtml(log.details)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-size:11px;">${escapeHtml(log.ipMasked)}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>MediFind India - DPDP Consent & Rx Audit Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; padding: 32px; background: #ffffff; max-width: 860px; margin: 0 auto; }
    h1 { font-size: 22px; margin-bottom: 4px; }
    h2 { font-size: 15px; margin-top: 24px; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th { text-align: left; background: #f1f5f9; padding: 8px 10px; font-size: 11px; text-transform: uppercase; color: #475569; }
  </style>
</head>
<body>
  <h1>MediFind India — DPDP Act 2023 Consent & Prescription Audit</h1>
  <div style="font-size:12px;color:#475569;">Account Holder: <strong>${escapeHtml(options.userName)}</strong> · Generated: ${escapeHtml(new Date().toLocaleString('en-IN'))}</div>
  <h2>Encrypted Prescription Vault Summary (${options.prescriptions.length})</h2>
  ${rxHtml}
  <h2>Immutable Consent & Pharmacy Access Audit Log (${options.logs.length})</h2>
  <table>
    <thead>
      <tr><th>Timestamp</th><th>Action</th><th>Details</th><th>Origin IP</th></tr>
    </thead>
    <tbody>${logRows}</tbody>
  </table>
</body>
</html>`;

  triggerFileDownload(
    `MediFind-DPDP-Audit-${Date.now()}.html`,
    html,
    'text/html;charset=utf-8'
  );
}
