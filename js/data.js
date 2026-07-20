/* ============================================================
   MERIDIAN — MOCK DATA LAYER
   Everything in this file is fabricated. No real tax logic,
   no real OCR, no real AI. See README for what's simulated.
   ============================================================ */

const DATA = (function () {

  // ---------- USERS / ROLES ----------
  // Six roles, one shell. Priya has two hats (preparer + her own
  // personal return as a client) to demonstrate the dual-role case.
  const USERS = [
    { id: 'u-maria',  name: 'Maria Chen',     initials: 'MC', role: 'client',   returnIds: ['r-1040-maria'], isNewClient: true,  title: 'Individual client' },
    { id: 'u-david',  name: 'David Okafor',   initials: 'DO', role: 'client',   returnIds: ['r-1120s-okafor'], isNewClient: false, title: 'Business owner · Okafor Design LLC' },
    { id: 'u-priya',  name: 'Priya Nair',     initials: 'PN', role: 'preparer', returnIds: ['r-1040-priya'], title: 'Senior Tax Preparer', staffReturnIds: ['r-1040-maria','r-1040-priya','r-1065-summit'] },
    { id: 'u-tom',    name: 'Tom Reyes',      initials: 'TR', role: 'reviewer', title: 'Reviewing CPA', staffReturnIds: ['r-1120s-okafor','r-1040-vance','r-1065-summit'] },
    { id: 'u-sarah',  name: 'Sarah Whitfield',initials: 'SW', role: 'admin',    title: 'Firm Administrator' },
    { id: 'u-jake',   name: 'Jake Sullivan',  initials: 'JS', role: 'seasonal', title: 'Seasonal Preparer (Jan–Apr access)', staffReturnIds: ['r-1040-vance'] },
  ];

  const ROLE_LABELS = {
    client: 'Client', preparer: 'Preparer', reviewer: 'Reviewer',
    admin: 'Firm Admin', seasonal: 'Seasonal Staff'
  };

  // ---------- RETURNS ----------
  const RETURNS = [
    { id: 'r-1040-maria',   client: 'Maria Chen',    entity: 'Maria Chen',            form: 'Form 1040', year: 2025, status: 'documents_needed', owner: 'u-priya', due: '2026-08-15', openItems: 3, updated: '2026-07-17', value: 0 },
    { id: 'r-1120s-okafor', client: 'David Okafor',  entity: 'Okafor Design LLC',      form: 'Form 1120-S', year: 2025, status: 'client_review', owner: 'u-tom',  due: '2026-07-22', openItems: 1, updated: '2026-07-18', value: 412000 },
    { id: 'r-1040-priya',   client: 'Priya Nair',    entity: 'Priya Nair (personal)',  form: 'Form 1040', year: 2025, status: 'in_preparation', owner: 'u-priya', due: '2026-10-15', openItems: 2, updated: '2026-07-14', value: 0 },
    { id: 'r-1040-vance',   client: 'Owen Vance',    entity: 'Owen Vance',             form: 'Form 1040', year: 2025, status: 'ready_for_review', owner: 'u-jake', due: '2026-07-20', openItems: 0, updated: '2026-07-19', value: 0 },
    { id: 'r-1065-summit',  client: 'Summit Rentals',entity: 'Summit Rentals LLC',     form: 'Form 1065', year: 2025, status: 'under_review', owner: 'u-tom', due: '2026-07-21', openItems: 4, updated: '2026-07-18', value: 890000 },
    { id: 'r-1040-alvarez', client: 'Lucia Alvarez', entity: 'Lucia Alvarez',          form: 'Form 1040', year: 2025, status: 'filed_accepted', owner: 'u-priya', due: '2026-04-15', openItems: 0, updated: '2026-04-10', value: 0 },
    { id: 'r-1040-park',    client: 'Ben Park',      entity: 'Ben Park',               form: 'Form 1040', year: 2025, status: 'not_started', owner: 'u-jake', due: '2026-10-15', openItems: 5, updated: '2026-07-05', value: 0 },
    { id: 'r-1120s-brightline', client: 'Brightline Studio', entity: 'Brightline Studio Inc.', form: 'Form 1120-S', year: 2025, status: 'in_preparation', owner: 'u-priya', due: '2026-09-15', openItems: 6, updated: '2026-07-16', value: 260000 },
  ];

  // Status vocabulary — deliberately small and shared by every audience.
  // Client-facing label is simpler; internal label carries more detail.
  const STATUS_META = {
    not_started:        { step: 0, client: 'Not started',       internal: 'Not started — awaiting kickoff',        tone: 'neutral' },
    documents_needed:   { step: 1, client: 'Action needed',     internal: 'Documents needed from client',          tone: 'amber' },
    in_preparation:     { step: 2, client: 'In progress',       internal: 'In preparation',                        tone: 'blue' },
    ready_for_review:   { step: 3, client: 'In progress',       internal: 'Ready for reviewer',                    tone: 'blue' },
    under_review:       { step: 3, client: 'In progress',       internal: 'Under review',                          tone: 'blue' },
    client_review:      { step: 4, client: 'Needs your review', internal: 'Sent to client for review / signature', tone: 'amber' },
    filed_accepted:     { step: 5, client: 'Filed & accepted',  internal: 'Filed — accepted by IRS',               tone: 'green' },
  };
  const STATUS_STEPS = ['Documents', 'Preparation', 'Review', 'Client sign-off', 'Filed'];

  // ---------- BULK DOCUMENT LIBRARY (challenge 9: scale) ----------
  const DOC_TYPES = [
    ['W-2', 'Wage statement'], ['1099-NEC', 'Nonemployee comp'], ['1099-DIV', 'Dividends'],
    ['1099-INT', 'Interest income'], ['1099-B', 'Broker transactions'], ['1099-R', 'Retirement distribution'],
    ['K-1', 'Partnership/S-corp share'], ['1098', 'Mortgage interest'], ['1098-T', 'Tuition statement'],
    ['Receipt', 'Deductible expense'], ['Bank Statement', 'Account activity'], ['Prior Return', 'Prior-year filing'],
    ['Engagement Letter', 'Signed agreement'], ['Mileage Log', 'Vehicle expense log'], ['Invoice', 'Client invoice'],
  ];
  const CATEGORIES = ['Income', 'Deductions', 'Entity Records', 'Correspondence', 'Prior Years'];

  function seededRandom(seed) {
    let s = seed;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }

  function generateDocuments() {
    const rnd = seededRandom(42);
    const docs = [];
    let n = 1;
    RETURNS.forEach((ret) => {
      const count = 18 + Math.floor(rnd() * 40); // 18–58 docs per return → 250+ total
      for (let i = 0; i < count; i++) {
        const [type, desc] = DOC_TYPES[Math.floor(rnd() * DOC_TYPES.length)];
        const cat = CATEGORIES[Math.floor(rnd() * CATEGORIES.length)];
        const day = 1 + Math.floor(rnd() * 27);
        const month = 1 + Math.floor(rnd() * 7);
        docs.push({
          id: `doc-${n++}`,
          returnId: ret.id,
          name: `${type} — ${ret.entity}${i > 0 ? ' #' + (i + 1) : ''}`,
          type, desc, category: cat,
          pages: 1 + Math.floor(rnd() * 6),
          uploaded: `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
          reviewed: rnd() > 0.35,
          flagged: rnd() > 0.85,
        });
      }
    });
    return docs;
  }
  const DOCUMENTS = generateDocuments();

  // ---------- TRACEABILITY: hand-authored, for Maria's return ----------
  // Each field links a return line to a source document + region + transform.
  const TRACE_DOCS = [
    { id: 'src-w2-maria',  name: 'W-2 — Lattice Software Inc.', pages: 1,
      thumb: 'w2' },
    { id: 'src-1099int-maria', name: '1099-INT — Redwood Credit Union', pages: 1,
      thumb: '1099int' },
    { id: 'src-1099b-maria', name: '1099-B — Fidelity Brokerage', pages: 3,
      thumb: '1099b' },
    { id: 'src-1098-maria', name: '1098 — Meridian Home Lending', pages: 1,
      thumb: '1098' },
  ];

  const TRACE_FIELDS = [
    { id: 'f-wages', label: 'Line 1a — Wages', form: 'Form 1040', value: '$142,300',
      sourceDoc: 'src-w2-maria', sourcePage: 1, region: { x: 62, y: 30, w: 30, h: 8 },
      box: 'Box 1 — Wages, tips, other comp.', transform: 'Copied directly, no calculation applied.',
      confidence: 0.99, state: 'verified' },
    { id: 'f-fedwh', label: 'Line 25a — Federal tax withheld', form: 'Form 1040', value: '$21,845',
      sourceDoc: 'src-w2-maria', sourcePage: 1, region: { x: 62, y: 42, w: 30, h: 8 },
      box: 'Box 2 — Federal income tax withheld', transform: 'Copied directly, no calculation applied.',
      confidence: 0.99, state: 'verified' },
    { id: 'f-interest', label: 'Line 2b — Taxable interest', form: 'Form 1040', value: '$1,204',
      sourceDoc: 'src-1099int-maria', sourcePage: 1, region: { x: 55, y: 34, w: 30, h: 8 },
      box: 'Box 1 — Interest income', transform: 'Copied directly, no calculation applied.',
      confidence: 0.97, state: 'verified' },
    { id: 'f-capgains', label: 'Line 7 — Capital gain', form: 'Form 1040', value: '$8,912',
      sourceDoc: 'src-1099b-maria', sourcePage: 2, region: { x: 20, y: 20, w: 60, h: 55 },
      box: '14 lots, short + long term, pages 2–3', transform: 'Summed 14 individual lot gains/losses (9 long-term, 5 short-term). Wash sale adjustment applied to lot #6 (−$140).',
      confidence: 0.91, state: 'ai_extracted' },
    { id: 'f-mortint', label: 'Schedule A — Mortgage interest', form: 'Schedule A', value: '$14,660',
      sourceDoc: 'src-1098-maria', sourcePage: 1, region: { x: 58, y: 46, w: 32, h: 8 },
      box: 'Box 1 — Mortgage interest received', transform: 'Copied directly. Property confirmed as primary residence from prior-year return.',
      confidence: 0.95, state: 'needs_review' },
  ];

  // ---------- COLLABORATION / MESSAGES ----------
  const MESSAGE_THREADS = [
    {
      id: 'th-1', returnId: 'r-1120s-okafor', subject: 'Missing December bank statement',
      linkedDoc: null, linkedIssue: 'Bank recon — Dec 2025', owner: 'u-david', status: 'open',
      messages: [
        { author: 'u-tom', visibility: 'internal', ts: '2026-07-16 09:12', body: 'Dec statement from Chase business account is missing — recon won\'t tie out without it. Flagging before I message the client.' },
        { author: 'u-tom', visibility: 'client', ts: '2026-07-16 09:20', body: 'Hi David — could you upload your December business bank statement? We need it to finish reconciling year-end cash.' },
        { author: 'u-david', visibility: 'client', ts: '2026-07-17 14:03', body: 'Sorry for the delay, pulling it from the bank portal now — will have it today.' },
      ],
    },
    {
      id: 'th-2', returnId: 'r-1040-maria', subject: 'Question about home office deduction',
      linkedDoc: 'doc-onboard-1', linkedIssue: null, owner: 'u-priya', status: 'open',
      messages: [
        { author: 'u-maria', visibility: 'client', ts: '2026-07-15 18:40', body: 'I started freelancing part-time this year and work from a spare bedroom — does that qualify for anything?' },
        { author: 'u-priya', visibility: 'internal', ts: '2026-07-16 08:02', body: 'New 1099-NEC income, need sq footage + exclusive-use confirmation before I can model this.' },
        { author: 'u-priya', visibility: 'client', ts: '2026-07-16 08:10', body: 'Possibly! I\'ll need the square footage of that room and confirmation it\'s used only for work. I\'ll add it to your checklist.' },
      ],
    },
    {
      id: 'th-3', returnId: 'r-1065-summit', subject: 'K-1 allocation — partner buy-in mid-year',
      linkedDoc: 'doc-k1-summit', linkedIssue: 'Ownership % change', owner: 'u-tom', status: 'open',
      messages: [
        { author: 'u-priya', visibility: 'internal', ts: '2026-07-14 11:00', body: 'Third partner bought in June 1 — need to confirm we\'re prorating allocations by ownership days, not a flat split.' },
        { author: 'u-tom', visibility: 'internal', ts: '2026-07-14 15:22', body: 'Confirmed, prorate by days. Updating K-1 worksheets now.' },
      ],
    },
    {
      id: 'th-4', returnId: 'r-1120s-okafor', subject: 'Engagement letter countersigned', linkedDoc: null, linkedIssue: null,
      owner: null, status: 'resolved',
      messages: [
        { author: 'u-sarah', visibility: 'client', ts: '2026-06-02 10:00', body: 'Attaching your countersigned engagement letter for 2025 — thanks for getting that back to us so quickly.' },
      ],
    },
  ];

  // ---------- TASKS (dashboard prioritization source) ----------
  const TASKS = [
    { id: 't-1', returnId: 'r-1120s-okafor', title: 'Review Dec bank reconciliation', owner: 'u-tom', due: '2026-07-20', priority: 'high', blocking: true, type: 'review' },
    { id: 't-2', returnId: 'r-1065-summit', title: 'Resolve K-1 ownership allocation', owner: 'u-tom', due: '2026-07-19', priority: 'high', blocking: true, type: 'issue' },
    { id: 't-3', returnId: 'r-1065-summit', title: 'Verify Section 179 election', owner: 'u-priya', due: '2026-07-20', priority: 'medium', blocking: false, type: 'review' },
    { id: 't-4', returnId: 'r-1040-maria', title: 'Client: upload 1099-NEC + home office details', owner: 'u-maria', due: '2026-07-24', priority: 'medium', blocking: true, type: 'client_action' },
    { id: 't-5', returnId: 'r-1040-vance', title: 'Final QA pass before send to client', owner: 'u-jake', due: '2026-07-19', priority: 'high', blocking: false, type: 'review' },
    { id: 't-6', returnId: 'r-1120s-brightline', title: 'Reconcile payroll to Form 941s', owner: 'u-priya', due: '2026-07-25', priority: 'low', blocking: false, type: 'prep' },
    { id: 't-7', returnId: 'r-1040-park', title: 'Send onboarding checklist', owner: 'u-jake', due: '2026-07-22', priority: 'low', blocking: false, type: 'prep' },
    { id: 't-8', returnId: 'r-1120s-okafor', title: 'Client signature — e-file authorization', owner: 'u-david', due: '2026-07-22', priority: 'high', blocking: true, type: 'client_action' },
  ];

  // ---------- AI OUTPUTS (challenge 10: trustworthy AI) ----------
  const AI_OUTPUTS = [
    {
      id: 'ai-1', returnId: 'r-1120s-okafor', type: 'warning', title: 'Meals expense may be over the deductible limit',
      confidence: 0.88,
      evidence: ['3 receipts totaling $4,120 coded as "100% deductible meals"', 'IRS temporary 100% rule expired for tax year 2025 — standard 50% limit applies'],
      suggestion: 'Reclassify these 3 receipts to 50% deductible and reduce the deduction by $2,060.',
      status: 'pending',
    },
    {
      id: 'ai-2', returnId: 'r-1120s-okafor', type: 'recommendation', title: 'Section 179 election likely beneficial',
      confidence: 0.79,
      evidence: ['$18,400 in qualifying equipment purchased in Nov 2025', 'Business had taxable income sufficient to absorb full deduction'],
      suggestion: 'Elect Section 179 to expense the full $18,400 in 2025 rather than depreciating over 5 years.',
      status: 'pending',
    },
    {
      id: 'ai-3', returnId: 'r-1065-summit', type: 'warning', title: 'Partner ownership percentages don\'t sum to 100%',
      confidence: 0.99,
      evidence: ['K-1 worksheet shows 34% + 33% + 32% = 99%', 'Likely rounding from the June ownership change'],
      suggestion: 'Adjust one partner\'s allocation by 1% to reconcile — flagged to Tom for the exact partner.',
      status: 'accepted',
    },
    {
      id: 'ai-4', returnId: 'r-1040-maria', type: 'extraction', title: 'Capital gains total extracted from 1099-B',
      confidence: 0.91,
      evidence: ['14 transactions across pages 2–3', 'One wash sale adjustment detected on lot #6'],
      suggestion: 'Verify the wash sale adjustment on lot #6 before finalizing — it\'s the lowest-confidence line in this extraction.',
      status: 'pending',
    },
    {
      id: 'ai-5', returnId: 'r-1040-vance', type: 'recommendation', title: 'Traditional IRA contribution could reduce tax owed',
      confidence: 0.72,
      evidence: ['No retirement contributions on file for 2025', 'Client under IRA income phase-out threshold', 'Filing deadline allows contributions until Apr 15, 2026'],
      suggestion: 'Flag to client: a $6,500 IRA contribution would reduce estimated tax owed by roughly $1,430.',
      status: 'pending',
    },
  ];

  // ---------- ONBOARDING (Maria — first-time client) ----------
  const ONBOARDING_STEPS = [
    { id: 'ob-1', title: 'Verify your identity', done: true, blurb: 'Quick ID check so we can securely handle your documents.' },
    { id: 'ob-2', title: 'Sign your engagement letter', done: true, blurb: 'Confirms Meridian Tax as your preparer for 2025.' },
    { id: 'ob-3', title: 'Upload your tax documents', done: false, blurb: '3 of 6 typical documents received so far.', current: true },
    { id: 'ob-4', title: 'Answer a short questionnaire', done: false, blurb: 'About 8 questions — life changes, income sources, deductions.' },
    { id: 'ob-5', title: 'Review with your preparer', done: false, blurb: 'Priya will reach out once your documents are in.' },
  ];

  return {
    USERS, ROLE_LABELS, RETURNS, STATUS_META, STATUS_STEPS,
    DOCUMENTS, TRACE_DOCS, TRACE_FIELDS,
    MESSAGE_THREADS, TASKS, AI_OUTPUTS, ONBOARDING_STEPS,
  };
})();
