import type { AttachmentItem } from '../pages/issues/IssueDetailPage';

function createSvgDataUrl(svgString: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString.trim())}`;
}

function createTextDataUrl(content: string, mime: string = 'text/plain'): string {
  return `data:${mime};charset=utf-8,${encodeURIComponent(content.trim())}`;
}

export const DEFAULT_DEMO_ATTACHMENTS: Record<string, AttachmentItem[]> = {
  // =========================================================================
  // PROJ-AE01: Aegis Financial Settlement Gateway
  // =========================================================================
  'PROJ-AE01_1': [
    {
      id: 'att-ae01-1-img',
      name: 'ledger_deadlock_trace_graph.svg',
      sizeLabel: '28 KB',
      dateLabel: '09 Oct 2026',
      kind: 'image',
      mimeType: 'image/svg+xml',
      dataUrl: createSvgDataUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="100%" height="100%">
          <rect width="800" height="450" fill="#0d1117" rx="12" />
          <text x="40" y="45" fill="#f0f6fc" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="18" font-weight="bold">Aegis Ledger — Concurrent Partial Refund Lock Contention</text>
          <text x="40" y="70" fill="#8b949e" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="12">PostgreSQL PgBouncer Connection Pool · Double-Entry Race Simulation</text>
          
          <!-- Timeline Axis -->
          <line x1="60" y1="120" x2="740" y2="120" stroke="#30363d" stroke-width="2" stroke-dasharray="4" />
          <text x="60" y="105" fill="#58a6ff" font-family="monospace" font-size="11">T0: Ingestion</text>
          <text x="280" y="105" fill="#d29922" font-family="monospace" font-size="11">T1: Concurrent Tx 1 &amp; 2</text>
          <text x="560" y="105" fill="#f85149" font-family="monospace" font-size="11">T2: Race Window</text>
          <text x="700" y="105" fill="#3fb950" font-family="monospace" font-size="11">T3: Serialized Lock</text>

          <!-- Transaction 1 Box -->
          <rect x="80" y="150" width="280" height="90" rx="8" fill="#161b22" stroke="#58a6ff" stroke-width="1.5" />
          <text x="100" y="180" fill="#58a6ff" font-family="sans-serif" font-size="14" font-weight="600">Thread 1: POST /refund/part_1</text>
          <text x="100" y="202" fill="#c9d1d9" font-family="monospace" font-size="11">READ omnibus_balance = $50,000</text>
          <text x="100" y="222" fill="#8b949e" font-family="monospace" font-size="10.5">Acquires advisory lock: SUCCESS</text>

          <!-- Transaction 2 Box (Race) -->
          <rect x="420" y="150" width="320" height="90" rx="8" fill="#161b22" stroke="#f85149" stroke-width="1.5" />
          <text x="440" y="180" fill="#f85149" font-family="sans-serif" font-size="14" font-weight="600">Thread 2: POST /refund/part_2</text>
          <text x="440" y="202" fill="#c9d1d9" font-family="monospace" font-size="11">READ stale version_id = 42</text>
          <text x="440" y="222" fill="#f85149" font-family="monospace" font-size="10.5">LOCK WAIT / TIMEOUT (No SELECT FOR UPDATE)</text>

          <!-- Resolution Diagram -->
          <rect x="80" y="270" width="660" height="140" rx="8" fill="#161b22" stroke="#3fb950" stroke-width="1.5" />
          <text x="100" y="300" fill="#3fb950" font-family="sans-serif" font-size="14" font-weight="600">Remediation Architecture: Redis Idempotency + Strict Advisory Row Locks</text>
          <line x1="100" y1="315" x2="720" y2="315" stroke="#30363d" stroke-width="1" />
          
          <rect x="100" y="335" width="180" height="55" rx="6" fill="#0d1117" stroke="#30363d" />
          <text x="115" y="358" fill="#f0f6fc" font-family="sans-serif" font-size="11" font-weight="600">1. Distributed Lock</text>
          <text x="115" y="375" fill="#8b949e" font-family="monospace" font-size="10">Redis redlock (250ms)</text>

          <text x="295" y="365" fill="#8b949e" font-size="16">→</text>

          <rect x="320" y="335" width="180" height="55" rx="6" fill="#0d1117" stroke="#30363d" />
          <text x="335" y="358" fill="#f0f6fc" font-family="sans-serif" font-size="11" font-weight="600">2. DB Row Lock</text>
          <text x="335" y="375" fill="#8b949e" font-family="monospace" font-size="10">SELECT FOR UPDATE</text>

          <text x="515" y="365" fill="#8b949e" font-size="16">→</text>

          <rect x="540" y="335" width="180" height="55" rx="6" fill="#0d1117" stroke="#30363d" />
          <text x="555" y="358" fill="#f0f6fc" font-family="sans-serif" font-size="11" font-weight="600">3. Journal Commit</text>
          <text x="555" y="375" fill="#8b949e" font-family="monospace" font-size="10">Delta = $0 (Balanced)</text>
        </svg>
      `),
    },
    {
      id: 'att-ae01-1-log',
      name: 'pg_stat_activity_deadlock_dump.log',
      sizeLabel: '14.2 KB',
      dateLabel: '09 Oct 2026',
      kind: 'file',
      mimeType: 'text/plain',
      textContent: `[2026-10-09 14:28:11.402 UTC] pid=29104 client=10.0.4.12:44921 database=aegis_settlement_prod
LOG:  process 29104 acquired ExclusiveLock on advisory lock [classid=16384, objid=9942104] in 1.482 ms
CONTEXT:  SQL statement "SELECT pg_advisory_xact_lock(account_uuid_hash, tx_partition_id);"

[2026-10-09 14:28:11.405 UTC] pid=29112 client=10.0.4.15:44988 database=aegis_settlement_prod
ERROR:  deadlock detected
DETAIL:  Process 29112 waits for ShareLock on transaction 98402148; blocked by process 29104.
Process 29104 waits for ExclusiveLock on tuple (482, 14) of relation "omnibus_settlement_ledger"; blocked by process 29112.
HINT:  See server log for query details.
QUERY:  UPDATE omnibus_settlement_ledger 
        SET current_balance = current_balance - 4250.00, version_id = version_id + 1
        WHERE account_uuid = 'acct_01HZX8921KLM' AND version_id = 42;
STATEMENT:  POST /v3/settlements/refund - parent_tx_id="tx_visa_98402148"
[2026-10-09 14:28:11.409 UTC] pid=29112 ROLLBACK TRANSACTION (failed with sqlstate 40P01)`,
      dataUrl: createTextDataUrl(`[2026-10-09 14:28:11.402 UTC] pid=29104 client=10.0.4.12:44921 database=aegis_settlement_prod
LOG:  process 29104 acquired ExclusiveLock on advisory lock [classid=16384, objid=9942104] in 1.482 ms
CONTEXT:  SQL statement "SELECT pg_advisory_xact_lock(account_uuid_hash, tx_partition_id);"

[2026-10-09 14:28:11.405 UTC] pid=29112 client=10.0.4.15:44988 database=aegis_settlement_prod
ERROR:  deadlock detected
DETAIL:  Process 29112 waits for ShareLock on transaction 98402148; blocked by process 29104.
Process 29104 waits for ExclusiveLock on tuple (482, 14) of relation "omnibus_settlement_ledger"; blocked by process 29112.
HINT:  See server log for query details.
QUERY:  UPDATE omnibus_settlement_ledger 
        SET current_balance = current_balance - 4250.00, version_id = version_id + 1
        WHERE account_uuid = 'acct_01HZX8921KLM' AND version_id = 42;
STATEMENT:  POST /v3/settlements/refund - parent_tx_id="tx_visa_98402148"
[2026-10-09 14:28:11.409 UTC] pid=29112 ROLLBACK TRANSACTION (failed with sqlstate 40P01)`),
    },
  ],

  'PROJ-AE01_2': [
    {
      id: 'att-ae01-2-img',
      name: 'iso20022_camt053_pipeline_architecture.svg',
      sizeLabel: '22 KB',
      dateLabel: '10 Oct 2026',
      kind: 'image',
      mimeType: 'image/svg+xml',
      dataUrl: createSvgDataUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" width="100%" height="100%">
          <rect width="800" height="400" fill="#0b0f19" rx="10" />
          <text x="35" y="40" fill="#ffffff" font-family="sans-serif" font-size="17" font-weight="bold">ISO 20022 camt.053 Ingestion &amp; Automated Reconciliation</text>
          <text x="35" y="65" fill="#94a3b8" font-family="sans-serif" font-size="12">Partner SFTP → Streaming SAX XML → Fuzzy Match Engine → Ledger Post</text>
          
          <rect x="35" y="100" width="150" height="90" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5" />
          <text x="50" y="130" fill="#38bdf8" font-family="sans-serif" font-size="13" font-weight="600">Partner Central Bank</text>
          <text x="50" y="152" fill="#cbd5e1" font-family="monospace" font-size="11">camt.053.001.08</text>
          <text x="50" y="172" fill="#64748b" font-family="monospace" font-size="10">SFTP / AS2 Transport</text>

          <text x="195" y="150" fill="#64748b" font-size="18">→</text>

          <rect x="220" y="100" width="160" height="90" rx="8" fill="#1e293b" stroke="#818cf8" stroke-width="1.5" />
          <text x="235" y="130" fill="#818cf8" font-family="sans-serif" font-size="13" font-weight="600">Streaming SAX</text>
          <text x="235" y="152" fill="#cbd5e1" font-family="monospace" font-size="11">XSD 1.3 Validation</text>
          <text x="235" y="172" fill="#64748b" font-family="monospace" font-size="10">Zero-Billion-Laughs</text>

          <text x="390" y="150" fill="#64748b" font-size="18">→</text>

          <rect x="415" y="100" width="165" height="90" rx="8" fill="#1e293b" stroke="#34d399" stroke-width="1.5" />
          <text x="430" y="130" fill="#34d399" font-family="sans-serif" font-size="13" font-weight="600">Fuzzy Match Engine</text>
          <text x="430" y="152" fill="#cbd5e1" font-family="monospace" font-size="11">EndToEndId + Amt</text>
          <text x="430" y="172" fill="#64748b" font-family="monospace" font-size="10">Tolerance &lt; $0.05</text>

          <text x="590" y="150" fill="#64748b" font-size="18">→</text>

          <rect x="615" y="100" width="150" height="90" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="1.5" />
          <text x="630" y="130" fill="#f59e0b" font-family="sans-serif" font-size="13" font-weight="600">Double-Entry DB</text>
          <text x="630" y="152" fill="#cbd5e1" font-family="monospace" font-size="11">PostgreSQL Ledger</text>
          <text x="630" y="172" fill="#64748b" font-family="monospace" font-size="10">Basel III Compliant</text>

          <!-- Status badge bar -->
          <rect x="35" y="230" width="730" height="130" rx="8" fill="#111827" stroke="#374151" />
          <text x="55" y="260" fill="#f3f4f6" font-family="sans-serif" font-size="13" font-weight="600">Reconciliation Benchmark: 450,000 Entries / 8.2 Minutes</text>
          <text x="55" y="285" fill="#9ca3af" font-family="monospace" font-size="11.5">• Auto-Match Rate: 99.82% across Fedwire, CHIPS, and SEPA rails</text>
          <text x="55" y="308" fill="#9ca3af" font-family="monospace" font-size="11.5">• Slippage Quarantine: 78 items flagged for FX rate deviation review</text>
          <text x="55" y="331" fill="#34d399" font-family="monospace" font-size="11.5">• Cryptographic Audit: SHA-256 seal signed by Vault Transit engine</text>
        </svg>
      `),
    },
    {
      id: 'att-ae01-2-xml',
      name: 'camt.053.001.08_sample_statement.xml',
      sizeLabel: '6.8 KB',
      dateLabel: '10 Oct 2026',
      kind: 'file',
      mimeType: 'application/xml',
      textContent: `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.08">
  <BkToCstmrStmt>
    <GrpHdr>
      <MsgId>AEGIS-STMT-20261010-00192</MsgId>
      <CreDtTm>2026-10-10T04:00:00.000Z</CreDtTm>
      <MsgPgntn>
        <PgNb>1</PgNb>
        <LastPgInd>true</LastPgInd>
      </MsgPgntn>
    </GrpHdr>
    <Stmt>
      <Id>STMT-USD-SETTLE-001</Id>
      <ElctrncSeqNb>2841</ElctrncSeqNb>
      <CreDtTm>2026-10-10T04:00:00.000Z</CreDtTm>
      <Acct>
        <Id>
          <Othr>
            <Id>US98AEGIS000192847101</Id>
          </Othr>
        </Id>
        <Ccy>USD</Ccy>
      </Acct>
      <Bal>
        <Tp>
          <CdOrPrtry><Cd>OPBD</Cd></CdOrPrtry>
        </Tp>
        <Amt Ccy="USD">14258900.50</Amt>
        <CdtDbtInd>CRDT</CdtDbtInd>
        <Dt><Dt>2026-10-09</Dt></Dt>
      </Bal>
      <Ntry>
        <Amt Ccy="USD">250000.00</Amt>
        <CdtDbtInd>CRDT</CdtDbtInd>
        <Sts><Cd>BOOK</Cd></Sts>
        <BookgDt><Dt>2026-10-09</Dt></BookgDt>
        <ValDt><Dt>2026-10-09</Dt></ValDt>
        <AcctSvcrRef>REF-FED-981240182</AcctSvcrRef>
        <NtryDtls>
          <TxDtls>
            <Refs>
              <EndToEndId>AEGIS-TX-20261009-8819</EndToEndId>
            </Refs>
          </TxDtls>
        </NtryDtls>
      </Ntry>
    </Stmt>
  </BkToCstmrStmt>
</Document>`,
      dataUrl: createTextDataUrl(`<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.08">
  <BkToCstmrStmt>
    <GrpHdr>
      <MsgId>AEGIS-STMT-20261010-00192</MsgId>
      <CreDtTm>2026-10-10T04:00:00.000Z</CreDtTm>
    </GrpHdr>
  </BkToCstmrStmt>
</Document>`, 'application/xml'),
    },
  ],

  'PROJ-AE01_3': [
    {
      id: 'att-ae01-3-img',
      name: 'hsm_fips_key_hierarchy_diagram.svg',
      sizeLabel: '20 KB',
      dateLabel: '04 Oct 2026',
      kind: 'image',
      mimeType: 'image/svg+xml',
      dataUrl: createSvgDataUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 380" width="100%" height="100%">
          <rect width="800" height="380" fill="#0a0a0a" rx="10" />
          <text x="35" y="40" fill="#ffffff" font-family="sans-serif" font-size="17" font-weight="bold">Thales Luna HSM — FIPS 140-2 Level 3 Key Envelope Hierarchy</text>
          
          <rect x="50" y="90" width="200" height="80" rx="8" fill="#171717" stroke="#e5e5e5" stroke-width="1.5" />
          <text x="65" y="120" fill="#ffffff" font-family="sans-serif" font-size="13" font-weight="600">Master Root (LMK)</text>
          <text x="65" y="142" fill="#a3a3a3" font-family="monospace" font-size="11">Hardware Protected</text>

          <text x="260" y="130" fill="#737373" font-size="18">→</text>

          <rect x="285" y="90" width="220" height="80" rx="8" fill="#171717" stroke="#e5e5e5" stroke-width="1.5" />
          <text x="300" y="120" fill="#ffffff" font-family="sans-serif" font-size="13" font-weight="600">KEK-2026-B (Rotated)</text>
          <text x="300" y="142" fill="#a3a3a3" font-family="monospace" font-size="11">AES-256 Key Wrapping</text>

          <text x="515" y="130" fill="#737373" font-size="18">→</text>

          <rect x="540" y="90" width="220" height="80" rx="8" fill="#171717" stroke="#e5e5e5" stroke-width="1.5" />
          <text x="555" y="120" fill="#ffffff" font-family="sans-serif" font-size="13" font-weight="600">4.2M Vaulted PANs</text>
          <text x="555" y="142" fill="#a3a3a3" font-family="monospace" font-size="11">Zero Downtime Migration</text>

          <rect x="50" y="210" width="710" height="130" rx="8" fill="#141414" stroke="#262626" />
          <text x="70" y="240" fill="#ffffff" font-family="sans-serif" font-size="13" font-weight="600">Audit Verification Result:</text>
          <text x="70" y="265" fill="#a3a3a3" font-family="monospace" font-size="11">• Tamper mesh resistance: NORMAL (0 alarms triggered)</text>
          <text x="70" y="288" fill="#a3a3a3" font-family="monospace" font-size="11">• Throughput benchmark: 4,800 encryptions/sec per HSM appliance</text>
          <text x="70" y="311" fill="#e5e5e5" font-family="monospace" font-size="11">• FIPS Certificate: NIST #3842 (Active)</text>
        </svg>
      `),
    },
  ],

  // =========================================================================
  // PROJ-PH02: PulseHealth Clinical Telemetry Platform
  // =========================================================================
  'PROJ-PH02_1': [
    {
      id: 'att-ph02-1-img',
      name: 'pediatric_12lead_ecg_telemetry_waveform.svg',
      sizeLabel: '34 KB',
      dateLabel: '11 Oct 2026',
      kind: 'image',
      mimeType: 'image/svg+xml',
      dataUrl: createSvgDataUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420" width="100%" height="100%">
          <rect width="800" height="420" fill="#000000" rx="10" />
          <!-- ECG Grid -->
          <defs>
            <pattern id="ecg_grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1f2937" stroke-width="0.5"/>
            </pattern>
          </defs>
          <rect width="800" height="420" fill="url(#ecg_grid)" />

          <text x="30" y="35" fill="#22c55e" font-family="monospace" font-size="15" font-weight="bold">ICU Bedside Telemetry Monitor — Lead II (Pediatric Cardiac Unit)</text>
          <text x="30" y="55" fill="#6b7280" font-family="monospace" font-size="11">HR: 132 bpm · SpO2: 99% · 100Hz Real-Time IoT Stream · 25mm/s 10mm/mV</text>

          <!-- Waveform 1: Clean -->
          <path d="M 30 140 Q 60 140 70 140 L 75 145 L 80 80 L 85 160 L 90 140 Q 110 140 120 125 Q 130 140 160 140
                   Q 190 140 200 140 L 205 145 L 210 80 L 215 160 L 220 140 Q 240 140 250 125 Q 260 140 290 140
                   Q 320 140 330 140 L 335 145 L 340 80 L 345 160 L 350 140 Q 370 140 380 125 Q 390 140 420 140"
                fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" />

          <!-- Dropout gap during AP Roaming -->
          <line x1="420" y1="140" x2="560" y2="140" stroke="#ef4444" stroke-width="2" stroke-dasharray="3" />
          <rect x="420" y="90" width="140" height="90" fill="#ef4444" fill-opacity="0.15" stroke="#ef4444" stroke-dasharray="4" rx="6" />
          <text x="430" y="115" fill="#ef4444" font-family="sans-serif" font-size="11" font-weight="bold">BUFFER OVERRUN</text>
          <text x="430" y="135" fill="#fca5a5" font-family="sans-serif" font-size="10">802.11k AP Handoff</text>
          <text x="430" y="155" fill="#fca5a5" font-family="sans-serif" font-size="10">48 frames dropped</text>

          <!-- Recovery waveform -->
          <path d="M 560 140 Q 580 140 590 140 L 595 145 L 600 80 L 605 160 L 610 140 Q 630 140 640 125 Q 650 140 680 140
                   Q 710 140 720 140 L 725 145 L 730 80 L 735 160 L 740 140 Q 760 140 770 125 Q 780 140 790 140"
                fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" />

          <!-- Telemetry Specs Box -->
          <rect x="30" y="240" width="740" height="150" fill="#111827" stroke="#374151" rx="8" />
          <text x="50" y="270" fill="#f9fafb" font-family="sans-serif" font-size="13" font-weight="bold">Remediation Diagnostics &amp; RingBuffer Allocation</text>
          <text x="50" y="295" fill="#9ca3af" font-family="monospace" font-size="11">• Embedded Gateway: Mindray PM-8000 Bridge running Linux 5.15-rt (Real-Time)</text>
          <text x="50" y="318" fill="#9ca3af" font-family="monospace" font-size="11">• Allocated Ring Buffer: Expanded from 256KB to 2MB (absorbs up to 2.4s Wi-Fi jitter)</text>
          <text x="50" y="341" fill="#9ca3af" font-family="monospace" font-size="11">• Monotonic Timestamp Sync: Hermite cubic spline interpolation fills sub-50ms dropouts</text>
          <text x="50" y="364" fill="#34d399" font-family="monospace" font-size="11">• Result: Zero missed QRS complexes across 72-hour ICU stress run</text>
        </svg>
      `),
    },
    {
      id: 'att-ph02-1-log',
      name: 'dmesg_wpa_roaming_ringbuffer.log',
      sizeLabel: '18.4 KB',
      dateLabel: '11 Oct 2026',
      kind: 'file',
      mimeType: 'text/plain',
      textContent: `[ 1841.982012] wlan0: authenticate with c4:72:95:b1:22:90
[ 1842.001923] wlan0: send auth to c4:72:95:b1:22:90 (try 1/3)
[ 1842.008412] wlan0: authenticated
[ 1842.010192] wlan0: associate with c4:72:95:b1:22:90 (try 1/3)
[ 1842.015284] wlan0: RX AssocResp from c4:72:95:b1:22:90 (capab=0x1511 status=0 aid=4)
[ 1842.016012] wlan0: associated
[ 1842.109283] wlan0: roaming to AP c4:72:95:b1:22:90 complete, signal=-52dBm
[ 1842.210412] pulse-collector[842]: Socket write blocked on MQTT TLS socket (errno 11: EAGAIN)
[ 1842.312014] pulse-collector[842]: RingBuffer full (capacity=262144 bytes). Dropping 48 frames on Channel-II lead.
[ 1842.312450] ERROR: arrhythmia detector missed QRS complexes due to discontinuity at timestamp 1729188042100.
[ 1842.320194] pulse-collector[842]: MQTT socket drain resumed. Buffer recovered at 1842.321s.`,
      dataUrl: createTextDataUrl(`[ 1841.982012] wlan0: authenticate with c4:72:95:b1:22:90
[ 1842.109283] wlan0: roaming to AP c4:72:95:b1:22:90 complete, signal=-52dBm
[ 1842.312014] pulse-collector[842]: RingBuffer full. Dropped 48 frames.`),
    },
  ],

  'PROJ-PH02_2': [
    {
      id: 'att-ph02-2-json',
      name: 'fhir_v4_observation_telemetry_bundle.json',
      sizeLabel: '8.4 KB',
      dateLabel: '12 Oct 2026',
      kind: 'file',
      mimeType: 'application/json',
      textContent: `{
  "resourceType": "Bundle",
  "id": "bundle-ph02-telemetry-0192",
  "type": "transaction",
  "entry": [
    {
      "resource": {
        "resourceType": "Observation",
        "status": "final",
        "category": [
          {
            "coding": [
              {
                "system": "http://terminology.hl7.org/CodeSystem/observation-category",
                "code": "vital-signs",
                "display": "Vital Signs"
              }
            ]
          }
        ],
        "code": {
          "coding": [
            {
              "system": "http://loinc.org",
              "code": "8867-4",
              "display": "Heart rate"
            }
          ]
        },
        "subject": {
          "reference": "Patient/PMR-90421",
          "display": "Baby Martinez, Infant ICU Bed 4"
        },
        "effectiveDateTime": "2026-10-12T14:30:00Z",
        "valueQuantity": {
          "value": 134,
          "unit": "beats/minute",
          "system": "http://unitsofmeasure.org",
          "code": "/min"
        }
      }
    }
  ]
}`,
      dataUrl: createTextDataUrl(`{
  "resourceType": "Bundle",
  "id": "bundle-ph02-telemetry-0192",
  "type": "transaction"
}`, 'application/json'),
    },
  ],

  // =========================================================================
  // PROJ-NV03: NeuroVibe Audio AI & Neural DSP Engine
  // =========================================================================
  'PROJ-NV03_1': [
    {
      id: 'att-nv03-1-img',
      name: 'fft_spectral_phase_response_plot.svg',
      sizeLabel: '26 KB',
      dateLabel: '10 Oct 2026',
      kind: 'image',
      mimeType: 'image/svg+xml',
      dataUrl: createSvgDataUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" width="100%" height="100%">
          <rect width="800" height="400" fill="#0d1117" rx="10" />
          <text x="35" y="40" fill="#ffffff" font-family="sans-serif" font-size="17" font-weight="bold">NeuroVibe DSP — FFT Phase Inversion Notch at 96kHz Sample Rate</text>
          <text x="35" y="65" fill="#8b949e" font-family="sans-serif" font-size="12">Demucs v4 STFT Overlap-Add Re-Synthesis Frequency Response</text>

          <!-- Axes -->
          <line x1="60" y1="320" x2="740" y2="320" stroke="#30363d" stroke-width="1.5" />
          <line x1="60" y1="90" x2="60" y2="320" stroke="#30363d" stroke-width="1.5" />

          <text x="60" y="340" fill="#8b949e" font-family="monospace" font-size="10">20Hz</text>
          <text x="250" y="340" fill="#8b949e" font-family="monospace" font-size="10">1kHz</text>
          <text x="450" y="340" fill="#8b949e" font-family="monospace" font-size="10">10kHz</text>
          <text x="560" y="340" fill="#f85149" font-family="monospace" font-size="10">14.2kHz Notch</text>
          <text x="700" y="340" fill="#8b949e" font-family="monospace" font-size="10">48kHz</text>

          <text x="25" y="110" fill="#8b949e" font-family="monospace" font-size="10">0dB</text>
          <text x="20" y="210" fill="#8b949e" font-family="monospace" font-size="10">-10dB</text>
          <text x="20" y="310" fill="#8b949e" font-family="monospace" font-size="10">-20dB</text>

          <!-- Ideal Curve (Green) -->
          <path d="M 60 110 L 520 110 L 740 110" fill="none" stroke="#3fb950" stroke-width="2" />
          <text x="620" y="100" fill="#3fb950" font-family="sans-serif" font-size="11" font-weight="600">Expected Response (0 dB flat)</text>

          <!-- Bug Curve with Notch (Red) -->
          <path d="M 60 110 L 520 110 Q 560 300 580 110 L 740 110" fill="none" stroke="#f85149" stroke-width="2.5" />
          <text x="480" y="260" fill="#f85149" font-family="sans-serif" font-size="12" font-weight="bold">-18.4 dB Phase Cancellation Notch</text>

          <!-- Root Cause Annotation -->
          <rect x="70" y="150" width="340" height="90" rx="6" fill="#161b22" stroke="#30363d" />
          <text x="85" y="175" fill="#f0f6fc" font-family="sans-serif" font-size="12" font-weight="600">Root Cause: Hann Overlap-Add Denominator</text>
          <text x="85" y="198" fill="#8b949e" font-family="monospace" font-size="10.5">N_fft = 4096 · hop = 512 (7/8 overlap)</text>
          <text x="85" y="218" fill="#58a6ff" font-family="monospace" font-size="10.5">Fixed by: window_sum = sum(w[n]^2)</text>
        </svg>
      `),
    },
    {
      id: 'att-nv03-1-py',
      name: 'stft_hann_window_normalization_diff.py',
      sizeLabel: '4.2 KB',
      dateLabel: '10 Oct 2026',
      kind: 'file',
      mimeType: 'text/x-python',
      textContent: `import torch
import torch.nn.functional as F

def overlap_add_synthesis(stft_frames: torch.Tensor, hop_size: int = 512, sample_rate: int = 96000) -> torch.Tensor:
    """
    Fixed phase cancellation at high sample rates (96kHz) by applying
    strict energy-normalized synthesis windowing.
    """
    n_fft = stft_frames.shape[-2]
    window = torch.hann_window(n_fft, device=stft_frames.device)
    
    # Bug fix: normalize the overlap-add denominator matrix
    window_envelope = torch.zeros(stft_frames.shape[-1] * hop_size + n_fft, device=stft_frames.device)
    for i in range(stft_frames.shape[-1]):
        start = i * hop_size
        window_envelope[start : start + n_fft] += window ** 2
        
    # Prevent divide-by-zero on edge boundaries
    window_envelope = torch.clamp(window_envelope, min=1e-8)
    
    reconstructed = torch.istft(stft_frames, n_fft=n_fft, hop_length=hop_size, window=window)
    return reconstructed`,
      dataUrl: createTextDataUrl(`def overlap_add_synthesis(stft_frames, hop_size=512): pass`),
    },
  ],

  'PROJ-NV03_2': [
    {
      id: 'att-nv03-2-csv',
      name: 'neural_dsp_latency_profiling.csv',
      sizeLabel: '5.1 KB',
      dateLabel: '11 Oct 2026',
      kind: 'file',
      mimeType: 'text/csv',
      textContent: `buffer_size,sample_rate,driver,ipc_latency_us,gpu_inference_us,total_roundtrip_ms,underruns_count
64,48000,ASIO_CoreAudio,82,410,1.33,0
128,48000,ASIO_CoreAudio,94,420,2.67,0
256,48000,ASIO_CoreAudio,110,430,5.33,0
64,96000,ASIO_CoreAudio,78,390,0.67,0
128,96000,ASIO_CoreAudio,88,395,1.33,0
256,96000,ASIO_CoreAudio,102,408,2.67,0`,
      dataUrl: createTextDataUrl(`buffer_size,sample_rate,driver,ipc_latency_us,gpu_inference_us,total_roundtrip_ms,underruns_count
64,48000,ASIO_CoreAudio,82,410,1.33,0`),
    },
  ],

  // =========================================================================
  // PROJ-OL04: OmniLogistics Fleet AI & Routing Engine
  // =========================================================================
  'PROJ-OL04_1': [
    {
      id: 'att-ol04-1-img',
      name: 'reefer_temperature_excursion_telemetry_graph.svg',
      sizeLabel: '24 KB',
      dateLabel: '12 Oct 2026',
      kind: 'image',
      mimeType: 'image/svg+xml',
      dataUrl: createSvgDataUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 380" width="100%" height="100%">
          <rect width="800" height="380" fill="#0f172a" rx="10" />
          <text x="35" y="40" fill="#f8fafc" font-family="sans-serif" font-size="17" font-weight="bold">Reefer Truck #4820 — Cold-Chain Temperature Excursion</text>
          <text x="35" y="65" fill="#94a3b8" font-family="sans-serif" font-size="12">Pharmaceutical Vaccines · Target: 2°C to 8°C · Excursion Trigger at 13:42 UTC</text>

          <!-- Safe zone band -->
          <rect x="60" y="160" width="680" height="90" fill="#10b981" fill-opacity="0.12" stroke="#10b981" stroke-dasharray="2" />
          <text x="70" y="180" fill="#34d399" font-family="sans-serif" font-size="11" font-weight="600">Safe Storage Window (+2.0°C to +8.0°C)</text>

          <!-- Temperature Trace Line -->
          <path d="M 60 210 L 250 205 L 360 200 L 420 180 L 480 120 L 550 100 L 620 115 L 740 190" fill="none" stroke="#f43f5e" stroke-width="3" />

          <!-- Excursion Alert Callout -->
          <circle cx="480" cy="120" r="6" fill="#f43f5e" />
          <rect x="495" y="95" width="220" height="50" rx="6" fill="#1e293b" stroke="#f43f5e" />
          <text x="505" y="115" fill="#fda4af" font-family="sans-serif" font-size="11" font-weight="bold">Excursion Breach: +11.8°C</text>
          <text x="505" y="133" fill="#94a3b8" font-family="monospace" font-size="10">Alert delayed 18m by Redis lock</text>

          <!-- Diagnostics bar -->
          <rect x="60" y="280" width="680" height="75" rx="6" fill="#1e293b" stroke="#334155" />
          <text x="80" y="305" fill="#f8fafc" font-family="sans-serif" font-size="12" font-weight="600">Redis Geospatial Sharding Fix Verified:</text>
          <text x="80" y="328" fill="#94a3b8" font-family="monospace" font-size="11">Latency dropped from 840ms to 2.8ms · Excursion notification dispatch now &lt; 850ms</text>
        </svg>
      `),
    },
    {
      id: 'att-ol04-1-log',
      name: 'redis_slowlog_geosearch_analysis.log',
      sizeLabel: '9.2 KB',
      dateLabel: '12 Oct 2026',
      kind: 'file',
      mimeType: 'text/plain',
      textContent: `1) (integer) 4821
2) (integer) 1728913220
3) (integer) 842100  # Execution time: 842.1 milliseconds!
4) 1) "EVALSHA"
   2) "7c82a10bf942189a029148d"
   3) "1"
   4) "geo:fleet:global"
   5) "GEOSEARCH"
   6) "FROMLONLAT"
   7) "-74.0060"
   8) "40.7128"
   9) "BYRADIUS"
   10) "25"
   11) "km"
# Root Cause: Single-threaded key contention across 14,000 active delivery vehicles.
# Fix Applied: Sharded Redis cluster with geo:hub:{hub_id}:fleet partition keys.`,
      dataUrl: createTextDataUrl(`1) (integer) 4821
2) (integer) 842100 microseconds
3) "GEOSEARCH" on geo:fleet:global`),
    },
  ],

  'PROJ-OL04_2': [
    {
      id: 'att-ol04-2-yaml',
      name: 'or_tools_vrptw_solver_config.yaml',
      sizeLabel: '3.6 KB',
      dateLabel: '13 Oct 2026',
      kind: 'file',
      mimeType: 'text/yaml',
      textContent: `vrptw_solver:
  engine: "google_or_tools_v9.8"
  time_limit_seconds: 45
  first_solution_strategy: "PARALLEL_CHEAPEST_INSERTION"
  local_search_metaheuristic: "GUIDED_LOCAL_SEARCH"
  fleet_parameters:
    max_active_vehicles: 450
    depot_coordinates: [40.7128, -74.0060]
    time_windows_penalty_per_minute: 25.0
    highway_incident_avoidance_weight: 150.0
    traffic_layer: "live_telematics_kafka_stream"`,
      dataUrl: createTextDataUrl(`vrptw_solver:
  engine: "google_or_tools_v9.8"
  time_limit_seconds: 45`, 'text/yaml'),
    },
  ],

  // =========================================================================
  // PROJ-SS05: SkyShield Cloud SOC & eBPF Security SIEM
  // =========================================================================
  'PROJ-SS05_1': [
    {
      id: 'att-ss05-1-img',
      name: 'ebpf_kernel_verifier_cfg_flowchart.svg',
      sizeLabel: '25 KB',
      dateLabel: '14 Oct 2026',
      kind: 'image',
      mimeType: 'image/svg+xml',
      dataUrl: createSvgDataUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 390" width="100%" height="100%">
          <rect width="800" height="390" fill="#090d16" rx="10" />
          <text x="35" y="40" fill="#ffffff" font-family="sans-serif" font-size="17" font-weight="bold">Linux Kernel 6.8+ eBPF Verifier — Control Flow Validation</text>
          <text x="35" y="65" fill="#64748b" font-family="sans-serif" font-size="12">BPF_PROG_LOAD · Kernel Socket Tracepoint Probe Verification Failure &amp; Fix</text>

          <rect x="40" y="100" width="340" height="150" rx="8" fill="#1e1e2e" stroke="#f38ba8" stroke-width="1.5" />
          <text x="60" y="130" fill="#f38ba8" font-family="sans-serif" font-size="13" font-weight="bold">REJECTED (Kernel 6.8 Verifier)</text>
          <text x="60" y="155" fill="#cdd6f4" font-family="monospace" font-size="11">r1 = *(u64 *)(r10 - 16)</text>
          <text x="60" y="175" fill="#cdd6f4" font-family="monospace" font-size="11">r2 = *(u32 *)(r1 + 0) # Direct deref</text>
          <text x="60" y="195" fill="#f38ba8" font-family="monospace" font-size="11">ERROR: R1 invalid mem access 'inv'</text>
          <text x="60" y="215" fill="#a6adc8" font-family="sans-serif" font-size="10.5">Unbounded min/max arithmetic offset</text>

          <text x="400" y="180" fill="#64748b" font-size="22">→</text>

          <rect x="440" y="100" width="320" height="150" rx="8" fill="#1e1e2e" stroke="#a6e3a1" stroke-width="1.5" />
          <text x="460" y="130" fill="#a6e3a1" font-family="sans-serif" font-size="13" font-weight="bold">VERIFIED (CO-RE Clamped)</text>
          <text x="460" y="155" fill="#cdd6f4" font-family="monospace" font-size="11">bpf_probe_read_kernel(&amp;val, ...)</text>
          <text x="460" y="175" fill="#cdd6f4" font-family="monospace" font-size="11">offset &amp;= 0x7FFF # Bound clamp</text>
          <text x="460" y="195" fill="#a6e3a1" font-family="monospace" font-size="11">RESULT: 0 verifier errors (34 states)</text>
          <text x="460" y="215" fill="#a6adc8" font-family="sans-serif" font-size="10.5">Zero overhead, JIT compiled</text>

          <rect x="40" y="275" width="720" height="85" rx="6" fill="#181825" stroke="#313244" />
          <text x="60" y="300" fill="#cdd6f4" font-family="sans-serif" font-size="12" font-weight="bold">Runtime Security Telemetry:</text>
          <text x="60" y="322" fill="#a6adc8" font-family="monospace" font-size="11">Intercepts sys_enter_connect &amp; sys_enter_execve · 14,000,000 events/sec · &lt; 0.4% CPU overhead</text>
        </svg>
      `),
    },
    {
      id: 'att-ss05-1-log',
      name: 'bpf_prog_load_verifier_rejection.log',
      sizeLabel: '12.6 KB',
      dateLabel: '14 Oct 2026',
      kind: 'file',
      mimeType: 'text/plain',
      textContent: `[ 2026-10-14T18:14:02.192Z ] SkyShield daemon loading probe: tracepoint/syscalls/sys_enter_connect
bpf_prog_load(type=BPF_PROG_TYPE_TRACEPOINT, insns_cnt=482, license="Dual BSD/GPL")
-- verifier log start --
0: (bf) r6 = r1
1: (79) r7 = *(u64 *)(r6 +16)
2: (b7) r1 = 0
3: (7b) *(u64 *)(r10 -16) = r1
24: (79) r1 = *(u64 *)(r10 -16)
25: (61) r2 = *(u32 *)(r1 +0)
R1 invalid mem access 'inv'
-- verifier log end --
processed 482 insns (limit 1000000) max_states_per_insn 1 total_states 34
verification time 214 us
stack depth 48
Return code: -EACCES (Permission denied)`,
      dataUrl: createTextDataUrl(`bpf_prog_load(type=BPF_PROG_TYPE_TRACEPOINT)
R1 invalid mem access 'inv'
Return code: -EACCES`),
    },
  ],

  'PROJ-SS05_2': [
    {
      id: 'att-ss05-2-yaml',
      name: 'cilium_quarantine_playbook.yaml',
      sizeLabel: '4.8 KB',
      dateLabel: '15 Oct 2026',
      kind: 'file',
      mimeType: 'text/yaml',
      textContent: `apiVersion: "cilium.io/v2"
kind: CiliumNetworkPolicy
metadata:
  name: "emergency-quarantine-pod-isolate"
  namespace: "production-workloads"
spec:
  endpointSelector:
    matchLabels:
      skyshield.security/quarantine: "true"
  ingress:
    - fromEndpoints:
        - matchLabels:
            app.kubernetes.io/name: "skyshield-forensic-collector"
      toPorts:
        - ports:
            - port: "9092"
              protocol: TCP
  egress:
    - toEndpoints:
        - matchLabels:
            app.kubernetes.io/name: "skyshield-forensic-collector"
      toPorts:
        - ports:
            - port: "9092"
              protocol: TCP
  # Drop all other ingress and egress traffic immediately`,
      dataUrl: createTextDataUrl(`apiVersion: "cilium.io/v2"
kind: CiliumNetworkPolicy
metadata:
  name: "emergency-quarantine-pod-isolate"`, 'text/yaml'),
    },
  ],

  'PROJ-SS05_3': [
    {
      id: 'att-ss05-3-yaml',
      name: 'sigma_rule_t1059_reverse_shell.yaml',
      sizeLabel: '3.9 KB',
      dateLabel: '07 Oct 2026',
      kind: 'file',
      mimeType: 'text/yaml',
      textContent: `title: Suspicious Interactive Shell Spawned from Kubernetes Container
id: 9a812048-281b-4192-8812-cba981240182
status: production
description: Detects eBPF execution of /bin/bash or /bin/sh attached to an interactive network socket inside a container.
author: SkyShield Threat Intelligence Core
date: 2026-10-07
tags:
  - attack.execution
  - attack.t1059.004
logsource:
  category: process_creation
  product: linux
detection:
  selection:
    Image|endswith:
      - '/sh'
      - '/bash'
      - '/zsh'
    CommandLine|contains:
      - 'bash -i'
      - '/dev/tcp/'
      - 'nc -e'
  condition: selection
falsepositives:
  - Authorized developer kubectl exec sessions with approved audit tickets
level: critical`,
      dataUrl: createTextDataUrl(`title: Suspicious Interactive Shell Spawned from Kubernetes Container
tags:
  - attack.execution
  - attack.t1059.004`, 'text/yaml'),
    },
  ],
};

export function getDefaultDemoAttachments(issueId: string): AttachmentItem[] {
  if (DEFAULT_DEMO_ATTACHMENTS[issueId]) {
    return DEFAULT_DEMO_ATTACHMENTS[issueId];
  }

  // Generic fallback attachment for any newly created issue
  return [
    {
      id: `att-${issueId}-system-spec`,
      name: 'system_architecture_spec.svg',
      sizeLabel: '19 KB',
      dateLabel: 'Today',
      kind: 'image',
      mimeType: 'image/svg+xml',
      dataUrl: createSvgDataUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 350" width="100%" height="100%">
          <rect width="800" height="350" fill="#0f172a" rx="10" />
          <text x="35" y="45" fill="#f8fafc" font-family="sans-serif" font-size="16" font-weight="bold">System Architecture Specification</text>
          <text x="35" y="70" fill="#94a3b8" font-family="sans-serif" font-size="12">Issue ${issueId} · Automated Telemetry &amp; Trace Artifact</text>
          <rect x="50" y="100" width="200" height="80" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5" />
          <text x="70" y="130" fill="#38bdf8" font-family="sans-serif" font-size="13" font-weight="600">Client / Edge</text>
          <text x="70" y="152" fill="#94a3b8" font-family="monospace" font-size="11">Telemetry Sensor</text>

          <text x="265" y="145" fill="#64748b" font-size="18">→</text>

          <rect x="295" y="100" width="200" height="80" rx="8" fill="#1e293b" stroke="#34d399" stroke-width="1.5" />
          <text x="315" y="130" fill="#34d399" font-family="sans-serif" font-size="13" font-weight="600">DevTrace Engine</text>
          <text x="315" y="152" fill="#94a3b8" font-family="monospace" font-size="11">Event Correlator</text>

          <text x="510" y="145" fill="#64748b" font-size="18">→</text>

          <rect x="540" y="100" width="200" height="80" rx="8" fill="#1e293b" stroke="#818cf8" stroke-width="1.5" />
          <text x="560" y="130" fill="#818cf8" font-family="sans-serif" font-size="13" font-weight="600">Storage / Ledger</text>
          <text x="560" y="152" fill="#94a3b8" font-family="monospace" font-size="11">Audit Immutable</text>
        </svg>
      `),
    },
    {
      id: `att-${issueId}-diagnostic`,
      name: 'diagnostic_execution_trace.log',
      sizeLabel: '5.4 KB',
      dateLabel: 'Today',
      kind: 'file',
      mimeType: 'text/plain',
      textContent: `[SYSTEM_INIT] Issue ${issueId} telemetry diagnostic trace started.
Service health check: OK (latency: 1.2ms)
Memory footprint: 142MB resident, 0 leaked descriptors.
Thread worker pools: 8 active, 0 queued.
Verification check passed with zero anomalies reported.`,
      dataUrl: createTextDataUrl(`[SYSTEM_INIT] Issue ${issueId} telemetry trace started. Service health check: OK.`),
    },
  ];
}
