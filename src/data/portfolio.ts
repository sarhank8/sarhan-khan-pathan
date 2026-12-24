export type ProjectFilter = 'all' | 'ai-ml' | 'full-stack' | 'web-apps';

export interface UnifiedProject {
  id: string;
  name: string;
  category: Exclude<ProjectFilter, 'all'>;
  categoryLabel: string;
  repoMatchKeys: string[];
  stack: string;
  summary: string;
  repoUrl: string;
  liveUrl?: string;
  liveNote?: string;
  pipeColor: 'green' | 'blue' | 'rose' | 'gold';
  headerBg: string;
  headerSub: string;
  accentText: string;
}

export interface OpenSourcePR {
  id: string;
  repository: string;
  status: 'merged' | 'open';
  domain: string;
  prLabel: string;
  description: string;
  repoUrl: string;
}

export interface SkillGroup {
  label: string;
  items: string[];
}

export const RESUME_URL = '/assets/aistudio/CV_sarhankhanpathan_LJIET__2__ed9dc4e6.pdf';
export const PIXEL_PORTRAIT_URL = '/src/assets/images/sarhan_mario_pixel_portrait_1798118806874.jpg';
export const ORIGINAL_PORTRAIT_URL = '/assets/sarhan_face.jpg';

export const PROFILE = {
  name: 'Sarhankhan Pathan',
  initials: 'SP',
  role: 'Computer Engineering Undergraduate',
  location: 'Ahmedabad, Gujarat, India',
  phone: '+91 9016877122',
  email: 'sarhank1026@gmail.com',
  linkedinUrl: 'https://www.linkedin.com/in/pathan-sarhankhan',
  linkedinHandle: 'linkedin.com/in/pathan-sarhankhan',
  githubUrl: 'https://github.com/sarhank8',
  githubHandle: 'github.com/sarhank8',
  summary:
    'Focused on applied AI/ML: PyTorch computer vision (transfer learning, model export), LLM-powered applications with the Gemini API, and Python backend services. Built and deployed full-stack projects with merged pull requests across multiple open-source repositories.',
};

export const LANGUAGE_BLOCKS = [
  {
    id: 'lang-python',
    value: 'Python',
    label: 'PyTorch, FastAPI, Flask & Streamlit',
    bg: 'bg-[#047857] text-white',
    text: 'text-[#047857]',
  },
  {
    id: 'lang-js',
    value: 'JavaScript',
    label: 'React, HTML5, CSS3 & Socket.IO',
    bg: 'bg-[#1D4ED8] text-white',
    text: 'text-[#1D4ED8]',
  },
  {
    id: 'lang-sql',
    value: 'SQL',
    label: 'PostgreSQL, SQLite & SQLAlchemy',
    bg: 'bg-[#FBD000] text-[#0F172A]',
    text: 'text-[#B45309]',
  },
  {
    id: 'lang-java',
    value: 'Java',
    label: 'OOP, Data Structures & Algorithms',
    bg: 'bg-[#E52521] text-white',
    text: 'text-[#BE123C]',
  },
];

export const UNIFIED_PROJECTS: UnifiedProject[] = [
  {
    id: 'agrismart',
    name: 'AgriSmart AI',
    category: 'ai-ml',
    categoryLabel: 'AI / ML',
    repoMatchKeys: ['agrismart'],
    stack: 'PyTorch · FastAPI · SQLite · ONNX',
    summary:
      'Crop disease diagnosis platform classifying 18 leaf conditions via MobileNetV3-Small and EfficientNet-B0, with a FastAPI inference API and multilingual advisory.',
    repoUrl: 'https://github.com/sarhank8?tab=repositories&q=agrismart',
    pipeColor: 'green',
    headerBg: 'bg-[#047857] text-white',
    headerSub: 'text-[#D1FAE5]',
    accentText: 'text-[#047857]',
  },
  {
    id: 'queryify',
    name: 'Queryify',
    category: 'ai-ml',
    categoryLabel: 'AI / Data',
    repoMatchKeys: ['queryify'],
    stack: 'Python · Streamlit · Gemini API · SQLite',
    summary:
      'Text-to-SQL assistant that turns natural-language questions into double-quoted SQLite queries over uploaded CSVs with out-of-context guardrails.',
    repoUrl: 'https://github.com/sarhank8?tab=repositories&q=queryify',
    pipeColor: 'blue',
    headerBg: 'bg-[#1D4ED8] text-white',
    headerSub: 'text-[#DBEAFE]',
    accentText: 'text-[#1D4ED8]',
  },
  {
    id: 'bingelist',
    name: 'BingeList',
    category: 'full-stack',
    categoryLabel: 'Full-Stack',
    repoMatchKeys: ['bingelist', 'binge-list'],
    stack: 'Flask · PostgreSQL · SocketIO · TMDB',
    summary:
      'Social movie and TV tracker with custom watchlists, 1–10 reviews, taste-compatibility scoring, cached TMDB API lookups, and 1:1 SocketIO chat.',
    repoUrl: 'https://github.com/sarhank8?tab=repositories&q=bingelist',
    liveUrl: 'https://binge-list-seven.vercel.app/',
    liveNote: 'Under construction',
    pipeColor: 'rose',
    headerBg: 'bg-[#BE123C] text-white',
    headerSub: 'text-[#FFE4E6]',
    accentText: 'text-[#BE123C]',
  },
  {
    id: 'game-party-tonight',
    name: 'Game Party Tonight',
    category: 'web-apps',
    categoryLabel: 'Web App',
    repoMatchKeys: ['game-party', 'game_party', 'gameparty', 'game'],
    stack: 'Vercel · JavaScript · Web App',
    summary:
      'Interactive online game-night web app deployed on Vercel — full description syncs automatically from its GitHub README when available.',
    repoUrl: 'https://github.com/sarhank8?tab=repositories&q=game',
    liveUrl: 'https://game-party-tonight.vercel.app/',
    pipeColor: 'gold',
    headerBg: 'bg-[#6D28D9] text-white',
    headerSub: 'text-[#EDE9FE]',
    accentText: 'text-[#6D28D9]',
  },
  {
    id: 'chronos',
    name: 'Chronos',
    category: 'full-stack',
    categoryLabel: 'GitHub Project',
    repoMatchKeys: ['chronos'],
    stack: 'GitHub · sarhank8',
    summary:
      'Software project on github.com/sarhank8 — short description loads automatically from its repository README.',
    repoUrl: 'https://github.com/sarhank8?tab=repositories&q=chronos',
    pipeColor: 'blue',
    headerBg: 'bg-[#0E7490] text-white',
    headerSub: 'text-[#CFFAFE]',
    accentText: 'text-[#0E7490]',
  },
  {
    id: 'cravio',
    name: 'Cravio',
    category: 'web-apps',
    categoryLabel: 'GitHub Project',
    repoMatchKeys: ['cravio'],
    stack: 'GitHub · sarhank8',
    summary:
      'Software project on github.com/sarhank8 — short description loads automatically from its repository README.',
    repoUrl: 'https://github.com/sarhank8?tab=repositories&q=cravio',
    pipeColor: 'rose',
    headerBg: 'bg-[#C2410C] text-white',
    headerSub: 'text-[#FFEDD5]',
    accentText: 'text-[#C2410C]',
  },
];

export const OPEN_SOURCE_CONTRIBUTIONS: OpenSourcePR[] = [
  {
    id: 'terngi-51-54',
    repository: 'Terngi-AI/terngiai-multilang',
    status: 'merged',
    domain: 'Python',
    prLabel: 'PR #51, PR #54 · 2 Merged',
    description:
      'Added a typed Python client SDK covering the project API endpoints (PR #51) and translated the chat user interface (PR #54).',
    repoUrl: 'https://github.com/sarhank8',
  },
  {
    id: 'polarpdf-3',
    repository: 'PolarPDF',
    status: 'merged',
    domain: 'CSS, JavaScript · FastAPI + PyMuPDF',
    prLabel: 'PR #3 · 1 Merged',
    description:
      'Fixed the navigation sidebar collapsing into an unusable icon strip on mobile viewports in the question-bank extractor.',
    repoUrl: 'https://github.com/sarhank8',
  },
  {
    id: 'openlakeforge-490',
    repository: 'OpenLakeForge',
    status: 'merged',
    domain: 'Python, Documentation',
    prLabel: 'PR #490 · 1 Merged',
    description:
      'Documented a copy-pasteable local Python test workflow to help new contributors verify patches reliably.',
    repoUrl: 'https://github.com/sarhank8',
  },
  {
    id: 'cal-diy',
    repository: 'cal.diy',
    status: 'open',
    domain: 'Docker, Security',
    prLabel: 'Open PR · Under Review',
    description:
      'Docker hardening changes restricting Studio access to localhost and enforcing Redis authentication.',
    repoUrl: 'https://github.com/sarhank8',
  },
  {
    id: 'jupyter-notebook',
    repository: 'jupyter/notebook',
    status: 'open',
    domain: 'Frontend, Tree Extension',
    prLabel: 'PR #8094 · Open PR',
    description:
      'Added a file-upload progress indicator inside the Jupyter Notebook tree extension view.',
    repoUrl: 'https://github.com/jupyter/notebook/pull/8094',
  },
  {
    id: 'visdom',
    repository: 'FOSSASIA Visdom',
    status: 'open',
    domain: 'WebSockets, UI State',
    prLabel: 'Open PR · Under Review',
    description:
      'Resolved a socket-connection UI state synchronization bug affecting live visualization sessions.',
    repoUrl: 'https://github.com/sarhank8',
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    label: 'Languages',
    items: ['Python', 'SQL', 'JavaScript', 'Java', 'HTML5', 'CSS3'],
  },
  {
    label: 'AI / ML',
    items: [
      'PyTorch',
      'Scikit-learn',
      'Computer Vision (CNNs)',
      'Transfer Learning',
      'MobileNetV3',
      'EfficientNet',
      'Model Evaluation (Macro-F1)',
      'Data Augmentation',
      'Generative AI',
      'Prompt Engineering',
      'Google Gemini API',
      'NLP / Text-to-SQL',
    ],
  },
  {
    label: 'Data & Backend',
    items: [
      'FastAPI',
      'Flask',
      'Streamlit',
      'Pandas',
      'NumPy',
      'REST APIs',
      'WebSockets',
      'SQLite',
      'PostgreSQL',
      'SQLAlchemy',
    ],
  },
  {
    label: 'Tools & Deployment',
    items: ['Git', 'GitHub', 'Docker (basics)', 'Vercel', 'TorchScript / ONNX export', 'pytest'],
  },
];

export const EDUCATION = {
  institution: 'LJ Institute of Engineering and Technology',
  degree: 'B.E. in Computer Engineering',
  period: '2024 – 2028',
  location: 'Ahmedabad, Gujarat',
  cpi: '8.58 / 10.0',
  coursework: ['Data Structures & Algorithms', 'Database Management Systems', 'Machine Learning'],
};
