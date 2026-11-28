import type {
  FacultyMemberInput,
  GalleryItemInput,
  HomeContentInput,
  PostInput,
  SiteSettingsInput,
  UpdateInput,
} from '../../types';

export const SEED_SITE_SETTINGS: SiteSettingsInput = {
  departmentName: 'Department of Educational Leadership & Management',
  departmentShortName: 'Educational Leadership & Management',
  universityName: 'Darul Huda Islamic University',
  logo: '',
  favicon: '',
  tagline:
    'Advancing scholarly inquiry, ethical stewardship, and holistic Islamic pedagogy from Chemmad, Kerala.',
  contactEmail: 'elm@dhiu.in',
  phone: '+91 494 246 3155',
  address: 'Hidaya Nagar, Chemmad, Tirurangadi, Malappuram, Kerala 676306, India',
  mapLink: 'https://maps.google.com/?q=Darul+Huda+Islamic+University+Chemmad+Kerala',
  socialLinks: {
    website: 'https://www.dhiu.in',
    youtube: 'https://www.youtube.com/@DarulHudaOfficial',
  },
  customSocialLinks: [],
  footerText:
    'Department of Educational Leadership & Management, Darul Huda Islamic University. All rights reserved.',
  seo: {
    siteTitle: 'Department of Educational Leadership & Management — Darul Huda Islamic University',
    description:
      'Advancing scholarly inquiry, ethical stewardship, and holistic Islamic pedagogy from Chemmad, Kerala.',
    ogImage: '',
  },
  navigation: [
    { id: 'about', label: 'About', link: '/#about', order: 1, visible: true },
    { id: 'updates', label: 'Updates', link: '/updates', order: 2, visible: true },
    { id: 'campus', label: 'Campus', link: '/#campus', order: 3, visible: true },
    { id: 'faculty', label: 'Faculty', link: '/faculty', order: 4, visible: true },
    { id: 'journal', label: 'Journal', link: '/journal', order: 5, visible: true },
    { id: 'contact', label: 'Contact', link: '/#contact', order: 6, visible: true },
  ],
  announcementBanner: {
    enabled: false,
    text: '',
    linkLabel: '',
    linkHref: '',
  },
  maintenanceMode: false,
  maintenanceMessage:
    'The department website is undergoing scheduled maintenance. Please check back shortly or contact the department office directly.',
};

export const SEED_HOME_CONTENT: HomeContentInput = {
  hero: {
    eyebrow: 'Department of Educational Leadership & Management · DHIU',
    headline: 'Holistic Education & Islamic Pedagogy',
    highlightedWords: ['Islamic Pedagogy'],
    subtext:
      'Preparing reflective educators, institutional leaders, and curriculum scholars grounded in classical Islamic intellectual traditions and contemporary educational thought.',
    primaryButtonLabel: 'Explore the Journal',
    primaryButtonLink: '/journal',
    secondaryButtonLabel: 'Meet the Faculty',
    secondaryButtonLink: '/faculty',
    image: '/src/assets/images/dhiu_campus_architecture_1795841014323.jpg',
    stats: [
      {
        label: 'Core Pillars',
        value: '04',
        detail: 'Vision, Focus, Approach & Mission',
      },
      {
        label: 'Scholarship Focus',
        value: 'Tarbiyah',
        detail: 'Islamic & comparative pedagogy',
      },
      {
        label: 'Academic Tier',
        value: 'PG Studies',
        detail: 'Graduate leadership & research',
      },
      {
        label: 'Campus',
        value: 'Chemmad',
        detail: 'Malappuram, Kerala, India',
      },
    ],
  },
  spotlight: {
    eyebrow: 'Academic Spotlight',
    title: 'Postgraduate Studies in Ethical School Leadership',
    description:
      'Our integrated graduate seminar track pairs classical philosophies of tarbiyah with empirical educational governance, classroom psychology, and action research.',
    bullets: [
      'Weekly colloquia in comparative pedagogy and institutional ethics',
      'Supervised field practicum across partner schools in Malabar',
      'Peer-reviewed student research publication in the Departmental Journal',
    ],
    image: '/src/assets/images/dhiu_library_seminar_1795841016228.jpg',
    linkLabel: 'View academic updates',
    linkHref: '/updates',
  },
  about: {
    eyebrow: 'About the Department',
    heading: 'Education is more than instruction. It is the art of shaping ethical possibility.',
    highlightedWords: ['ethical possibility'],
    lead: 'Within Darul Huda Islamic University, our department examines how schools, seminaries, and universities cultivate moral clarity alongside intellectual rigor.',
    body: 'Our curriculum bridges foundational Islamic philosophies of tarbiyah and ta‘lim with contemporary scholarship in institutional governance, comparative pedagogy, and educational psychology. Through close mentorship, seminar colloquia, and empirical fieldwork across Kerala and beyond, candidates learn to steward learning communities with humility, discernment, and practical competence.',
    image: '/src/assets/images/dhiu_courtyard_study_1795841017150.jpg',
    imageCaption:
      'Fig. 1 — Shaded veranda overlooking the central study courtyard at Hidaya Nagar, Chemmad.',
  },
  pillars: [
    {
      id: 'vision',
      title: 'Our Vision',
      tag: 'Direction',
      icon: 'compass',
      description:
        'To nurture an enduring generation of ethical educational leaders who harmonize prophetic wisdom with rigorous contemporary pedagogy.',
    },
    {
      id: 'academic-focus',
      title: 'Academic Focus',
      tag: 'Curriculum',
      icon: 'book',
      description:
        'Interdisciplinary study spanning Islamic educational philosophy, institutional management, comparative pedagogy, curriculum design, and learner psychology.',
    },
    {
      id: 'approach',
      title: 'Our Approach',
      tag: 'Method',
      icon: 'layers',
      description:
        'Seminar-driven inquiry, close faculty mentorship, and community-anchored action research that connects textual mastery with classroom realities.',
    },
    {
      id: 'mission',
      title: 'Our Mission',
      tag: 'Commitment',
      icon: 'target',
      description:
        'To strengthen schools, higher learning institutions, and public discourse through principled leadership, empirical scholarship, and reflective teaching.',
    },
  ],
  pullQuote: {
    text: 'Leadership in education is never an exercise in mere administration; it is an act of sacred stewardship—guarding the dignity of the learner and the moral horizon of the community.',
    attribution: 'Departmental Charter on Pedagogical Stewardship',
    role: 'Department of Educational Leadership & Management, DHIU',
  },
  updatesSection: {
    eyebrow: 'News & Academic Calendar',
    heading: 'Department Notices & Colloquia',
    highlightedWords: ['Colloquia'],
    intro:
      'Stay informed about upcoming symposia, research methodology workshops, manuscript calls, and official academic schedules from Chemmad.',
  },
  campusSection: {
    eyebrow: 'Campus & Learning',
    heading: 'Ideas into Action',
    highlightedWords: ['Action'],
    intro:
      'Daily life in the department unfolds between shaded cloister seminars, archival reading rooms, and partner classrooms across Malappuram.',
    reflectionEyebrow: 'Fieldwork & Student Voices',
    reflectionTitle: 'Reflections from the Practicum',
    reflectionDescription:
      'Read essays and observational notes written by postgraduate candidates reflecting on school governance, mentorship, and classroom life.',
    reflectionLinkLabel: 'Read student voices',
    reflectionLinkHref: '/journal?type=student+voice',
  },
  facultySection: {
    eyebrow: 'Academic Mentors',
    heading: 'Faculty & Scholars',
    highlightedWords: ['Scholars'],
    intro:
      'Our faculty bring together classical Islamic scholarship, comparative education, institutional leadership, and educational psychology in close graduate mentorship.',
  },
  journalSection: {
    eyebrow: 'Departmental Publication',
    heading: 'Scholarly Thought & Journal',
    highlightedWords: ['Journal'],
    intro:
      'Explore essays, research notes, faculty dialogues, and student reflections examining pedagogy, institutional renewal, and moral formation.',
  },
  contact: {
    eyebrow: 'Academic Inquiries',
    heading: 'Connect with the Department Office',
    highlightedWords: ['Department Office'],
    description:
      'Prospective scholars, visiting lecturers, and partner institutions are welcome to write to the departmental office regarding postgraduate study, colloquia, or collaborative research.',
    officeHours: 'Saturday to Thursday, 9:00 AM – 4:30 PM IST',
    ctaLabel: 'Send Email',
    ctaHref: 'mailto:elm@dhiu.in',
    websiteLabel: 'Visit University Website',
  },
  sectionOrder: ['hero', 'about', 'updates', 'campus', 'faculty', 'journal', 'contact'],
  sectionVisibility: {
    hero: true,
    about: true,
    updates: true,
    campus: true,
    faculty: true,
    journal: true,
    contact: true,
  },
};

export interface SeedDocument<T> {
  id: string;
  data: T;
}

export const SEED_FACULTY: SeedDocument<FacultyMemberInput>[] = [
  {
    id: 'shafeeq-hudawi-karimukku',
    data: {
      name: 'Shafeeq Hudawi Karimukku',
      slug: 'shafeeq-hudawi-karimukku',
      designation: 'Assistant Professor & Head of the Programme',
      departmentRole: 'Head of the Programme',
      photo: '',
      photoPosition: { x: 50, y: 20 },
      qualifications: [
        {
          degree: 'Ph.D. Scholar',
          field: 'Educational Leadership',
          institution: '',
          year: '',
        },
        {
          degree: 'M.Ed.',
          field: 'Education',
          institution: '',
          year: '',
        },
      ],
      researchInterests: [
        'Educational Leadership & Governance',
        'Islamic Philosophy of Education',
        'Institutional Culture & Renewal',
        'Curriculum Policy Studies',
      ],
      teachingAreas: [
        'Foundations of Educational Leadership',
        'Islamic Philosophy of Education & Tarbiyah',
        'Institutional Governance & Ethics',
        'Curriculum Policy & Strategic Planning',
      ],
      shortBio:
        'Leads the Department of Educational Leadership & Management at Darul Huda Islamic University, focusing on value-centered institutional governance and curriculum renewal.',
      biography:
        '<p>Shafeeq Hudawi Karimukku leads the Department of Educational Leadership &amp; Management at Darul Huda Islamic University, Chemmad. His academic work examines value-centered institutional governance, leadership ethics in faith-integrated universities, and strategic curriculum renewal across affiliated learning networks.</p><p>In addition to guiding departmental academic planning, he mentors postgraduate candidates in qualitative leadership studies and collaborates with partner schools on reflective institutional development.</p>',
      email: 'shafeeq.karimukku@dhiu.in',
      phone: '',
      officeHours: 'Saturday to Thursday, 10:00 AM – 4:00 PM IST (by appointment)',
      links: [],
      publications: [],
      order: 1,
      visible: true,
    },
  },
  {
    id: 'ibrahim-faizy-karuvarakkund',
    data: {
      name: 'Ibrahim Faizy Karuvarakkund',
      slug: 'ibrahim-faizy-karuvarakkund',
      designation: 'Faculty Member in Comparative Pedagogy',
      departmentRole: 'Faculty Member',
      photo: '',
      photoPosition: { x: 50, y: 20 },
      qualifications: [
        {
          degree: 'M.A.',
          field: 'Education (Comparative Pedagogy)',
          institution: '',
          year: '',
        },
      ],
      researchInterests: [
        'Comparative Pedagogy',
        'Classical Tarbiyah Traditions',
        'Multilingual Academic Discourse',
        'Qualitative Classroom Research',
      ],
      teachingAreas: [
        'Comparative Educational Traditions',
        'Classical Halaqah & Seminar Pedagogy',
        'Qualitative Classroom Ethnography',
        'Bilingual Curriculum & Academic Writing',
      ],
      shortBio:
        'Specializes in comparative pedagogy and the dialogue between classical Islamic instructional traditions and modern educational systems.',
      biography:
        '<p>Ibrahim Faizy Karuvarakkund specializes in comparative pedagogy and the historical dialogue between classical Islamic instructional traditions and modern educational systems at Darul Huda Islamic University.</p><p>He advises postgraduate researchers investigating classroom ethnography, bilingual academic discourse, and cross-institutional teaching practices across residential and community campuses.</p>',
      email: 'ibrahim.karuvarakkund@dhiu.in',
      phone: '',
      officeHours: 'Saturday to Thursday, 10:00 AM – 4:00 PM IST (by appointment)',
      links: [],
      publications: [],
      order: 2,
      visible: true,
    },
  },
  {
    id: 'musawir-hudawi',
    data: {
      name: 'Musawir Hudawi',
      slug: 'musawir-hudawi',
      designation: 'Faculty Member in Educational Psychology',
      departmentRole: 'Faculty Member',
      photo: '',
      photoPosition: { x: 50, y: 20 },
      qualifications: [
        {
          degree: 'M.Ed.',
          field: 'Educational Psychology',
          institution: '',
          year: '',
        },
      ],
      researchInterests: [
        'Educational Psychology',
        'Moral & Character Development',
        'Reflective Teaching Practices',
        'Formative Assessment & Learner Wellbeing',
      ],
      teachingAreas: [
        'Educational Psychology & Human Development',
        'Formative Assessment & Reflective Feedback',
        'Adolescent Moral Agency & Mentoring',
        'Learner Wellbeing in Residential Campuses',
      ],
      shortBio:
        'Teaches educational psychology, cognitive development, and classroom assessment with a focus on adolescent moral agency and learner wellbeing.',
      biography:
        '<p>Musawir Hudawi teaches courses in educational psychology, cognitive development, and classroom assessment within the Department of Educational Leadership &amp; Management at Darul Huda Islamic University.</p><p>His scholarly work focuses on adolescent moral agency, mentoring relationships in residential campuses, and compassionate approaches to formative evaluation that support deep intellectual growth.</p>',
      email: 'musawir.hudawi@dhiu.in',
      phone: '',
      officeHours: 'Saturday to Thursday, 10:00 AM – 4:00 PM IST (by appointment)',
      links: [],
      publications: [],
      order: 3,
      visible: true,
    },
  },
];

export const SEED_POSTS: SeedDocument<PostInput>[] = [
  {
    id: 'reclaiming-adab-in-contemporary-educational-leadership',
    data: {
      title: 'Reclaiming Adab as an Organizing Principle in Contemporary Educational Leadership',
      slug: 'reclaiming-adab-in-contemporary-educational-leadership',
      type: 'article',
      author: 'Shafeeq Hudawi Karimukku',
      authorRole: 'Head of the Programme, Department of Educational Leadership & Management',
      date: '2026-11-12',
      coverImage: '/src/assets/images/dhiu_manuscript_research_1795841018898.jpg',
      coverCaption:
        'Classical pedagogical manuscripts and contemporary governance notebooks in the departmental reading room at Chemmad.',
      excerpt:
        'An examination of how classical conceptions of adab reframe school administration from managerial compliance to ethical stewardship.',
      body: `<p>Contemporary discourse on educational management frequently borrows its vocabulary from corporate governance—efficiency metrics, throughput benchmarks, and compliance dashboards. While operational clarity matters for every institution, reducing the life of a school or university to procedural administration risks obscuring its deeper formative purpose.</p>
<h2>From Managerialism to Amanah</h2>
<p>Within the Islamic intellectual heritage, <em>adab</em> signifies placing every reality, relationship, and responsibility in its rightful proportion. When applied to educational leadership, adab shifts the leader’s primary question from how to optimize outputs toward how to safeguard the intellectual and moral flourishing of both teachers and learners.</p>
<blockquote>An institution teaches as powerfully through the fairness of its governance as through the syllabi taught inside its lecture rooms.</blockquote>
<p>In residential campuses and community schools alike, students absorb unspoken lessons from how decisions are communicated, how disagreements among faculty are resolved, and whether institutional authority operates with patience and humility.</p>
<h2>Three Habits of Adab-Centered Administration</h2>
<p>Drawing upon longitudinal fieldwork across affiliated colleges and partner schools in Malabar, three institutional habits consistently distinguish stewardship-led campuses from purely bureaucratic ones:</p>
<ul>
  <li><strong>Consultative Deliberation (Shura):</strong> Curriculum revisions and calendar policies are drafted with teachers and student representatives before formal ratification, strengthening shared ownership.</li>
  <li><strong>Transparent Academic Mentorship:</strong> New faculty receive structured peer accompaniment rather than isolated probationary evaluation.</li>
  <li><strong>Sustained Institutional Patience:</strong> Reform is measured across multi-year cohorts rather than reactive seasonal audits, protecting genuine scholarly depth.</li>
</ul>
<h2>Implications for Postgraduate Leadership Training</h2>
<p>Preparing educational leaders therefore requires more than technical mastery of budgeting, accreditation, and timetable logistics. It demands cultivating moral discernment—the capacity to weigh administrative convenience against the dignity of the teacher and the long-term formation of the student.</p>
<p>When leadership programmes integrate classical philosophies of <em>tarbiyah</em> with empirical governance studies, graduates enter schools equipped not merely to manage institutions, but to steward learning communities with clarity and trust.</p>`,
      status: 'published',
      tags: ['Educational Leadership', 'Adab', 'Institutional Ethics'],
    },
  },
  {
    id: 'comparative-notes-on-halaqah-and-seminar-pedagogy',
    data: {
      title: 'Dialogical Classrooms: Comparative Notes on the Classical Halaqah and the Modern Graduate Seminar',
      slug: 'comparative-notes-on-halaqah-and-seminar-pedagogy',
      type: 'research note',
      author: 'Ibrahim Faizy Karuvarakkund',
      authorRole: 'Faculty Member in Comparative Pedagogy, DHIU',
      date: '2026-10-26',
      coverImage: '/src/assets/images/dhiu_library_seminar_1795841016228.jpg',
      coverCaption:
        'Postgraduate seminar table arranged for textual commentary and comparative pedagogical inquiry.',
      excerpt:
        'Preliminary observational findings comparing textual questioning, spatial arrangement, and peer deliberation across traditional and contemporary seminar formats.',
      body: `<p>This research note summarizes initial empirical observations from a semester-long comparative study of twelve postgraduate sessions conducted in Chemmad. Particular attention was paid to how spatial seating, textual annotation practices, and questioning sequences influence student agency and intellectual humility.</p>
<h2>Study Design & Observation Protocol</h2>
<p>Twelve 90-minute sessions were observed across two semesters—six structured around a classical textual circle (<em>halaqah</em>) and six organized as contemporary thematic graduate seminars. Observers coded teacher talk ratio, student-initiated follow-up questions, and direct references to primary texts.</p>
<table>
  <thead>
    <tr>
      <th>Pedagogical Dimension</th>
      <th>Classical Halaqah Sessions</th>
      <th>Modern Graduate Seminars</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Spatial Configuration</td>
      <td>Uninterrupted floor or low-table circle</td>
      <td>Rectangular seminar table with moderator head</td>
    </tr>
    <tr>
      <td>Primary Anchor</td>
      <td>Line-by-line close reading of a shared treatise</td>
      <td>Multi-article thematic synthesis</td>
    </tr>
    <tr>
      <td>Peer-to-Peer Exchanges</td>
      <td>High after textual glossing phase</td>
      <td>Moderate; often mediated through facilitator</td>
    </tr>
    <tr>
      <td>Silent Reflection Interval</td>
      <td>Built into textual transcription pauses</td>
      <td>Explicitly scheduled 3-minute opening pause</td>
    </tr>
  </tbody>
</table>
<h2>Key Classroom Findings</h2>
<ul>
  <li>Circular seating arrangements consistently increased peer-to-peer responses compared with tiered or single-axis lecture rows.</li>
  <li>Pairing primary classical commentaries with contemporary empirical articles prompted deeper methodological questioning among second-year candidates.</li>
  <li>Structured silent reflection prior to group discussion markedly improved participation among quieter multilingual scholars.</li>
</ul>
<h2>Next Phase of Inquiry</h2>
<p>During the upcoming winter term, the research team will analyze how faculty facilitation styles sustain scholarly courtesy during contested debates over curriculum policy and assessment reform. Preliminary transcripts indicate that when mentors model explicit acknowledgment of uncertainty, students engage with primary sources far more rigorously.</p>`,
      status: 'published',
      tags: ['Comparative Pedagogy', 'Halaqah', 'Research Methods'],
    },
  },
  {
    id: 'interview-reflective-assessment-and-learner-wellbeing',
    data: {
      title: 'Beyond Examination Anxiety: A Conversation on Reflective Assessment and Learner Wellbeing',
      slug: 'interview-reflective-assessment-and-learner-wellbeing',
      type: 'interview',
      author: 'Musawir Hudawi',
      authorRole: 'Faculty Member in Educational Psychology, DHIU',
      date: '2026-10-08',
      coverImage: '/src/assets/images/dhiu_pedagogy_lecture_1795841016516.jpg',
      coverCaption:
        'Faculty dialogue session on formative evaluation and student mentoring in the Department Seminar Hall.',
      excerpt:
        'Musawir Hudawi discusses formative feedback portfolios, psychological safety in residential campuses, and why assessment should illuminate growth rather than fear.',
      body: `<p><em>In this departmental dialogue, the editorial desk speaks with Musawir Hudawi on how educational psychology and classical traditions of mentorship converge around humane, rigorous assessment.</em></p>
<h2>Rethinking the Purpose of Evaluation</h2>
<p><strong>Editorial Desk:</strong> In many higher learning environments, high-stakes examinations dominate student attention to the exclusion of genuine curiosity. How does educational psychology invite us to rethink assessment?</p>
<p><strong>Musawir Hudawi:</strong> Assessment was originally conceived as a diagnostic companion to teaching—a way for mentor and student to see together what has taken root and what still requires patient cultivation. When assessment becomes purely punitive or rank-obsessed, students shift from deep comprehension to short-term performance.</p>
<blockquote>A thoughtful evaluation never humiliates the learner; it clarifies the distance between present understanding and scholarly mastery while affirming the student’s capacity to walk it.</blockquote>
<h2>Formative Practices in Residential Campuses</h2>
<p><strong>Editorial Desk:</strong> What practical adjustments have shown the clearest impact in our department and partner schools?</p>
<p><strong>Musawir Hudawi:</strong> Three adjustments stand out immediately. First, replacing single terminal scores with mid-semester narrative feedback lets students revise arguments while the conceptual inquiry is still alive. Second, structured oral defense reflections help multilingual learners articulate complex ideas calmly without the artificial rush of timed scripts. Third, pairing academic feedback with quiet mentor check-ins reduces the isolation that often accompanies postgraduate research.</p>
<h2>Sustaining Academic Rigor with Compassion</h2>
<p><strong>Editorial Desk:</strong> Some administrators worry that formative approaches dilute standards. How do you respond?</p>
<p><strong>Musawir Hudawi:</strong> On the contrary, formative revision raises standards. In a one-shot exam, a student can forget half the syllabus the following morning. When a scholar must defend a literature review, respond to peer critique, and revise a research draft twice before submission, accountability is far deeper—yet it unfolds inside a relationship of trust rather than anxiety.</p>`,
      status: 'published',
      tags: ['Educational Psychology', 'Assessment', 'Faculty Interview'],
    },
  },
  {
    id: 'student-voice-fieldwork-reflections-malappuram-schools',
    data: {
      title: 'Listening to Rural Classrooms: Fieldwork Reflections from Malappuram Community Schools',
      slug: 'student-voice-fieldwork-reflections-malappuram-schools',
      type: 'student voice',
      author: 'Muhammed Ashfaq K.',
      authorRole: 'Postgraduate Candidate, Department of Educational Leadership & Management',
      date: '2026-09-21',
      coverImage: '/src/assets/images/dhiu_courtyard_study_1795841017150.jpg',
      coverCaption:
        'Postgraduate scholars reviewing school practicum observation journals along the shaded courtyard veranda.',
      excerpt:
        'A postgraduate candidate reflects on six weeks of school-leadership observation, teacher collaboration, and community trust in northern Kerala.',
      body: `<p>During our departmental practicum in Educational Management, I spent six weeks observing daily leadership routines in three community-supported schools in Tirurangadi taluk. Entering the field with analytical frameworks from policy textbooks, I quickly learned that resilient leadership rarely announces itself loudly.</p>
<h2>Morning Routines and Unspoken Trust</h2>
<p>The most effective principals began their mornings walking the veranda, greeting teachers, bus drivers, and parents by name, and noticing small logistical obstacles before classes commenced. Those twenty quiet minutes prevented minor misunderstandings from hardening into formal grievances.</p>
<blockquote>Before a principal speaks about institutional vision in a staff meeting, teachers have already read that vision in how daily burdens are shared.</blockquote>
<h2>What Staff Rooms Reveal About Governance</h2>
<p>Across the three campuses, the tone of the midday staff room proved to be the most accurate barometer of school culture. In the school with the highest teacher retention, weekly department reviews felt less like top-down compliance briefings and more like collective problem-solving circles where junior teachers could ask candid questions about classroom pacing.</p>
<h2>Bringing Field Observations Back to Theory</h2>
<p>Returning to Chemmad to synthesize my field notes with my faculty advisor, I realized that scholarly theories of organizational trust only become lucid when witnessed in the quiet persistence of dedicated educators. Good management frameworks do not replace human attentiveness; they protect space for it to flourish.</p>`,
      status: 'published',
      tags: ['Student Voice', 'Fieldwork', 'School Leadership'],
    },
  },
  {
    id: 'curriculum-coherence-in-integrated-islamic-universities',
    data: {
      title: 'Curriculum Coherence in Integrated Islamic Universities: Navigating Tradition and Modernity',
      slug: 'curriculum-coherence-in-integrated-islamic-universities',
      type: 'article',
      author: 'Shafeeq Hudawi Karimukku',
      authorRole: 'Head of the Programme, Department of Educational Leadership & Management',
      date: '2026-08-30',
      coverImage: '/src/assets/images/dhiu_campus_architecture_1795841014323.jpg',
      coverCaption:
        'Architectural colonnade at Hidaya Nagar, where classical textual studies and contemporary social sciences intersect.',
      excerpt:
        'How higher learning institutions move beyond parallel syllabi toward genuine epistemological integration across classical and modern disciplines.',
      body: `<p>For decades, integrated Islamic higher education institutions have pursued an ambitious mandate: graduating scholars conversant in both classical Islamic textual sciences and contemporary academic disciplines. Yet in practice, many curricula remain dual-track—placing traditional and modern subjects side by side in the timetable without inviting them into disciplined conversation.</p>
<h2>Beyond Parallel Timetables</h2>
<p>True curriculum coherence is not achieved by simply adding credit hours from two separate faculties. When students encounter classical ethics in the morning and modern organizational theory in the afternoon without shared conceptual bridges, the burden of intellectual synthesis falls entirely on the learner.</p>
<h2>Designing Capstone Bridges</h2>
<p>Experience at Darul Huda Islamic University suggests three practical curriculum structures that foster integration:</p>
<ol>
  <li><strong>Co-taught Seminar Modules:</strong> Pairing a specialist in classical textual traditions with a researcher in empirical education around shared thematic questions such as authority, equity, and human development.</li>
  <li><strong>Bilingual Annotated Bibliographies:</strong> Requiring postgraduate students to engage primary Arabic, Malayalam, and English literature within the same dissertation chapter.</li>
  <li><strong>Field-Anchored Methodological Reflection:</strong> Examining how contemporary qualitative tools can be practiced responsibly inside faith-rooted communities.</li>
</ol>
<h2>Stewarding Intellectual Continuity</h2>
<p>Curriculum integration is an ongoing scholarly craft rather than a finished blueprint. By treating syllabus review as a collaborative intellectual conversation among faculty, integrated universities can cultivate scholars who inhabit both heritage and contemporary inquiry with poise.</p>`,
      status: 'published',
      tags: ['Curriculum Policy', 'Higher Education', 'Educational Leadership'],
    },
  },
  {
    id: 'teacher-mentorship-retention-malabar-residential-campuses',
    data: {
      title: 'Early-Career Teacher Mentorship in Residential Campuses: Evidence from a Pilot Survey',
      slug: 'teacher-mentorship-retention-malabar-residential-campuses',
      type: 'research note',
      author: 'Ibrahim Faizy Karuvarakkund',
      authorRole: 'Faculty Member in Comparative Pedagogy, DHIU',
      date: '2026-08-09',
      coverImage: '/src/assets/images/dhiu_campus_dialogue_1795841888609.jpg',
      coverCaption:
        'Senior faculty mentors conversing with newly appointed lecturers between afternoon sessions.',
      excerpt:
        'Baseline survey findings from 48 early-career educators highlighting the decisive role of structured peer mentorship during the first two academic years.',
      body: `<p>Residential educational institutions place distinctive pastoral and scholarly expectations on newly appointed teachers. Beyond classroom instruction, early-career faculty often guide hostel study hours, mentor student clubs, and participate in community outreach. Without structured onboarding, promising educators can experience rapid exhaustion.</p>
<h2>Survey Scope and Sample</h2>
<p>During the 2025–2026 academic cycle, the department surveyed 48 lecturers in their first three years of service across nine residential colleges in northern Kerala. Respondents completed structured Likert inventories alongside open-ended reflection prompts on workload, mentorship access, and professional confidence.</p>
<h2>Primary Findings</h2>
<ul>
  <li>Educators paired with a designated senior mentor during their first semester reported significantly higher confidence in lesson pacing and classroom assessment.</li>
  <li>Informal fortnightly peer circles—where teachers shared teaching dilemmas without administrative evaluation—emerged as the most valued support mechanism.</li>
  <li>Clear role boundaries between pastoral hostel duties and dissertation research time strongly predicted multi-year retention intent.</li>
</ul>
<h2>Recommendations for Institutional Heads</h2>
<p>Institutions do not need expensive external consultancies to strengthen teacher retention. Protecting one hour every two weeks for structured collegial mentoring and clarifying first-year teaching loads produce immediate, measurable gains in both faculty morale and student learning continuity.</p>`,
      status: 'published',
      tags: ['Mentorship', 'Teacher Retention', 'Research Methods'],
    },
  },
];

export const SEED_UPDATES: SeedDocument<UpdateInput>[] = [
  {
    id: 'postgraduate-research-colloquium-autumn-2026',
    data: {
      title: 'Postgraduate Research Methodology Colloquium: Qualitative Inquiry in Education',
      slug: 'postgraduate-research-colloquium-autumn-2026',
      kind: 'event',
      date: '2026-12-08',
      time: '2:00 PM – 4:30 PM IST',
      location: 'Department Seminar Hall, Academic Block B, Chemmad',
      description:
        '<p>An afternoon methodology workshop led by departmental faculty exploring classroom ethnography, semi-structured interview protocol design, and ethical fieldwork standards for postgraduate dissertation candidates.</p><h3>Workshop Agenda</h3><ul><li>Framing answerable research questions in school leadership and comparative pedagogy</li><li>Drafting participant consent forms and maintaining reflective field journals</li><li>Peer critique of first-year thesis proposals in small faculty-mentored circles</li></ul><p>All postgraduate scholars and visiting researchers from affiliated colleges are welcome to attend. Participants are encouraged to bring a one-page draft of their research design.</p>',
      link: 'https://www.dhiu.in',
      officialNotice: false,
      status: 'published',
    },
  },
  {
    id: 'symposium-islamic-pedagogy-ethical-governance-2026',
    data: {
      title: 'National Symposium on Islamic Pedagogy & Ethical School Governance',
      slug: 'symposium-islamic-pedagogy-ethical-governance-2026',
      kind: 'event',
      date: '2026-12-19',
      time: '9:30 AM – 4:00 PM IST',
      location: 'Main Academic Auditorium, Darul Huda Islamic University, Chemmad',
      description:
        '<p>A national scholarly symposium convening educators, institutional heads, and curriculum researchers to examine ethical leadership, teacher mentorship, and holistic assessment frameworks across South Asian learning institutions.</p><h3>Key Sessions</h3><ul><li><strong>Keynote Address:</strong> Reimagining Institutional Stewardship in Contemporary Higher Education</li><li><strong>Panel I:</strong> Classical Philosophies of Tarbiyah in Dialogue with Modern Educational Psychology</li><li><strong>Panel II:</strong> Community Trust, Faculty Wellbeing, and Participatory School Governance</li></ul><p>Registration is open to faculty members, school principals, and postgraduate researchers. Certificates of participation will be issued by the Department Office.</p>',
      link: 'https://www.dhiu.in',
      officialNotice: false,
      status: 'published',
    },
  },
  {
    id: 'winter-curriculum-design-roundtable-2027',
    data: {
      title: 'Winter Roundtable on Bilingual Curriculum Design & Reflective Assessment',
      slug: 'winter-curriculum-design-roundtable-2027',
      kind: 'event',
      date: '2027-01-14',
      time: '10:30 AM – 1:00 PM IST',
      location: 'Graduate Reference Reading Room, Hidaya Nagar, Chemmad',
      description:
        '<p>An interactive faculty and practitioner roundtable examining how bilingual instructional materials and formative assessment rubrics can be aligned across secondary and undergraduate programmes.</p><p>Partner school academic coordinators will present case portfolios alongside faculty discussants from the Department of Educational Leadership &amp; Management.</p>',
      link: '',
      officialNotice: false,
      status: 'published',
    },
  },
  {
    id: 'call-for-papers-departmental-journal-vol-04',
    data: {
      title: 'Call for Manuscripts: Departmental Journal of Educational Leadership (Issue IV)',
      slug: 'call-for-papers-departmental-journal-vol-04',
      kind: 'announcement',
      date: '2026-11-18',
      time: '',
      location: 'Editorial Office, Department of Educational Leadership & Management',
      description:
        '<p>The editorial board of the Departmental Journal invites original research articles, comparative pedagogy notes, book reviews, and reflective practitioner essays for Issue IV.</p><h3>Submission Themes</h3><ul><li>Ethical leadership and institutional culture in faith-integrated schools and universities</li><li>Comparative studies of classical <em>halaqah</em> traditions and contemporary seminar methods</li><li>Formative assessment, learner wellbeing, and teacher mentorship in residential campuses</li></ul><p>Manuscripts (3,000–5,500 words for articles; 1,200–2,000 words for research notes) should follow Chicago author-date style and be submitted via email to the Department Office.</p>',
      link: 'mailto:elm@dhiu.in',
      officialNotice: true,
      status: 'published',
    },
  },
  {
    id: 'academic-calendar-winter-practicum-schedule',
    data: {
      title: 'Winter Term School Leadership Practicum & Mentorship Schedule Released',
      slug: 'academic-calendar-winter-practicum-schedule',
      kind: 'announcement',
      date: '2026-11-05',
      time: '',
      location: 'Department Notice Board & Student Portal',
      description:
        '<p>Final-year postgraduate candidates are requested to review their partner school placement rosters and submit preliminary observation proposals to their assigned faculty advisors prior to the winter fieldwork cycle.</p><p>Orientation briefings for each placement cluster will be scheduled during the first week of December. Candidates requiring institutional introduction letters should collect them from the Department Office during working hours.</p>',
      link: '',
      officialNotice: true,
      status: 'published',
    },
  },
  {
    id: 'dissertation-archive-digital-catalogue-notice',
    data: {
      title: 'Updated Postgraduate Dissertation Reference List Available in Reading Room',
      slug: 'dissertation-archive-digital-catalogue-notice',
      kind: 'announcement',
      date: '2026-10-12',
      time: '',
      location: 'Graduate Reference Reading Room, Chemmad',
      description:
        '<p>Bound copies and thematic abstracts of postgraduate dissertations defended during the 2024–2026 academic cycles have been catalogued in the departmental reference archive.</p><p>Students preparing literature reviews in school governance, Islamic educational philosophy, and classroom assessment may consult the index register during regular library hours.</p>',
      link: '',
      officialNotice: false,
      status: 'published',
    },
  },
  {
    id: 'autumn-orientation-colloquium-ethical-stewardship-2026',
    data: {
      title: 'Inaugural Autumn Lecture: Moral Horizon of the Educator in a Changing World',
      slug: 'autumn-orientation-colloquium-ethical-stewardship-2026',
      kind: 'event',
      date: '2026-09-22',
      time: '10:00 AM – 12:15 PM IST',
      location: 'Department Seminar Hall, Academic Block B, Chemmad',
      description:
        '<p>The opening lecture of the 2026–2027 academic session welcomed incoming postgraduate scholars with an address on pedagogical stewardship, intellectual humility, and the vocation of the teacher-leader.</p><p>Following the lecture, faculty mentors introduced semester seminar syllabi and guided students through the departmental research archive.</p>',
      link: '',
      officialNotice: false,
      status: 'published',
    },
  },
  {
    id: 'monsoon-faculty-workshop-qualitative-coding-2026',
    data: {
      title: 'Monsoon Faculty & Scholar Workshop on Qualitative Classroom Observation',
      slug: 'monsoon-faculty-workshop-qualitative-coding-2026',
      kind: 'event',
      date: '2026-07-16',
      time: '1:30 PM – 4:30 PM IST',
      location: 'Conference Room, Academic Block B, Chemmad',
      description:
        '<p>A hands-on departmental workshop examining field-note triangulation, thematic coding of teacher interviews, and ethical confidentiality protocols for educational researchers working in community schools across Malappuram.</p><p>Summary methodological guides from the session remain archived for current dissertation scholars in the Department Office.</p>',
      link: '',
      officialNotice: false,
      status: 'published',
    },
  },
];

export const SEED_GALLERY: SeedDocument<GalleryItemInput>[] = [
  {
    id: 'campus-colonnade-morning',
    data: {
      title: 'Academic Colonnade at Hidaya Nagar',
      caption: 'Morning light along the arched veranda connecting the postgraduate seminar rooms.',
      image: '/src/assets/images/dhiu_campus_architecture_1795841014323.jpg',
      category: 'Campus Architecture',
      order: 1,
    },
  },
  {
    id: 'veranda-mentorship-circle',
    data: {
      title: 'Veranda Mentorship Circle',
      caption: 'Faculty advisors and graduate scholars discussing field observations between lectures.',
      image: '/src/assets/images/dhiu_campus_dialogue_1795841888609.jpg',
      category: 'Mentorship',
      order: 2,
    },
  },
  {
    id: 'graduate-research-library',
    data: {
      title: 'Graduate Reference Reading Room',
      caption: 'Consulting classical pedagogical treatises alongside contemporary leadership journals.',
      image: '/src/assets/images/dhiu_library_seminar_1795841016228.jpg',
      category: 'Library',
      order: 3,
    },
  },
  {
    id: 'seminar-colloquium-hall',
    data: {
      title: 'Department Seminar Hall',
      caption: 'Interactive graduate session in comparative pedagogy and reflective curriculum inquiry.',
      image: '/src/assets/images/dhiu_pedagogy_lecture_1795841016516.jpg',
      category: 'Colloquia',
      order: 4,
    },
  },
  {
    id: 'study-courtyard-cloister',
    data: {
      title: 'Central Study Courtyard',
      caption: 'Shaded cloisters supporting quiet contemplation and peer reading groups.',
      image: '/src/assets/images/dhiu_courtyard_study_1795841017150.jpg',
      category: 'Campus Life',
      order: 5,
    },
  },
  {
    id: 'dissertation-archival-collection',
    data: {
      title: 'Postgraduate Dissertation Archive',
      caption: 'Bound theses and research manuscripts documenting school leadership across South India.',
      image: '/src/assets/images/dhiu_editorial_archive_1795841892253.jpg',
      category: 'Research Archive',
      order: 6,
    },
  },
];
