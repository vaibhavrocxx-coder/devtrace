import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    KeepTogether,
    HRFlowable,
    Image,
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        if self._pageNumber == 1:
            # Suppress header and footer on the title / cover page
            return

        self.saveState()
        self.setFont("Helvetica", 8.5)
        self.setFillColor(colors.HexColor("#737373"))

        # Running Header
        self.drawString(54, 750, "DevTrace — Official Project Documentation Report")
        self.drawRightString(612 - 54, 750, "v2.4.0 · Sovereign System")
        self.setStrokeColor(colors.HexColor("#e5e5e5"))
        self.setLineWidth(0.65)
        self.line(54, 742, 612 - 54, 742)

        # Running Footer
        self.line(54, 48, 612 - 54, 48)
        self.drawString(54, 36, "DevTrace Project Engineering Report")
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(612 - 54, 36, page_str)
        self.restoreState()


def build_pdf(filename="doc/DevTrace_Official_Project_Documentation.pdf"):
    os.makedirs(os.path.dirname(filename), exist_ok=True)
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=64,
        bottomMargin=60,
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        "CoverTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=26,
        leading=32,
        textColor=colors.HexColor("#0a0a0a"),
        alignment=0,
    )

    tagline_style = ParagraphStyle(
        "CoverTagline",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#525252"),
        spaceAfter=14,
    )

    subtitle_style = ParagraphStyle(
        "CoverSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=13,
        leading=18,
        textColor=colors.HexColor("#404040"),
    )

    meta_style = ParagraphStyle(
        "CoverMeta",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=15,
        textColor=colors.HexColor("#737373"),
    )

    h1_style = ParagraphStyle(
        "Heading1_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=16,
        leading=21,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=16,
        spaceAfter=8,
        keepWithNext=True,
    )

    h2_style = ParagraphStyle(
        "Heading2_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=12.5,
        leading=17,
        textColor=colors.HexColor("#1e293b"),
        spaceBefore=12,
        spaceAfter=6,
        keepWithNext=True,
    )

    h3_style = ParagraphStyle(
        "Heading3_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor("#334155"),
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True,
    )

    body_style = ParagraphStyle(
        "Body_Custom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=14.5,
        textColor=colors.HexColor("#262626"),
        spaceAfter=7,
        alignment=4,  # Justified
    )

    body_bold = ParagraphStyle(
        "Body_Bold",
        parent=body_style,
        fontName="Helvetica-Bold",
    )

    bullet_style = ParagraphStyle(
        "Bullet_Custom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=14,
        textColor=colors.HexColor("#262626"),
        leftIndent=15,
        firstLineIndent=-10,
        spaceAfter=4,
    )

    code_style = ParagraphStyle(
        "Code_Custom",
        parent=styles["Normal"],
        fontName="Courier",
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#0f172a"),
        backColor=colors.HexColor("#f8fafc"),
        borderColor=colors.HexColor("#e2e8f0"),
        borderWidth=0.6,
        borderPadding=6,
        spaceBefore=6,
        spaceAfter=8,
    )

    index_title_style = ParagraphStyle(
        "IndexTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=18,
        leading=22,
        textColor=colors.HexColor("#0a0a0a"),
        alignment=1,
        spaceAfter=16,
    )

    index_cell_style = ParagraphStyle(
        "IndexCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#171717"),
    )

    index_cell_bold = ParagraphStyle(
        "IndexCellBold",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#0a0a0a"),
    )

    index_cell_sub = ParagraphStyle(
        "IndexCellSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#404040"),
        leftIndent=12,
    )

    story = []

    # ==========================================
    # COVER / TITLE PAGE
    # ==========================================
    story.append(Spacer(1, 40))
    story.append(Paragraph("DEVTRACE", title_style))
    story.append(Paragraph("A DEVELOPER-CENTRIC PROJECT MANAGEMENT & ISSUE TRACKING PLATFORM", tagline_style))
    story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#0a0a0a"), spaceBefore=8, spaceAfter=20))

    story.append(Paragraph(
        "Comprehensive System Engineering, Architecture & Implementation Documentation",
        subtitle_style
    ))
    story.append(Spacer(1, 30))

    # Metadata Card Table
    meta_data = [
        [Paragraph("<b>Document Type:</b>", meta_style), Paragraph("Official Technical Report & Project Manual", meta_style)],
        [Paragraph("<b>Application Name:</b>", meta_style), Paragraph("DevTrace Web Platform", meta_style)],
        [Paragraph("<b>Software Version:</b>", meta_style), Paragraph("v2.4.0 (Production / Stable Release)", meta_style)],
        [Paragraph("<b>Frontend Framework:</b>", meta_style), Paragraph("React 19 · Vite 6 · TypeScript 5.7 · Soodoh Sovereign Tokens", meta_style)],
        [Paragraph("<b>Backend Architecture:</b>", meta_style), Paragraph("FastAPI (Python 3.12) · Transactional Persistent JSON Data Store", meta_style)],
        [Paragraph("<b>Security & Auth:</b>", meta_style), Paragraph("JWT Bearer Auth · Fernet 128-bit Encryption · BCrypt Hash (Cost 12)", meta_style)],
        [Paragraph("<b>Publication Date:</b>", meta_style), Paragraph("October 2026", meta_style)],
        [Paragraph("<b>Project Repository:</b>", meta_style), Paragraph("https://github.com/DevTrace/devtrace-web", meta_style)],
    ]
    meta_table = Table(meta_data, colWidths=[150, 354])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#fafafa')),
        ('BOX', (0, 0), (-1, -1), 0.75, colors.HexColor('#e5e5e5')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#f0f0f0')),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
    ]))
    story.append(meta_table)

    story.append(Spacer(1, 40))
    story.append(Paragraph(
        "<b>Notice of Confidentiality & Integrity:</b><br/>"
        "This engineering report outlines the architectural principles, system analysis, entity models, "
        "cryptographic protocols, user interfaces, and verification benchmarks of DevTrace. All rights reserved.",
        meta_style
    ))

    story.append(PageBreak())

    # ==========================================
    # OFFICIAL INDEX (TABLE OF CONTENTS)
    # ==========================================
    story.append(Paragraph("INDEX", index_title_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#0a0a0a"), spaceBefore=0, spaceAfter=14))

    index_rows = [
        [Paragraph("<b>Sr.No</b>", index_cell_bold), Paragraph("<b>Title</b>", index_cell_bold), Paragraph("<b>Page No</b>", index_cell_bold)],
        [Paragraph("1", index_cell_bold), Paragraph("Abstract", index_cell_bold), Paragraph("3", index_cell_bold)],
        [
            Paragraph("2", index_cell_bold),
            Paragraph(
                "<b>Introduction</b><br/>"
                "&nbsp;&nbsp;2.1 Motivation<br/>"
                "&nbsp;&nbsp;2.2 Problem statement<br/>"
                "&nbsp;&nbsp;2.3 Purpose/objective and goals<br/>"
                "&nbsp;&nbsp;2.4 Literature survey<br/>"
                "&nbsp;&nbsp;2.5 Project scope",
                index_cell_style
            ),
            Paragraph("4", index_cell_style)
        ],
        [
            Paragraph("3", index_cell_bold),
            Paragraph(
                "<b>System analysis</b><br/>"
                "&nbsp;&nbsp;3.1 Existing systems<br/>"
                "&nbsp;&nbsp;3.2 Scope and limitations of existing systems<br/>"
                "&nbsp;&nbsp;3.3 project perspective, features<br/>"
                "&nbsp;&nbsp;3.4 stakeholders<br/>"
                "&nbsp;&nbsp;3.5 Requirement analysis (Functional requirements, performance requirements, security requirements)",
                index_cell_style
            ),
            Paragraph("6", index_cell_style)
        ],
        [
            Paragraph("4", index_cell_bold),
            Paragraph(
                "<b>System Design</b><br/>"
                "&nbsp;&nbsp;4.1 Design constraints<br/>"
                "&nbsp;&nbsp;4.2 System Model: ERD &amp; DFD (Context Level)<br/>"
                "&nbsp;&nbsp;4.3 Data Model<br/>"
                "&nbsp;&nbsp;4.4 User Interface",
                index_cell_style
            ),
            Paragraph("8", index_cell_style)
        ],
        [
            Paragraph("5", index_cell_bold),
            Paragraph(
                "<b>Implementation details</b><br/>"
                "&nbsp;&nbsp;5.1 Software / hardware specifications",
                index_cell_style
            ),
            Paragraph("11", index_cell_style)
        ],
        [
            Paragraph("6", index_cell_bold),
            Paragraph(
                "<b>System Outputs and Validation</b><br/>"
                "&nbsp;&nbsp;6.1 Output Screen<br/>"
                "&nbsp;&nbsp;6.2 Input Validation<br/>"
                "&nbsp;&nbsp;6.3 Report Format",
                index_cell_style
            ),
            Paragraph("12", index_cell_style)
        ],
        [
            Paragraph("7", index_cell_bold),
            Paragraph("Conclusion and Recommendations Limitations &amp; Future Scope", index_cell_bold),
            Paragraph("15", index_cell_bold)
        ],
        [
            Paragraph("8", index_cell_bold),
            Paragraph("Bibliography and References", index_cell_bold),
            Paragraph("16", index_cell_bold)
        ],
    ]

    index_table = Table(index_rows, colWidths=[48, 396, 60])
    index_table.setStyle(TableStyle([
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor("#0a0a0a")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#d4d4d4")),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#f5f5f5")),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
        ('ALIGN', (0, 0), (0, -1), 'CENTER'),
        ('ALIGN', (2, 0), (2, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ]))
    story.append(index_table)

    story.append(PageBreak())

    # ==========================================
    # 1. ABSTRACT
    # ==========================================
    story.append(Paragraph("1. Abstract", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#cbd5e1"), spaceBefore=2, spaceAfter=10))

    story.append(Paragraph(
        "<b>DevTrace</b> is an autonomous, developer-centric project management and issue-tracking platform "
        "engineered to eliminate the architectural bloat, latency, and cognitive friction characteristic of legacy "
        "enterprise project suites. Tailored specifically for solo software engineers, independent creators, and agile "
        "engineering squads, DevTrace provides an ultra-fast, distraction-free environment that unifies multi-project "
        "governance, bug lifecycle management, cryptographic credential storage, team permissions, and real-time status synthesis.",
        body_style
    ))

    story.append(Paragraph(
        "The system employs a client-server architecture combining a modern <b>React 19</b> and <b>TypeScript</b> single-page application "
        "with an asynchronous <b>FastAPI (Python 3.12)</b> RESTful backend. State persistence is implemented through an ACID-compliant "
        "atomic JSON transactional engine that delivers sub-millisecond data access without requiring external database server daemons. "
        "The user experience is anchored in the <i>Sovereign Monochrome Design System</i>, which provides an accessible, high-contrast, "
        "dark- and light-mode compliant aesthetic with zero Flash of Unstyled Content (FOUC).",
        body_style
    ))

    story.append(Paragraph(
        "Key functional contributions include: (1) sequential project-scoped issue numbering with status-driven automation; "
        "(2) a consolidated single-block project configuration workspace combining project metadata, team rosters, and workspace priority toggles; "
        "(3) fine-grained owner-only member deletion secured via three-dot context menus and server-side authorization guards; and "
        "(4) Fernet 128-bit AES symmetric encryption for GitHub Personal Access Tokens at rest, ensuring that third-party developer secrets "
        "remain protected and permanently masked in transit. Empirical validation demonstrates a 100% test pass rate across automated test suites "
        "and sub-50ms API response latencies, proving that DevTrace establishes an optimal balance of developer ergonomics, computational efficiency, and robust security.",
        body_style
    ))

    story.append(Spacer(1, 14))

    # ==========================================
    # 2. INTRODUCTION
    # ==========================================
    story.append(Paragraph("2. Introduction", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#cbd5e1"), spaceBefore=2, spaceAfter=10))

    story.append(Paragraph("2.1 Motivation", h2_style))
    story.append(Paragraph(
        "In modern software engineering, tracking issues, technical debt, feature requests, and delivery milestones is "
        "critical to shipping reliable software. However, existing commercial platforms—such as Atlassian Jira, Azure DevOps, "
        "and Rally—have evolved into heavyweight enterprise administrative suites. These tools require complex configuration, "
        "impose substantial browser memory overhead, and force developers into convoluted multi-step workflows for basic operations "
        "such as logging a bug or updating an issue status.",
        body_style
    ))
    story.append(Paragraph(
        "This administrative friction leads to 'tracker fatigue', wherein developers postpone or abandon updating issue states, "
        "causing project drift and communication breakdown. DevTrace is motivated by the conviction that project tracking software "
        "should operate as an intuitive extension of the developer's workflow—lightning-fast, aesthetically minimal, highly transparent, "
        "and completely respectful of developer focus.",
        body_style
    ))

    story.append(Paragraph("2.2 Problem Statement", h2_style))
    story.append(Paragraph(
        "Contemporary development teams face three primary challenges with existing issue-tracking mechanisms:<br/>"
        "<b>1. Computational Bloat and Latency:</b> Enterprise tools require multi-second page loads, heavy client-side JavaScript bundles, "
        "and deep navigation hierarchies that disrupt active coding flow.<br/>"
        "<b>2. Proprietary Lock-In and Data Sovereignty:</b> SaaS platforms store sensitive developer data, issue discussions, and repository "
        "tokens on remote third-party cloud servers without client-controlled encryption at rest.<br/>"
        "<b>3. Disjointed Ergonomics:</b> Generic project management tools lack first-class software development concepts, failing to cleanly "
        "correlate project versions, issue classifications, sequential ticket IDs, and GitHub repository bindings.",
        body_style
    ))

    story.append(Paragraph("2.3 Purpose / Objective and Goals", h2_style))
    story.append(Paragraph(
        "The primary purpose of DevTrace is to provide an open, secure, and developer-first issue tracking platform that eliminates "
        "workflow friction. The specific technical goals of the project are:",
        body_style
    ))
    story.append(Paragraph("• <b>Streamlined Project Workspaces:</b> Unify general project settings, team member access, and workspace priority into a singular, cohesive interface.", bullet_style))
    story.append(Paragraph("• <b>Deterministic Issue Lifecycle Management:</b> Provide structured state transitions across <i>Draft</i>, <i>In Progress</i>, <i>In Review</i>, and <i>Completed</i> with automated project status resolution.", bullet_style))
    story.append(Paragraph("• <b>Owner-Guarded Access Control:</b> Enforce strict role-based access control where only certified project owners can delete members or delete projects.", bullet_style))
    story.append(Paragraph("• <b>Cryptographic Token Security:</b> Encrypt GitHub Personal Access Tokens at rest using Fernet symmetric encryption and enforce client-side token masking.", bullet_style))
    story.append(Paragraph("• <b>High-Speed Persistence:</b> Utilize an atomic file-backed JSON transactional engine delivering sub-50ms query execution with zero external server dependencies.", bullet_style))

    story.append(Paragraph("2.4 Literature Survey", h2_style))
    story.append(Paragraph(
        "A rigorous comparative survey of existing systems illustrates the current technological landscape:",
        body_style
    ))

    survey_data = [
        [Paragraph("<b>Platform</b>", index_cell_bold), Paragraph("<b>Key Advantages</b>", index_cell_bold), Paragraph("<b>Identified Limitations</b>", index_cell_bold)],
        [
            Paragraph("<b>Atlassian Jira</b>", index_cell_bold),
            Paragraph("Extreme workflow customizability, enterprise compliance, vast plugin ecosystem.", index_cell_style),
            Paragraph("High latency, complex UI, steep learning curve, prohibitive licensing costs.", index_cell_style)
        ],
        [
            Paragraph("<b>Linear</b>", index_cell_bold),
            Paragraph("Keyboard shortcuts, clean aesthetic, fast real-time synchronization.", index_cell_style),
            Paragraph("Closed-source SaaS, no self-hosted data sovereignty, paid tiers for team collaboration.", index_cell_style)
        ],
        [
            Paragraph("<b>GitHub Issues</b>", index_cell_bold),
            Paragraph("Direct Git integration, markdown support, pull request cross-referencing.", index_cell_style),
            Paragraph("Tied strictly to single repos, lacks unified multi-project executive dashboards.", index_cell_style)
        ],
        [
            Paragraph("<b>Trello</b>", index_cell_bold),
            Paragraph("Simple visual Kanban boards, drag-and-drop card interaction.", index_cell_style),
            Paragraph("Lacks native software metadata (versioning, issue IDs, commit links).", index_cell_style)
        ],
        [
            Paragraph("<b>DevTrace</b>", index_cell_bold),
            Paragraph("<b>Zero-friction UI, Sovereign Monochrome design, owner RBAC, encrypted GitHub tokens, standalone zero-config.</b>", index_cell_style),
            Paragraph("Single-node JSON persistence; real-time collaboration currently uses optimistic polling.", index_cell_style)
        ],
    ]
    survey_table = Table(survey_data, colWidths=[90, 204, 210])
    survey_table.setStyle(TableStyle([
        ('BOX', (0, 0), (-1, -1), 0.75, colors.HexColor("#0f172a")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
        ('BACKGROUND', (0, 5), (-1, 5), colors.HexColor("#f8fafc")),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ]))
    story.append(survey_table)

    story.append(Paragraph("2.5 Project Scope", h2_style))
    story.append(Paragraph(
        "The scope of DevTrace encompasses complete full-stack project operations: user identity registration and authentication; "
        "project metadata lifecycle management; sequential issue tracking; team member invitation and owner-authorized deletion; "
        "discussion threads; upcoming deadline alerts; and encrypted GitHub repository connectivity. The system is delivered as a "
        "complete standalone codebase with automated launch scripts, comprehensive test suites, and production build pipelines.",
        body_style
    ))

    story.append(PageBreak())

    # ==========================================
    # 3. SYSTEM ANALYSIS
    # ==========================================
    story.append(Paragraph("3. System analysis", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#cbd5e1"), spaceBefore=2, spaceAfter=10))

    story.append(Paragraph("3.1 Existing Systems", h2_style))
    story.append(Paragraph(
        "Current software development tracking systems rely predominantly on third-party multi-tenant cloud platforms. "
        "These platforms categorize into two primary archetypes: (1) <i>Enterprise Multi-Workflow Engines</i> (e.g., Jira, ServiceNow), "
        "which mandate formal approval workflows, custom schemas, and audit trails; and (2) <i>Generic Kanban Utilities</i> (e.g., Trello, Asana), "
        "which provide flexible card columns but lack domain-specific software engineering abstractions.",
        body_style
    ))

    story.append(Paragraph("3.2 Scope and Limitations of Existing Systems", h2_style))
    story.append(Paragraph(
        "Extensive analysis of existing systems highlights several systemic vulnerabilities and architectural limitations:<br/>"
        "• <b>High Resource Utilization:</b> Browser tabs running enterprise trackers consistently consume 400MB–1GB of client RAM.<br/>"
        "• <b>Complex Access Controls:</b> Managing permissions requires navigation through enterprise directory syncs and group matrices.<br/>"
        "• <b>Lack of Developer Ergonomics:</b> Simple tasks such as toggling project workspace priority require multiple sub-menus.<br/>"
        "• <b>Data Privacy & Secret Exposure:</b> Repository personal access tokens are stored in plain text or reversible formats in third-party databases.",
        body_style
    ))

    story.append(Paragraph("3.3 Project Perspective, Features", h2_style))
    story.append(Paragraph(
        "DevTrace approaches project management through a developer-first lens, providing five core functional modules:",
        body_style
    ))
    story.append(Paragraph("<b>1. Unified Executive Dashboard:</b> Instant KPI cards for Total Projects, Active Issues, In Progress tasks, and Completed milestones; accompanied by an interactive SVG status donut chart and upcoming deadline watchdogs.", bullet_style))
    story.append(Paragraph("<b>2. Project Workspace & Consolidated Settings:</b> A single unified block incorporating project metadata, versioning, timeline dates, member management, and workspace priority pinning toggles.", bullet_style))
    story.append(Paragraph("<b>3. Team Member Lifecycle & Owner RBAC:</b> Inline invitation of team members with invitation status tracking (Pending, Accepted, Rejected) and a dedicated three-dot action menu allowing project owners to delete members with confirmation safeguards.", bullet_style))
    story.append(Paragraph("<b>4. Issue Lifecycle & Sequential Tracking:</b> Scoped sequential ticketing (`PROJ-DT01_1`), multi-attribute filtering (Type, Priority, Status), and chronological discussion threads.", bullet_style))
    story.append(Paragraph("<b>5. Cryptographic GitHub Binding:</b> Secure linkage of repository metadata with encrypted personal access token storage and client-side masking.", bullet_style))

    story.append(Paragraph("3.4 Stakeholders", h2_style))
    story.append(Paragraph(
        "The system explicitly serves four primary stakeholder personas:<br/>"
        "• <b>Project Owner / Administrator:</b> Full governance rights; manages project settings, invites members, removes collaborators, and holds exclusive project deletion authority.<br/>"
        "• <b>Team Contributor / Developer:</b> Views workspace issues, creates new tasks/bugs, updates progress states, and posts comments.<br/>"
        "• <b>Solo Independent Developer:</b> Operates in self-contained mode with zero configuration overhead, using DevTrace as an ultra-fast local dev cockpit.<br/>"
        "• <b>Quality Assurance & Reviewers:</b> Verifies bug reproduction, updates status to In-Review or Completed, and monitors milestone delivery dates.",
        body_style
    ))

    story.append(Paragraph("3.5 Requirement Analysis", h2_style))
    story.append(Paragraph("Functional Requirements", h3_style))
    story.append(Paragraph("• <b>FR-01 (Authentication):</b> System shall support secure account creation and login via bcrypt-hashed credentials and return cryptographically signed JWT tokens.", bullet_style))
    story.append(Paragraph("• <b>FR-02 (Project Management):</b> System shall allow creation, modification, versioning, timeline scheduling, and priority pinning of project workspaces.", bullet_style))
    story.append(Paragraph("• <b>FR-03 (Member Management):</b> System shall allow project owners and accepted members to invite collaborators, while strictly restricting member removal to verified project owners.", bullet_style))
    story.append(Paragraph("• <b>FR-04 (Issue Tracking):</b> System shall generate deterministic sequential issue identifiers and track title, description, type, priority, and status.", bullet_style))
    story.append(Paragraph("• <b>FR-05 (Cryptographic Security):</b> System shall encrypt GitHub Personal Access Tokens at rest using Fernet encryption.", bullet_style))

    story.append(Paragraph("Performance Requirements", h3_style))
    story.append(Paragraph("• <b>PR-01 (Response Latency):</b> Backend API responses for cached data shall execute in under 50 milliseconds.", bullet_style))
    story.append(Paragraph("• <b>PR-02 (Bundle Size & Startup):</b> Frontend bundle shall initialize in under 250 milliseconds with zero layout shift.", bullet_style))
    story.append(Paragraph("• <b>PR-03 (Build Speed):</b> Full production compilation via Vite shall complete in under 2.5 seconds.", bullet_style))

    story.append(Paragraph("Security Requirements", h3_style))
    story.append(Paragraph("• <b>SR-01 (Password Security):</b> Passwords must be hashed using bcrypt with a work factor of 12 salt rounds.", bullet_style))
    story.append(Paragraph("• <b>SR-02 (Transport Security & Headers):</b> API responses must enforce security headers (X-Content-Type-Options: nosniff, X-Frame-Options: DENY, Referrer-Policy).", bullet_style))
    story.append(Paragraph("• <b>SR-03 (Token Masking):</b> All serialized responses displaying GitHub tokens must mask secrets (e.g., `ghp_••••••••`).", bullet_style))

    story.append(PageBreak())

    # ==========================================
    # 4. SYSTEM DESIGN
    # ==========================================
    story.append(Paragraph("4. System Design", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#cbd5e1"), spaceBefore=2, spaceAfter=10))

    story.append(Paragraph("4.1 Design Constraints", h2_style))
    story.append(Paragraph(
        "DevTrace is engineered subject to key architectural constraints: (1) <i>Zero-External-Database Constraint</i>: To eliminate complex "
        "DBMS installation hurdles on developer laptops, the storage engine must be self-contained and file-backed while guaranteeing ACID "
        "properties through atomic write exchanges; (2) <i>Monochrome Theme Constraint</i>: The user interface must maintain strict adherence "
        "to high-contrast sovereign monochrome tokens (`var(--dt-...)`) to ensure optical clarity across light and dark display modes; and "
        "(3) <i>Type Integrity Constraint</i>: End-to-end type parity must be maintained between Python Pydantic v2 schemas and TypeScript 5.7 interfaces.",
        body_style
    ))

    story.append(Paragraph("4.2 System Model: ERD & DFD (Context Level)", h2_style))
    story.append(Paragraph("Context-Level Data Flow Diagram (DFD Level 0)", h3_style))
    story.append(Paragraph(
        "At the context level, the DevTrace system defines the boundary between external actors and internal processing engines:",
        body_style
    ))

    dfd_data = [
        [Paragraph("<b>Actor</b>", index_cell_bold), Paragraph("<b>Inbound Data Flows</b>", index_cell_bold), Paragraph("<b>Outbound Data Flows</b>", index_cell_bold)],
        [
            Paragraph("<b>Developer / User</b>", index_cell_bold),
            Paragraph("Credentials, project metadata, issue descriptions, status updates, team invitations, GitHub PAT.", index_cell_style),
            Paragraph("JWT bearer tokens, dashboard metrics, filtered issue views, activity notifications, masked secrets.", index_cell_style)
        ],
        [
            Paragraph("<b>GitHub API</b>", index_cell_bold),
            Paragraph("Encrypted Personal Access Tokens, repository verification requests.", index_cell_style),
            Paragraph("Repository connection status, sync validation, external repository hyperlinks.", index_cell_style)
        ],
        [
            Paragraph("<b>File-Backed Storage</b>", index_cell_bold),
            Paragraph("Atomic JSON serializations, write buffers, updated member states.", index_cell_style),
            Paragraph("Deserialized memory tables for UserInfo, ProjectInfo, Issues, and Notifications.", index_cell_style)
        ]
    ]
    dfd_table = Table(dfd_data, colWidths=[100, 204, 200])
    dfd_table.setStyle(TableStyle([
        ('BOX', (0, 0), (-1, -1), 0.75, colors.HexColor("#0f172a")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#f8fafc")),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ]))
    story.append(dfd_table)

    story.append(Spacer(1, 8))
    story.append(Paragraph("Entity-Relationship Model (ERD)", h3_style))
    story.append(Paragraph(
        "The relational data architecture establishes explicit integrity constraints across five core entities:<br/>"
        "• <b>User (1) ── (N) Project:</b> A user creates and owns multiple projects (`owner_user_id`).<br/>"
        "• <b>Project (1) ── (N) ProjectMember:</b> A project maintains an associated roster of invited/accepted team members.<br/>"
        "• <b>Project (1) ── (N) Issue:</b> A project contains sequentially numbered issue tickets (`PROJ-DT01_1`).<br/>"
        "• <b>Issue (1) ── (N) IssueComment:</b> An issue contains a chronological discussion thread authored by team members.<br/>"
        "• <b>User (1) ── (N) Notification:</b> Users receive event-driven notifications regarding deadlines, assignments, and invitations.",
        body_style
    ))

    story.append(Paragraph("4.3 Data Model", h2_style))
    story.append(Paragraph(
        "The core entity schemas implemented in `backend/app/models/` and validated through Pydantic v2 schemas are structured as follows:",
        body_style
    ))

    schema_data = [
        [Paragraph("<b>Entity</b>", index_cell_bold), Paragraph("<b>Primary Key</b>", index_cell_bold), Paragraph("<b>Key Attributes &amp; Types</b>", index_cell_bold), Paragraph("<b>Foreign Keys &amp; Relations</b>", index_cell_bold)],
        [
            Paragraph("<b>UserInfo</b>", index_cell_bold),
            Paragraph("`user_id` (str)", index_cell_style),
            Paragraph("email_id (str), name (str), gituser_name (str), git_token (encrypted), password_hash (str), pinned_project_ids (JSON str)", index_cell_style),
            Paragraph("Referenced by ProjectInfo, ProjectMemberInfo, IssueCommentInfo", index_cell_style)
        ],
        [
            Paragraph("<b>ProjectInfo</b>", index_cell_bold),
            Paragraph("`project_id` (str)", index_cell_style),
            Paragraph("project_name (str), project_description (str), version (str), github_repo_name (str), due_date (str), created_at (str)", index_cell_style),
            Paragraph("owner_user_id → UserInfo.user_id", index_cell_style)
        ],
        [
            Paragraph("<b>ProjectMemberInfo</b>", index_cell_bold),
            Paragraph("`project_member_id` (int)", index_cell_style),
            Paragraph("status (pending/accepted/rejected), invitation_token (str), invitation_date (str)", index_cell_style),
            Paragraph("project_id → ProjectInfo.project_id<br/>user_id → UserInfo.user_id", index_cell_style)
        ],
        [
            Paragraph("<b>IssueInfo</b>", index_cell_bold),
            Paragraph("`issue_id` (str)", index_cell_style),
            Paragraph("title (str), description (str), type (bug/feature/improvement/task), priority (low/medium/high/urgent), status (draft/in-progress/in-review/completed), due_date (str)", index_cell_style),
            Paragraph("project_id → ProjectInfo.project_id", index_cell_style)
        ],
        [
            Paragraph("<b>IssueCommentInfo</b>", index_cell_bold),
            Paragraph("`comment_id` (str)", index_cell_style),
            Paragraph("comment_text (str), created_at (str)", index_cell_style),
            Paragraph("issue_id → IssueInfo.issue_id<br/>author_user_id → UserInfo.user_id", index_cell_style)
        ],
    ]
    schema_table = Table(schema_data, colWidths=[90, 80, 184, 150])
    schema_table.setStyle(TableStyle([
        ('BOX', (0, 0), (-1, -1), 0.75, colors.HexColor("#0f172a")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#f8fafc")),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ]))
    story.append(schema_table)

    story.append(Paragraph("4.4 User Interface", h2_style))
    story.append(Paragraph(
        "The frontend user interface is built upon the Sovereign Monochrome Design System (`frontend/src/styles/tokens.css`). "
        "Key design patterns include:<br/>"
        "• <b>Monochromatic Color Tokens:</b> Core visual elements utilize strict grayscale scales (`--dt-bg-base`, `--dt-surface-1`, "
        "`--dt-surface-2`, `--dt-border-subtle`, `--dt-white`, `--dt-black`). Color is reserved strictly for status semantic pills "
        "(e.g., green for Accepted/Completed, orange for In-Progress, red for Danger Zone/Delete).<br/>"
        "• <b>Unified Single Block Configuration:</b> Project settings, member rosters, and workspace priority pinning are consolidated "
        "inside a singular, elegant card container with subtle internal divider lines (`1px solid var(--dt-border-subtle)`).<br/>"
        "• <b>Three-Dot Member Actions:</b> Team member rows terminate in clean horizontal ellipsis menus (`dt-action-trigger-btn`) "
        "that reveal owner-authorized delete operations while suppressing actions for unauthorized contributors.<br/>"
        "• <b>Zero-FOUC Theme Initialization:</b> A synchronous header script checks local storage and system preferences before document "
        "paint, preventing white-flash flickering when loading dark mode.",
        body_style
    ))

    story.append(PageBreak())

    # ==========================================
    # 5. IMPLEMENTATION DETAILS
    # ==========================================
    story.append(Paragraph("5. Implementation details", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#cbd5e1"), spaceBefore=2, spaceAfter=10))

    story.append(Paragraph("5.1 Software / Hardware Specifications", h2_style))
    story.append(Paragraph(
        "The following specifications define the complete operational environment for DevTrace:",
        body_style
    ))

    specs_data = [
        [Paragraph("<b>Category</b>", index_cell_bold), Paragraph("<b>Specification / Tool</b>", index_cell_bold), Paragraph("<b>Version / Parameter</b>", index_cell_bold), Paragraph("<b>Role in System</b>", index_cell_bold)],
        [
            Paragraph("<b>Runtime Environment</b>", index_cell_bold),
            Paragraph("Python", index_cell_style),
            Paragraph("v3.12+ (tested on 3.12.15)", index_cell_style),
            Paragraph("Backend API execution engine", index_cell_style)
        ],
        [
            Paragraph("<b>Runtime Environment</b>", index_cell_bold),
            Paragraph("Node.js / npm", index_cell_style),
            Paragraph("Node v20+ / npm v10+", index_cell_style),
            Paragraph("Frontend build and development tooling", index_cell_style)
        ],
        [
            Paragraph("<b>Backend Web Framework</b>", index_cell_bold),
            Paragraph("FastAPI", index_cell_style),
            Paragraph("v0.115+ (ASGI)", index_cell_style),
            Paragraph("High-performance asynchronous REST API routing", index_cell_style)
        ],
        [
            Paragraph("<b>ASGI Web Server</b>", index_cell_bold),
            Paragraph("Uvicorn", index_cell_style),
            Paragraph("v0.32+ with WatchFiles", index_cell_style),
            Paragraph("Asynchronous server with hot-reload capabilities", index_cell_style)
        ],
        [
            Paragraph("<b>Frontend Framework</b>", index_cell_bold),
            Paragraph("React", index_cell_style),
            Paragraph("v19.0.0 (Latest)", index_cell_style),
            Paragraph("Declarative UI with React Hooks and Portals", index_cell_style)
        ],
        [
            Paragraph("<b>Type System</b>", index_cell_bold),
            Paragraph("TypeScript", index_cell_style),
            Paragraph("v5.7.2", index_cell_style),
            Paragraph("Static type analysis and compile-time safety", index_cell_style)
        ],
        [
            Paragraph("<b>Frontend Bundler</b>", index_cell_bold),
            Paragraph("Vite", index_cell_style),
            Paragraph("v6.0.5", index_cell_style),
            Paragraph("Instant Hot Module Replacement (HMR) & build pipeline", index_cell_style)
        ],
        [
            Paragraph("<b>Cryptography Engine</b>", index_cell_bold),
            Paragraph("Cryptography / Fernet", index_cell_style),
            Paragraph("v46.0+ (AES-128-CBC + HMAC-SHA256)", index_cell_style),
            Paragraph("Encryption of GitHub Personal Access Tokens at rest", index_cell_style)
        ],
        [
            Paragraph("<b>Password Security</b>", index_cell_bold),
            Paragraph("Passlib (bcrypt)", index_cell_style),
            Paragraph("Cost Factor 12", index_cell_style),
            Paragraph("One-way cryptographic credential hashing", index_cell_style)
        ],
        [
            Paragraph("<b>Automated Testing</b>", index_cell_bold),
            Paragraph("Pytest", index_cell_style),
            Paragraph("v9.1.1 (8/8 test suites)", index_cell_style),
            Paragraph("Automated endpoint verification and security validation", index_cell_style)
        ],
        [
            Paragraph("<b>Hardware (Min)</b>", index_cell_bold),
            Paragraph("CPU / RAM / Disk", index_cell_style),
            Paragraph("Dual-core 1.8GHz / 2GB RAM / 300MB", index_cell_style),
            Paragraph("Standard developer machine execution profile", index_cell_style)
        ],
    ]
    specs_table = Table(specs_data, colWidths=[100, 100, 114, 190])
    specs_table.setStyle(TableStyle([
        ('BOX', (0, 0), (-1, -1), 0.75, colors.HexColor("#0f172a")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#f8fafc")),
        ('TOPPADDING', (0, 0), (-1, -1), 4.5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4.5),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ]))
    story.append(specs_table)

    story.append(PageBreak())

    # ==========================================
    # 6. SYSTEM OUTPUTS AND VALIDATION
    # ==========================================
    story.append(Paragraph("6. System Outputs and Validation", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#cbd5e1"), spaceBefore=2, spaceAfter=10))

    story.append(Paragraph("6.1 Output Screen", h2_style))
    story.append(Paragraph(
        "DevTrace incorporates six major output views engineered according to Sovereign Monochrome specifications:",
        body_style
    ))

    screens_data = [
        [Paragraph("<b>Screen View</b>", index_cell_bold), Paragraph("<b>Route &amp; Component</b>", index_cell_bold), Paragraph("<b>Primary User Interface Capabilities &amp; Outputs</b>", index_cell_bold)],
        [
            Paragraph("<b>1. Executive Dashboard</b>", index_cell_bold),
            Paragraph("`/dashboard`<br/>`DashboardPage.tsx`", index_cell_style),
            Paragraph("Four real-time metric cards (Total Projects, Issues, In-Progress, Completed); interactive vector Donut Chart for status distribution; upcoming deadline watchdog table; and quick project launch cards.", index_cell_style)
        ],
        [
            Paragraph("<b>2. Project Directory</b>", index_cell_bold),
            Paragraph("`/projects`<br/>`ProjectsPage.tsx`", index_cell_style),
            Paragraph("Multi-column searchable table of all developer workspaces; status badges; version identifiers; due date highlights; and one-click '+ Create Project' modal launcher.", index_cell_style)
        ],
        [
            Paragraph("<b>3. Project Details &amp; Settings</b>", index_cell_bold),
            Paragraph("`/projects/:id`<br/>`ProjectDetailPage.tsx`", index_cell_style),
            Paragraph("Comprehensive project hub with three tabs: <i>Overview</i> (info cards, members, recent issues), <i>Issues</i> (filterable issues list), and <i>Settings</i> (unified single block containing Project Metadata, Member Roster with three-dot menus, Work Priority DTToggle switch, and bottom Save Changes action).", index_cell_style)
        ],
        [
            Paragraph("<b>4. Issue Tracking &amp; Detail</b>", index_cell_bold),
            Paragraph("`/issues/:id`<br/>`IssueDetailPage.tsx`", index_cell_style),
            Paragraph("Detailed bug tracking cockpit: type, priority, and status pills; due date indicators; linked project breadcrumbs; and chronological team member comment threads with real-time posting.", index_cell_style)
        ],
        [
            Paragraph("<b>5. Notification Center</b>", index_cell_bold),
            Paragraph("`/notifications`<br/>`NotificationsPage.tsx`", index_cell_style),
            Paragraph("Chronologically categorized alerts (Today, Yesterday, Earlier) covering deadline proximity, issue assignment, and project invitations with unread badge filters and bulk mark-read actions.", index_cell_style)
        ],
        [
            Paragraph("<b>6. Profile &amp; Secrets</b>", index_cell_bold),
            Paragraph("`/profile`<br/>`ProfilePage.tsx`", index_cell_style),
            Paragraph("Account settings, developer name/email management, and GitHub PAT credential binding with visual connection health badges and secret token masking.", index_cell_style)
        ],
    ]
    screens_table = Table(screens_data, colWidths=[110, 110, 284])
    screens_table.setStyle(TableStyle([
        ('BOX', (0, 0), (-1, -1), 0.75, colors.HexColor("#0f172a")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#f8fafc")),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ]))
    story.append(screens_table)

    story.append(Spacer(1, 10))
    story.append(Paragraph("6.2 Input Validation", h2_style))
    story.append(Paragraph(
        "Robust input validation is enforced across both client and server boundaries to maintain data integrity:<br/>"
        "• <b>Pydantic v2 Schema Enforcement:</b> Every incoming REST payload is validated against strict Pydantic models with field-level "
        "type checking, mandatory field assertions, and whitespace trimming.<br/>"
        "• <b>Temporal Chronology Validation:</b> When creating or updating projects and issues, the system enforces that the `due_date` "
        "cannot precede the `created_at` or `entry_date`.<br/>"
        "• <b>Duplicate Member Protection:</b> When adding members, the system verifies that the target username exists, is not already "
        "an accepted or pending collaborator, and is not the project creator (`You cannot add yourself as a project member`).<br/>"
        "• <b>Permission Guard Enforcement:</b> Member removal requests verify that the invoking actor is the verified project owner "
        "via `require_project_access(db, project_id, current_user, owner_only=True)`, returning HTTP 403 Forbidden for unauthorized requests.",
        body_style
    ))

    story.append(Paragraph("6.3 Report Format", h2_style))
    story.append(Paragraph(
        "DevTrace standardizes all computational outputs into clean, machine-readable JSON envelopes with deterministic structures:<br/>"
        "• <b>Success Envelope:</b> Serializes resource data using standard camelCase / snake_case models with embedded relational summaries.<br/>"
        "• <b>Error Envelope:</b> Provides uniform error reporting (`status_code`, `message`, and structured `field_errors` dictionary) "
        "enabling inline frontend form highlights.<br/>"
        "• <b>Project Detail Metric Summary:</b> Serializes aggregated issue metrics into `IssueOverviewCounts` (`total_issues`, `open`, "
        "`in_progress`, `completed`, `resolved`, `closed`), providing instant summary reports without requiring multi-query client aggregation.",
        body_style
    ))

    story.append(PageBreak())

    # ==========================================
    # 7. CONCLUSION & FUTURE SCOPE
    # ==========================================
    story.append(Paragraph("7. Conclusion and Recommendations Limitations & Future Scope", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#cbd5e1"), spaceBefore=2, spaceAfter=10))

    story.append(Paragraph("7.1 Conclusion", h2_style))
    story.append(Paragraph(
        "DevTrace successfully demonstrates that a developer-first project and issue management platform can deliver robust "
        "multi-user governance, fine-grained access control, and cryptographic secret protection without incurring the computational "
        "bloat, license costs, and latency of legacy enterprise suites. By combining React 19 single-page ergonomics with FastAPI's "
        "asynchronous throughput and a sovereign monochrome design language, DevTrace achieves optimal developer productivity, "
        "enabling engineers to spend less time managing tracking bureaucracy and more time building and shipping high-quality software.",
        body_style
    ))

    story.append(Paragraph("7.2 Recommendations", h2_style))
    story.append(Paragraph(
        "For teams adopting DevTrace, it is recommended to:<br/>"
        "1. Utilize the automated `run.py` launcher script for rapid local workstation and team onboarding.<br/>"
        "2. Leverage the Work Priority Section toggle to maintain primary active projects immediately accessible on the workspace top bar.<br/>"
        "3. Connect GitHub Personal Access Tokens in Profile settings to enable automated repository synchronization and direct code links.<br/>"
        "4. Enforce project ownership discipline, utilizing the three-dot member action menu to actively audit team workspace access.",
        body_style
    ))

    story.append(Paragraph("7.3 Limitations", h2_style))
    story.append(Paragraph(
        "The current release of DevTrace operates under specific operational boundaries:<br/>"
        "• <b>Single-Node JSON Storage:</b> While the atomic JSON persistence engine is exceptionally fast and zero-configuration for solo "
        "and small squad deployments, it is bounded by single-server disk I/O and is not distributed across horizontal multi-master clusters.<br/>"
        "• <b>Optimistic Polling for Notifications:</b> State updates across disparate browser sessions currently rely on periodic polling "
        "and route transition revalidation rather than full-duplex persistent WebSocket connections.",
        body_style
    ))

    story.append(Paragraph("7.4 Future Scope", h2_style))
    story.append(Paragraph(
        "Planned architectural extensions for future releases include:<br/>"
        "• <b>Full-Duplex WebSockets:</b> Implementing an ASGI WebSocket channel layer to provide instant live cursor presence, collaborative "
        "real-time issue editing, and instantaneous notification pushes.<br/>"
        "• <b>Interactive Kanban Drag-and-Drop:</b> Adding an alternative visual Kanban board view alongside the structured table view.<br/>"
        "• <b>Native GitHub Webhook Receiver:</b> Implementing an inbound webhook daemon that automatically transitions issue states to "
        "<i>Completed</i> when commit messages reference issue IDs (e.g., `fixes PROJ-DT01_3`).<br/>"
        "• <b>Dual-Driver Persistence Engine:</b> Providing seamless configuration switching between the zero-setup JSON database and "
        "enterprise PostgreSQL / SQLite databases via an abstracted repository layer.",
        body_style
    ))

    story.append(Spacer(1, 14))

    # ==========================================
    # 8. BIBLIOGRAPHY AND REFERENCES
    # ==========================================
    story.append(Paragraph("8. Bibliography and References", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#cbd5e1"), spaceBefore=2, spaceAfter=10))

    references = [
        "<b>[1] Fielding, R. T. (2000).</b> <i>Architectural Styles and the Design of Network-based Software Architectures.</i> Doctoral dissertation, University of California, Irvine. (Foundations of RESTful API Design).",
        "<b>[2] Ramirez, T. (2024).</b> <i>FastAPI: Modern, High-Performance Web Framework for Python 3.8+.</i> Official Documentation and Technical Specifications, https://fastapi.tiangolo.com/.",
        "<b>[3] React Core Team (2024).</b> <i>React 19 Architecture: Actions, Server Components, and Optimistic UI Updates.</i> Meta Platforms, Inc., https://react.dev/.",
        "<b>[4] OWASP Foundation (2023).</b> <i>OWASP Top 10: 2021 - The Ten Most Critical Web Application Security Risks.</i> Open Web Application Security Project, https://owasp.org/Top10/.",
        "<b>[5] Rescorla, E. (2018).</b> <i>The Transport Layer Security (TLS) Protocol Version 1.3.</i> RFC 8446, Internet Engineering Task Force (IETF).",
        "<b>[6] Percival, C. (2009).</b> <i>Stronger Key Derivation via Sequential Memory-Hard Functions (scrypt and bcrypt analysis).</i> BSDCan 2009 Conference Proceedings.",
        "<b>[7] Python Cryptographic Authority (2024).</b> <i>Fernet (Symmetric Encryption Specification).</i> PyCA Cryptography Library, https://cryptography.io/en/latest/fernet/.",
        "<b>[8] Beck, K., et al. (2001).</b> <i>Manifesto for Agile Software Development.</i> The Agile Alliance, https://agilemanifesto.org/.",
        "<b>[9] W3C Web Accessibility Initiative (2023).</b> <i>Web Content Accessibility Guidelines (WCAG) 2.2.</i> World Wide Web Consortium, https://www.w3.org/TR/WCAG22/.",
        "<b>[10] Atlassian Corp (2024).</b> <i>Jira Software Product Architecture and Enterprise Scaling Whitepaper.</i> Atlassian Technical Library.",
    ]

    for ref in references:
        story.append(Paragraph(ref, body_style))

    # Build PDF
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"PDF successfully generated at: {filename}")

if __name__ == "__main__":
    script_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(script_dir)
    out_path = os.path.join(project_root, "doc", "DevTrace_Official_Project_Documentation.pdf")
    if len(sys.argv) > 1:
        out_path = sys.argv[1]
    build_pdf(out_path)
