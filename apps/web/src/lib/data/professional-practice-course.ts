import type { Course } from "./learn";

/** Professional practice & the final-year project (500 level, capstone — no track).
 *
 *  How a project is actually run — procurement, site practice, ethics
 *  and the final-year project. This course is theory-only by design:
 *  there is no calculation to work through, so it has no worked
 *  examples and no checkpoints (the same precedent as the levelling
 *  course's collimation-checks lesson), and its quiz is multiple-choice
 *  only. No track exam bank — capstone courses are assessed by the
 *  project itself.
 */
export const PROFESSIONAL_PRACTICE_COURSE: Course = {
  id: "professional-practice",
  title: "Professional practice & the final-year project",
  level: "Advanced",
  domain: "Practice",
  curriculumLevel: 500,
  prerequisites: ["design-project"],
  icon: "book",
  summary:
    "How a project is actually run — procurement, site practice, ethics and the final-year project.",
  outcomes: [
    "Compare procurement routes and say what a contract actually does",
    "Run a site safely and keep the records that prove it",
    "Apply the engineer's ethical duties to real situations",
    "Plan, write and defend a final-year project",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "procurement-contracts",
      title: "Procurement and contracts — how work is bought",
      minutes: 8,
      summary:
        "A project is bought before it is built. The procurement route decides who carries which risk, and the contract writes it down.",
      objectives: [
        "Compare traditional, design-and-build and management procurement",
        "State what a contract does and what a variation is",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Before anything is built, the work is **procured** — bought. In **traditional** procurement the client hires a designer to produce a full design, then a contractor to build it; the client keeps the design risk but controls the design. In **design-and-build** one contractor takes both design and construction; the client gives up control but gains a single point of responsibility and a fixed price earlier. In **management** routes the client hires a manager and lets trade packages separately, keeping the most control and the most risk. There is no best route — only the route whose risk sits with the party best able to carry it.",
        },
        {
          kind: "prose",
          text: "The **contract** is what makes the route real: it states the scope, the price, the time, the quality standard, and what happens when things change. The standard forms — FIDIC, NEC, JCT — are not paperwork; they are the allocation of risk, written down before the risk arrives. A **variation** is a change to the scope after the contract is signed: it is valued, instructed in writing, and paid for — work done on a verbal instruction is the oldest dispute in construction, and the contract exists to stop it.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "If it is not written, it did not happen",
          text: "Instructions, variations, delays, tests, inspections — if they are not recorded in writing, they cannot be proved later. The contract file is the project's memory, and the engineer who keeps it is the one who wins the argument.",
        },
      ],
    },
    {
      id: "site-practice",
      title: "Site practice — safety, quality and records",
      minutes: 8,
      summary:
        "The site is where the design meets reality. Safety first, quality by inspection, and records that prove both.",
      objectives: [
        "State the engineer's safety duties on site",
        "Explain inspection, testing and the site record",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Safety is not a site rule; it is the engineer's first duty. The design must be safe to build and safe to use — that is **design for safety**, and it starts on the drawing board, not on the site. On site, the engineer checks method statements and risk assessments before work starts, makes sure temporary works (formwork, scaffolding, excavations) are designed and checked, and stops work that is unsafe. A stopped site costs money; an accident costs more, and the engineer's conscience most of all.",
        },
        {
          kind: "prose",
          text: "Quality is proved, not assumed. Concrete is tested (cubes, slump), steel is checked against the bending schedule, compaction is tested against the Proctor density, and every check is recorded. The **site record** — the diary, the inspection sheets, the test results, the as-built drawings — is the evidence that the work was done as designed. When a defect appears five years later, the record is what says whether it was a design error, a construction error, or nobody's fault at all.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "The as-built is the truth",
          text: "What was designed and what was built are rarely identical. The as-built drawings record what is actually in the ground — and the next engineer who opens the ground will trust them, so they must be right.",
        },
      ],
    },
    {
      id: "ethics-profession",
      title: "Ethics and the profession — the engineer's duties",
      minutes: 8,
      summary:
        "Engineering is a profession, not just a job. Competence, honesty, public safety and the environment are duties, not preferences.",
      objectives: [
        "State the engineer's duties to the public, the client and the profession",
        "Apply the competence rule to a real decision",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A profession is a bargain: society trusts engineers with public safety, and engineers accept duties in return. The duties are, in order: **public safety** first — no design that endangers people, ever; **honesty** — no false claims about competence, results or costs; **competence** — only take work you are qualified to do, and say so when you are not; **confidentiality** — the client's information stays the client's; and **care for the environment** — the design's impact beyond the site boundary is the engineer's business too.",
        },
        {
          kind: "prose",
          text: "The hard cases are the ones where the duties conflict with the client's wishes: a client who wants a cheaper foundation than the ground allows, a contractor who wants a test result overlooked, a supervisor who wants a signature on work that was not inspected. The rule is simple and expensive: the duty to public safety overrides the client, the employer and the engineer's own interest. Registration bodies — COREN in Nigeria, the Institution of Civil Engineers and its counterparts elsewhere — enforce it: a registered engineer who signs unsafe work can lose the registration, and with it the right to practise.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Competence is a duty, not a boast",
          text: "Taking work outside your competence is not ambition — it is a breach. The honest answer is 'I need a specialist for this', and the client respects it far more than a failure does.",
        },
      ],
    },
    {
      id: "final-year-project",
      title: "The final-year project — from topic to defence",
      minutes: 9,
      summary:
        "The final-year project is the student's first real engineering work: a question, a method, results, and a defence. How to choose it, run it and write it.",
      objectives: [
        "Choose a project topic that is feasible and worth doing",
        "Plan the method, the writing and the defence",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A good final-year project starts with a **question that can be answered**: narrow enough to finish in the time available, real enough to matter. 'Cost-benefit analysis and machine-learning optimisation of a stabilised brick' is a question; 'sustainable construction' is not. The test is feasibility: can the data be collected, the tests run, the model built, with the lab, the time and the money actually available? A project that needs equipment the university does not have is not ambitious — it is unfinished.",
        },
        {
          kind: "prose",
          text: "The method follows the question: literature first (what is already known, and what is missing), then the work (experiments, modelling, analysis), then the results, honestly reported — including the results that contradict the hypothesis. The writing is the engineering: numbered chapters, tables and figures that carry the numbers so the text does not have to, references that can actually be found, and page numbers that work. The **defence** is not an exam; it is the student proving they did the work and understand it. The examiner's hardest question is always the same: 'Why did you choose this method, and what would you do differently?'",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Honest numbers beat good numbers",
          text: "A result that is honest — a model that is weaker than hoped, a brick that costs more than sandcrete — is a good project. A result that is flattered is not a project at all; it is a fiction that the next engineer will build on.",
        },
      ],
    },
    {
      id: "career-cpd",
      title: "Career and CPD — after graduation",
      minutes: 7,
      summary:
        "Graduation is the start, not the end. Registration, continuing professional development, and the path from graduate to chartered engineer.",
      objectives: [
        "State the path from graduate to registered and chartered engineer",
        "Explain what CPD is and why it never stops",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The degree is the entry ticket, not the qualification. A graduate engineer works under supervision, gathers experience across design, site and management, and after the required years sits the professional examination — COREN registration in Nigeria, chartership through the Institution of Civil Engineers and its counterparts elsewhere. Registration is the licence to take responsibility for engineering work, and it is the engineer's own to keep or lose.",
        },
        {
          kind: "prose",
          text: "**Continuing professional development (CPD)** is the duty that never ends: the codes change, the materials change, the software changes, and the engineer who stops learning stops being competent. CPD is courses, conferences, reading, mentoring, and the habit of checking the current standard before designing to the one remembered from university. The portfolio — the projects, the reports, the designs — is the evidence of the career, and it starts with the final-year project and the first job.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "pp-traditional",
      topic: "procurement-contracts",
      core: true,
      prompt: "In traditional procurement, who carries the design risk?",
      choices: [
        "The contractor",
        "The client — who hires the designer separately from the builder, keeping control of the design",
        "The quantity surveyor",
        "Nobody — it is shared equally",
      ],
      answer: 1,
      points: 20,
      explanation: "Traditional splits design and construction: the client keeps design risk and control; design-and-build moves both to the contractor.",
    },
    {
      id: "pp-variation",
      topic: "procurement-contracts",
      prompt: "A variation is:",
      choices: [
        "A change to the scope after the contract is signed — valued, instructed in writing, and paid for",
        "A design error",
        "A delay",
        "A different contractor",
      ],
      answer: 0,
      points: 20,
      explanation: "Work done on a verbal instruction is the oldest dispute in construction — the contract exists to stop it.",
    },
    {
      id: "pp-contract-forms",
      topic: "procurement-contracts",
      prompt: "Standard contract forms (FIDIC, NEC, JCT) are:",
      choices: [
        "Paperwork with no real effect",
        "The allocation of risk, written down before the risk arrives",
        "Only for large projects",
        "The same in every country",
      ],
      answer: 1,
      points: 20,
      explanation: "The forms state scope, price, time, quality, and what happens when things change.",
    },
    {
      id: "pp-safety",
      topic: "site-practice",
      core: true,
      prompt: "The engineer's first duty on site is:",
      choices: ["Keeping to the programme", "Safety — design for safety, checked method statements, and stopping unsafe work", "Saving money", "Keeping the client happy"],
      answer: 1,
      points: 20,
      explanation: "Safety first: a stopped site costs money; an accident costs more.",
    },
    {
      id: "pp-quality",
      topic: "site-practice",
      prompt: "Quality on site is:",
      choices: [
        "Assumed if the contractor is reputable",
        "Proved — concrete cubes, slump, steel checks, compaction tests, all recorded",
        "The client's problem",
        "Checked only at the end",
      ],
      answer: 1,
      points: 20,
      explanation: "Every check is recorded. When a defect appears years later, the record says whose fault it was.",
    },
    {
      id: "pp-as-built",
      topic: "site-practice",
      prompt: "As-built drawings record:",
      choices: ["What was designed", "What is actually in the ground", "What should have been built", "The cost"],
      answer: 1,
      points: 20,
      explanation: "What was designed and what was built are rarely identical. The next engineer trusts the as-built, so it must be right.",
    },
    {
      id: "pp-duty-order",
      topic: "ethics-profession",
      core: true,
      prompt: "The engineer's duties, in order, start with:",
      choices: ["The client", "Public safety — no design that endangers people, ever", "The employer", "The profession's reputation"],
      answer: 1,
      points: 20,
      explanation: "Public safety overrides the client, the employer and the engineer's own interest.",
    },
    {
      id: "pp-competence",
      topic: "ethics-profession",
      prompt: "Taking work outside your competence is:",
      choices: [
        "Ambition",
        "A breach of the duty of competence — the honest answer is 'I need a specialist for this'",
        "Normal for a graduate",
        "Fine if the client agrees",
      ],
      answer: 1,
      points: 20,
      explanation: "The client respects 'I need a specialist' far more than a failure does.",
    },
    {
      id: "pp-registration",
      topic: "ethics-profession",
      prompt: "A registered engineer who signs unsafe work can:",
      choices: ["Be fined only", "Lose the registration — and with it the right to practise", "Be promoted", "Do nothing wrong if the client asked for it"],
      answer: 1,
      points: 20,
      explanation: "Registration bodies enforce the duties: COREN in Nigeria, the ICE and its counterparts elsewhere.",
    },
    {
      id: "pp-fyp-topic",
      topic: "final-year-project",
      core: true,
      prompt: "A good final-year project topic is:",
      choices: [
        "As broad as possible",
        "A question that can be answered — narrow enough to finish, real enough to matter, feasible with the lab, time and money available",
        "Whatever the supervisor suggests without question",
        "The most fashionable topic",
      ],
      answer: 1,
      points: 20,
      explanation: "A project that needs equipment the university does not have is not ambitious — it is unfinished.",
    },
    {
      id: "pp-fyp-defence",
      topic: "final-year-project",
      prompt: "The defence is best described as:",
      choices: [
        "An exam to survive",
        "The student proving they did the work and understand it — above all, why they chose their method",
        "A formality",
        "A presentation of only the good results",
      ],
      answer: 1,
      points: 20,
      explanation: "The examiner's hardest question: 'Why did you choose this method, and what would you do differently?'",
    },
    {
      id: "pp-fyp-honest",
      topic: "final-year-project",
      prompt: "A result that contradicts the hypothesis should be:",
      choices: ["Hidden", "Reported honestly — honest numbers beat good numbers", "Changed to fit", "Left out of the thesis"],
      answer: 1,
      points: 20,
      explanation: "A flattered result is a fiction the next engineer will build on.",
    },
    {
      id: "pp-cpd",
      topic: "career-cpd",
      core: true,
      prompt: "Continuing professional development (CPD) never stops because:",
      choices: [
        "Registration requires the hours",
        "The codes, materials and software change, and the engineer who stops learning stops being competent",
        "Employers demand it",
        "It looks good on a CV",
      ],
      answer: 1,
      points: 20,
      explanation: "CPD is courses, conferences, reading, mentoring — and checking the current standard before designing to the one remembered from university.",
    },
    {
      id: "pp-registration-path",
      topic: "career-cpd",
      prompt: "After graduation, the path to registration is:",
      choices: [
        "Automatic with the degree",
        "Work under supervision across design, site and management, then the professional examination after the required years",
        "A single exam",
        "Only for academics",
      ],
      answer: 1,
      points: 20,
      explanation: "The degree is the entry ticket. Registration is the licence to take responsibility for engineering work.",
    },
    {
      id: "pp-coren",
      topic: "career-cpd",
      core: true,
      prompt:
        "In Nigeria, the body that registers engineers and licenses them to take responsibility for engineering work is:",
      choices: [
        "COREN — the Council for the Regulation of Engineering in Nigeria",
        "The university senate",
        "The local government",
        "No body — registration is not required",
      ],
      answer: 0,
      points: 20,
      explanation:
        "COREN registers engineers in Nigeria — the degree alone does not license practice; registration after supervised experience and examination does.",
    },
    {
      id: "pp-negligence",
      topic: "ethics-profession",
      prompt:
        "An engineer who signs off work they know is unsafe is exposed to:",
      choices: [
        "Professional discipline and legal liability",
        "Nothing — the contractor carries all the risk",
        "A fine only, never loss of registration",
        "Praise for meeting the deadline",
      ],
      answer: 0,
      points: 20,
      explanation:
        "Signing unsafe work breaches the duty of care — the engineer faces discipline from the regulator and liability in law, whatever the contract says.",
    },
  ],
};
