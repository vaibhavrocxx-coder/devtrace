from datetime import datetime, timedelta, timezone
from app.database.session import Session, func

from app.authentication.security import encrypt_sensitive_value
from app.models.comment import CommentInfo
from app.models.issue import IssueInfo
from app.models.project import ProjectInfo
from app.models.user import UserInfo
from app.services.id_generator import (
    generate_issue_id,
    generate_project_id,
)


def seed_demo_workspace_for_user(db: Session, user: UserInfo) -> None:
    """
    Populates a solo DevTrace demo workspace for the given user:
    - 6 owned projects
    - 11 issues across Bug / Feature / Task, High / Medium / Low priority
    - Personal issue notes/comments
    """
    # Avoid duplicate seeding if user already owns projects
    existing_owned = (
        db.query(ProjectInfo)
        .filter(ProjectInfo.owner_user_id == user.user_id)
        .count()
    )
    if existing_owned > 0:
        return

    today = datetime.now(timezone.utc).date()

    def iso_offset(days: int) -> str:
        return (today + timedelta(days=days)).strftime("%Y-%m-%d")

    def disp_offset(days: int) -> str:
        return (today + timedelta(days=days)).strftime("%d %b %Y")

    # Set default display name / GitHub username / demo GitHub token if empty so Profile & Project pages look complete
    if not (user.name or "").strip():
        clean_name = user.user_id.replace("_", " ").replace("-", " ").strip()
        user.name = clean_name.title() if clean_name else user.user_id
    if not (user.gituser_name or "").strip():
        user.gituser_name = user.user_id.lower().replace("_", "-")
    if not (user.git_token or "").strip():
        user.git_token = encrypt_sensitive_value("ghp_devtrace_demo_pat_token_2026")
    db.add(user)
    db.flush()

    project_specs = [
        (
            "Aegis Financial Settlement Gateway",
            "Enterprise PCI-DSS Level 1 certified distributed financial transaction settlement engine and ISO 8583 / ISO 20022 message switch. Architected to process over 18,000 credit/debit transactions per second with sub-15ms p99 latency across active-active geographic zones. Key architectural components include an immutable double-entry distributed ledger backed by Raft consensus, real-time ML-driven fraud anomaly detection scoring pipelines, automated clearing house (ACH/SEPA) batch processing, and cryptographic hardware security module (HSM) key management for end-to-end tokenization.",
            "v3.2.0",
            "aegis-settlement-engine",
        ),
        (
            "PulseHealth Clinical Telemetry Platform",
            "Mission-critical hospital telemetry and remote patient monitoring infrastructure designed for ICU, neonatal, and acute care surgical units. Continuously ingests 100Hz physiological sensor waveforms—including 12-lead ECG telemetry, photoplethysmography (SpO2), non-invasive arterial pressure, and capnography—via MQTT and HL7 over TLS. The platform performs millisecond-level automated arrhythmia classification using on-premise edge neural networks, integrates directly with hospital Epic and Cerner EHR via HL7 FHIR v4 APIs, and complies fully with FDA Class II medical software and HIPAA privacy guidelines.",
            "v2.4.1",
            "pulsehealth-telemetry-core",
        ),
        (
            "NeuroVibe Audio AI & Neural DSP Engine",
            "Next-generation AI-assisted digital audio workstation (DAW) audio processing engine and neural DSP runtime. NeuroVibe powers ultra-low-latency real-time voice synthesis, multi-stem acoustic isolation (separating vocals, drums, bass, and harmony), and AI neural mastering. The engine combines high-performance C++20 and WebAssembly SIMD kernel architectures with PyTorch ONNX Runtime inference, executing non-linear analog tube emulation, phase-coherent equalization, and spatial binaural rendering at sub-5.8 millisecond roundtrip ASIO and CoreAudio buffer sizes.",
            "v1.9.0",
            "neurovibe-neural-dsp",
        ),
        (
            "OmniLogistics Fleet AI & Routing Engine",
            "Enterprise supply chain management, autonomous vehicle routing (VRP), and nationwide freight fleet coordination engine. Daily dispatches over 14,000 multi-temperature commercial delivery vehicles across 85 regional distribution hubs. Core features include dynamic multi-stop route optimization using hybridized genetic algorithms and constraint satisfaction solvers (OR-Tools), real-time IoT telematics ingesting CAN bus diagnostics, continuous cold-chain temperature telemetry, automated driver dispatch, and predictive maintenance forecasting.",
            "v4.1.0",
            "omnilogistics-routing-engine",
        ),
        (
            "SkyShield Cloud SOC & eBPF Security SIEM",
            "Cloud-native autonomous Security Operations Center (SOC) platform and next-generation SIEM with eBPF-powered runtime detection. SkyShield captures and correlates millions of Linux kernel security events per second—including unauthorized privilege escalations, reverse shell network executions, container escapes, and sensitive file modifications—with zero user-space performance overhead. Integrated with the MITRE ATT&CK enterprise threat taxonomy, SkyShield triggers automated containment playbooks, Kubernetes network policy isolation, and cryptographically signed forensic audit logs.",
            "v2.0.3",
            "skyshield-siem-core",
        ),
    ]

    created_projects: dict[str, ProjectInfo] = {}
    for i, (pname, pdesc, pver, prepo) in enumerate(project_specs):
        pid = generate_project_id(db)
        proj = ProjectInfo(
            project_id=pid,
            project_name=pname,
            project_description=pdesc,
            issues_id=None,
            version=pver,
            github_repo_name=prepo,
            owner_user_id=user.user_id,
            created_at=iso_offset(-12 + i * 2),
            due_date=iso_offset(25 + i * 3),
        )
        db.add(proj)
        db.flush()
        created_projects[pname] = proj

    aegis_proj = created_projects["Aegis Financial Settlement Gateway"]
    pulse_proj = created_projects["PulseHealth Clinical Telemetry Platform"]
    neuro_proj = created_projects["NeuroVibe Audio AI & Neural DSP Engine"]
    omni_proj = created_projects["OmniLogistics Fleet AI & Routing Engine"]
    sky_proj = created_projects["SkyShield Cloud SOC & eBPF Security SIEM"]

    # Create 15 realistic demo issues across the 5 projects
    issue_specs = [
        # Aegis (3 issues)
        (
            aegis_proj,
            "Bug",
            "Race condition in ledger double-entry lock during high-concurrency partial refund settlement",
            "Steps to Reproduce:\n1. Dispatch concurrent POST /v3/settlements/refund payloads for the same parent transaction_id within a 5ms window.\n2. Ingest simultaneous clearing confirmations from the acquiring banking network.\n3. Observe intermittent negative balance discrepancies in the intermediate omnibus settlement account.\n\nObserved Behavior:\nThe optimistic locking mechanism on row-level versioning fails under distributed PostgreSQL connection pools (PgBouncer in transaction mode). Two concurrent refund transactions simultaneously read ledger version N, causing a phantom update where balance deduction succeeds twice before the ledger constraint triggers.\n\nExpected Behavior:\nDistributed advisory locks keyed by account_uuid and parent_tx_id must enforce strictly serialized FIFO ledger entries with idempotency verification before committing journal entries.",
            "High",
            "In-progress",
            iso_offset(-8),
            iso_offset(6),
            True,
        ),
        (
            aegis_proj,
            "Feature",
            "Implement ISO 20022 camt.053 XML automated bank statement parser and reconciliation daemon",
            "Requirement Overview:\nImplement an enterprise-grade automated batch ingestion daemon for daily ISO 20022 camt.053 (Bank-to-Customer Statement) XML files delivered via SFTP from partner central banks.\n\nTechnical Specifications:\n- High-throughput streaming SAX XML parser with schema validation against camt.053.001.08 XSD specifications to prevent XML entity expansion (Billion Laughs) and memory bloat on 500MB+ daily clearing dumps.\n- Automated fuzzy match engine pairing intra-day clearing records against internal ledger entries using EndToEndId, TransactionAmount, and ValueDateTime.\n- Configurable tolerance thresholds for foreign exchange rate slippage with automated escalation ticketing for discrepancies exceeding $0.05 USD equivalent.\n- Audit trail logging compliant with Basel III and PCI-DSS requirement 10.",
            "High",
            "Draft",
            iso_offset(-6),
            iso_offset(14),
            True,
        ),
        (
            aegis_proj,
            "Task",
            "Rotate Thales Luna HSM master root encryption keys and verify AES-256 GCM tokenization envelope",
            "Objective:\nPerform scheduled bi-annual cryptographic key rotation for the primary Hardware Security Module (HSM) cluster across US-East and EU-West regions.\n\nExecuted Procedure:\n1. Generated new Key Encrypting Key (KEK-2026-B) inside the FIPS 140-2 Level 3 certified tamper-evident perimeter.\n2. Executed envelope re-wrapping script across 4.2 million vaulted cardholder PAN tokens without database downtime.\n3. Validated cryptographic checksums, zero-knowledge proofs, and revoked legacy key version KEK-2025-A from active session memory.\n4. Benchmarked tokenization latency: verified consistent 4.2ms AES-256 GCM throughput.",
            "Medium",
            "Completed",
            iso_offset(-12),
            iso_offset(-2),
            True,
        ),
        # PulseHealth (3 issues)
        (
            pulse_proj,
            "Bug",
            "ECG waveform packet jitter and buffer overrun on pediatric bedside telemetry monitor bridge",
            "Problem Statement:\nICU bedside monitoring gateways (Model PM-8000 running embedded Linux) exhibit packet drop rates exceeding 3.8% when streaming multi-channel ECG waveforms over 802.11k/r enterprise Wi-Fi during AP handoffs.\n\nDiagnostics & Stack Trace:\nkernel: [ 1842.109283] wlan0: roaming to AP c4:72:95:b1:22:90\nkernel: [ 1842.312014] pulse-collector[842]: RingBuffer full: dropped 48 frames on Channel-II lead.\nkernel: [ 1842.312450] ERROR: arrhythmia detector missed QRS complexes due to discontinuity at timestamp 1729188042100.\n\nRemediation Required:\nIncrease ring buffer size from 256KB to 2MB with zero-copy DMA transfers, implement monotonic timestamp interpolation for gap filling, and tune Linux wireless roaming threshold (bgscan simple:-75:3000:300).",
            "High",
            "Draft",
            iso_offset(-5),
            iso_offset(8),
            True,
        ),
        (
            pulse_proj,
            "Feature",
            "Develop FHIR v4 Observation resource pipeline with bidirectional Epic MyChart telemetry sync",
            "Feature Specification:\nEstablish real-time bidirectional FHIR (Fast Healthcare Interoperability Resources) RESTful synchronization between the PulseHealth event bus and hospital EHR systems (Epic Systems / Cerner Millennium).\n\nArchitecture & Deliverables:\n- Ingest continuous vital streams and synthesize standard LOINC-coded FHIR Observation resources (LOINC 8867-4 for Heart Rate, 2708-6 for Oxygen Saturation, 8480-6 for Systolic Blood Pressure).\n- Implement OAuth2 SMART-on-FHIR backend service authorization with mTLS certificate pinning.\n- Rate-limiting egress adapter: buffer and batch telemetry updates into 1-minute discrete aggregations (Mean, Min, Max, Standard Deviation) to prevent throttling from hospital enterprise EHR gateways.",
            "Medium",
            "In-progress",
            iso_offset(-4),
            iso_offset(18),
            True,
        ),
        (
            pulse_proj,
            "Task",
            "Conduct acoustic noise and visual lumen compliance audit for surgical suite alert displays",
            "Scope of Work:\nValidate IEC 60601-1-8 medical electrical equipment standard compliance for acoustic alarm signals and visual alarm displays in surgical operating theaters.\n\nInspection Details:\n- Measure sound pressure levels across Priority 1 (Red: Cardiac Arrest / Asystole), Priority 2 (Yellow: Desaturation <85%), and Priority 3 (Advisory) tones.\n- Confirm visual alert contrast ratio exceeds 15:1 against ambient surgical lighting (10,000 lux).\n- Document calibrated dBA readings and submit formal verification matrix for upcoming FDA annual surveillance review.",
            "Low",
            "In-review",
            iso_offset(-9),
            iso_offset(10),
            True,
        ),
        # NeuroVibe (3 issues)
        (
            neuro_proj,
            "Bug",
            "Phase cancellation artifacts during 4-stem demixing inference on stereo 96kHz audio buffers",
            "Bug Description:\nWhen processing high-resolution 96kHz 24-bit stereo audio streams through the Demucs v4 ONNX model pipeline, phase inversion occurs on high-frequency transient drum components (>14kHz).\n\nReproduction Details:\n- Input File: studio_master_drum_overhead_96k.wav\n- Execution: POST /v1/stem-separation with mode=studio-quality & hop_size=512.\n- Result: Summing the isolated stems back together produces -18dB attenuation between 14.2kHz and 19.5kHz compared to the original master track.\n\nRoot Cause:\nThe Short-Time Fourier Transform (STFT) window overlap-add synthesis function applies Hann window weighting without normalization across overlapping frame boundaries when sample rates exceed 48kHz.",
            "High",
            "In-progress",
            iso_offset(-7),
            iso_offset(7),
            True,
        ),
        (
            neuro_proj,
            "Feature",
            "Real-time VST3 / CLAP plugin audio bridge with shared-memory circular ring buffer",
            "Feature Objective:\nEnable DAWs (Ableton Live, Logic Pro, Pro Tools, Reaper) to communicate with the NeuroVibe neural inference daemon via a zero-latency VST3/CLAP plugin client.\n\nTechnical Architecture:\n- IPC Mechanism: POSIX / Windows Named Shared Memory mapping with lock-free atomic circular ring buffers (Boost.Lockfree / C++20 std::atomic).\n- Audio Pipeline: Interleaved 32-bit floating point audio blocks (64 to 2048 samples) processed without dynamic heap allocations on the high-priority real-time audio thread.\n- Fallback Safety: Graceful bypass circuit if inference GPU frame time exceeds 80% of audio buffer duration, guaranteeing zero crackle or buffer underruns for live performers.",
            "High",
            "In-review",
            iso_offset(-6),
            iso_offset(15),
            True,
        ),
        (
            neuro_proj,
            "Task",
            "Benchmark GPU TensorRT FP16 inference latency on NVIDIA RTX 4090 vs Apple M3 Max",
            "Summary of Benchmark:\nCompleted comprehensive latency and power efficiency profiling for neural analog amp emulation models (Neural Amp Modeler architecture with 120,000 parameters).\n\nBenchmark Results:\n- NVIDIA RTX 4090 (TensorRT 10.0 FP16): 0.62ms per 1024-sample audio block (Power: 48W).\n- Apple M3 Max (Metal Performance Shaders FP16): 0.89ms per 1024-sample audio block (Power: 14W).\n- Both platforms successfully satisfied the hard deadline requirement of <1.5ms per block for live stage monitoring.",
            "Low",
            "Completed",
            iso_offset(-11),
            iso_offset(-1),
            True,
        ),
        # OmniLogistics (3 issues)
        (
            omni_proj,
            "Bug",
            "Cold-chain temperature excursion alerts delayed due to Redis geospatial index lockup",
            "Incident Details:\nOn October 14 between 13:20 and 14:05 UTC, reefers carrying pharmaceutical vaccines experienced 18-minute delays in alert dispatch when compartment temperatures exceeded the 2°C to 8°C safety window.\n\nDiagnostic Analysis:\nRedis GEOSEARCH / GEORADIUS commands executing every 2 seconds across 14,000 active vehicle tracking keys caused single-threaded Redis event loop stalls. The Lua evaluation script for geospatial clustering blocked incoming pub/sub telemetry notifications.\n\nFix Plan:\nPartition geospatial keys by regional hub (geo:hub:{id}:fleet), shard Redis cluster across 6 master nodes, and offload static boundary polygon lookups to an in-memory R-Tree spatial index running on worker nodes.",
            "Medium",
            "Draft",
            iso_offset(-4),
            iso_offset(9),
            True,
        ),
        (
            omni_proj,
            "Feature",
            "Dynamic genetic algorithm route re-calculation triggered by live traffic incident webhooks",
            "Business Requirement:\nWhen TomTom / Google Traffic APIs broadcast severe highway closures or accidents causing >20 minutes delay, automatically recalculate multi-stop delivery routes for affected fleet drivers without human dispatcher intervention.\n\nEngineering Roadmap:\n- Ingest traffic incident webhooks into Kafka topic fleet.telematics.traffic-events.\n- Identify intersecting vehicle trajectories within a 25km radius of the incident coordinates.\n- Trigger OR-Tools Vehicle Routing Problem with Time Windows (VRPTW) solver on GPU cluster with a 45-second execution timeout.\n- Push updated turn-by-turn route manifest to driver Android ruggedized tablets via FCM high-priority push notifications.",
            "High",
            "In-progress",
            iso_offset(-3),
            iso_offset(21),
            True,
        ),
        (
            omni_proj,
            "Task",
            "Migrate legacy geofence spatial polygons from PostGIS 2.5 to PostGIS 3.4 SFCGAL 3D geometry",
            "Execution Summary:\nUpgraded nationwide spatial database containing 128,000 customer delivery dock geofences, loading bays, and multi-level parking ramps.\n\nKey Improvements:\n- Leveraged PostGIS 3.4 SFCGAL 3D bounding boxes to accurately differentiate ground-level delivery bays from underground subterranean cargo depots.\n- Reduced spatial intersection index query times from 42ms to 4.1ms using SP-GIST index rebuilds.\n- Zero downtime migration completed during Sunday morning maintenance window.",
            "Low",
            "Completed",
            iso_offset(-10),
            iso_offset(1),
            True,
        ),
        # SkyShield (3 issues)
        (
            sky_proj,
            "Bug",
            "eBPF kernel probe verifier failure on Linux kernel 6.8+ during socket tracepoint hook",
            "Defect Report:\nDeployment of SkyShield sensor daemon v2.0.3 onto Ubuntu 24.04 LTS nodes running Linux kernel 6.8.0-generic fails during bpf_prog_load system call.\n\nVerifier Error Log:\nbpf: 24: (79) r1 = *(u64 *)(r10 -16)\nbpf: 25: (61) r2 = *(u32 *)(r1 +0)\nbpf: R1 invalid mem access 'inv'\nbpf: -- verifier trace back --\nbpf: processed 482 insns (limit 1000000) max_states_per_insn 1 total_states 34\nbpf: verification time 214 us\nbpf: Verification error: math between fp pointer and register with unbounded min value.\n\nResolution:\nUpdate BPF CO-RE (Compile Once - Run Everywhere) helpers, replace direct pointer dereference with bpf_probe_read_kernel(), and add bounded integer clamp before pointer arithmetic.",
            "High",
            "In-progress",
            iso_offset(-2),
            iso_offset(11),
            True,
        ),
        (
            sky_proj,
            "Feature",
            "Automated container network quarantine playbook using Cilium NetworkPolicy and wireguard isolation",
            "Feature Scope:\nImplement immediate automated containment response when high-confidence ransomware or reverse-shell behavior (MITRE T1059.004) is detected inside any Kubernetes pod.\n\nArchitecture & Execution Flow:\n1. Threat Engine flags pod namespace and container ID with confidence score >= 0.95.\n2. SIEM orchestrator immediately synthesizes and applies an ephemeral CiliumNetworkPolicy denying all egress/ingress traffic except for internal forensic capture port 9092.\n3. Spawns an automated memory dump snapshot to an encrypted S3 forensic bucket for volatile memory analysis before terminating the offending container.\n4. Generates an encrypted incident case file and posts an emergency webhook alert to the corporate SecOps PagerDuty channel.",
            "High",
            "Draft",
            iso_offset(-1),
            iso_offset(25),
            True,
        ),
        (
            sky_proj,
            "Task",
            "Compile MITRE ATT&CK Enterprise v14 detection rule matrix and Sigma rule parser engine",
            "Work Completed:\nIntegrated comprehensive threat detection coverage across 14 tactic categories and 218 sub-techniques from the MITRE ATT&CK Enterprise v14 framework.\n\nKey Deliverables:\n- Developed automated YAML-to-eBPF Sigma rule compilation engine translating generic open-source threat rules into optimized bytecode filters.\n- Achieved 100% test coverage against simulated adversary emulation tests (Atomic Red Team test harness).\n- False positive rate benchmarked at <0.002% across 100 million production telemetry events.",
            "Medium",
            "Completed",
            iso_offset(-9),
            iso_offset(3),
            True,
        ),
    ]

    created_issues: list[IssueInfo] = []
    for proj, itype, title, desc, prio, istatus, edate, ddate, notif in issue_specs:
        iid = generate_issue_id(db, proj.project_id)
        issue = IssueInfo(
            issue_id=iid,
            project_id=proj.project_id,
            type=itype,
            title=title,
            description=desc,
            priority=prio,
            status=istatus,
            entry_date=edate,
            due_date=ddate,
            notification=notif,
        )
        db.add(issue)
        db.flush()
        if not proj.issues_id:
            proj.issues_id = iid
            db.add(proj)
        created_issues.append(issue)

    db.flush()

    # Add realistic comments on the first few issues
    amit_uid = user.user_id
    rahul_uid = user.user_id

    comment_specs = [
        (
            created_issues[0],
            amit_uid,
            "Reproduced this on staging when selecting check-out dates in a previous month. Adding date range guard in the form validator.",
            disp_offset(-2),
        ),
        (
            created_issues[0],
            user.user_id,
            "Thanks! Please also add a unit test covering same-day check-in and check-out edge cases.",
            disp_offset(-1),
        ),
        (
            created_issues[1],
            rahul_uid,
            "The room number and booking status filter query endpoint is ready for review.",
            disp_offset(-1),
        ),
        (
            created_issues[3],
            user.user_id,
            "Prioritizing this for today's release since it affects the main sign-in screen.",
            disp_offset(0),
        ),
        (
            created_issues[5],
            amit_uid,
            "Updated all badge pills and card borders to use the monochrome token palette.",
            disp_offset(-1),
        ),
    ]
    for target_issue, author_id, content, cdate in comment_specs:
        db.add(
            CommentInfo(
                issue_id=target_issue.issue_id,
                author_user_id=author_id,
                content=content,
                date=cdate,
            )
        )

    db.commit()
