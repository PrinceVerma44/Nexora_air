// Centralized content and clearly labeled DEMONSTRATION DATA for NEXORA

export const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Problem', href: '#problem' },
  { label: 'Air Intelligence', href: '#air-intelligence' },
  { label: 'Technology', href: '#technology' },
  { label: 'Divisions', href: '#divisions' },
  { label: 'Research', href: '#research' },
  { label: 'Founder', href: '#founder' },
  { label: 'Contact', href: '#contact' },
];

export const FOOTER_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Technology', href: '#technology' },
  { label: 'Air Intelligence', href: '#air-intelligence' },
  { label: 'Research', href: '#research' },
  { label: 'Contact', href: '#contact' },
];

export const ABOUT_DISCIPLINES = [
  {
    id: 'ai',
    title: 'Artificial Intelligence',
    description:
      'Designing transparent analytical models that transition responsibly from rule-based statistics to validated machine learning.',
  },
  {
    id: 'sensors',
    title: 'Sensor Technology',
    description:
      'Understanding roadside and ambient hardware telemetry, calibration drift, and environmental measurement constraints.',
  },
  {
    id: 'science',
    title: 'Environmental Science',
    description:
      'Grounding software metrics in atmospheric dispersion, particulate behaviour, and recognised air-quality science.',
  },
  {
    id: 'analytics',
    title: 'Data Analytics',
    description:
      'Structuring multi-site time-series logs into clear comparisons, baseline deviations, and structured summaries.',
  },
  {
    id: 'research',
    title: 'Scientific Research',
    description:
      'Testing assumptions openly, validating datasets before modelling, and prioritising reproducible evidence.',
  },
];

export const CORE_VALUES = [
  {
    title: 'Scientific Honesty',
    detail: 'Clearly distinguishing measured evidence, simulated prototypes, and early hypotheses.',
  },
  {
    title: 'Transparent Engineering',
    detail: 'Building interpretable analytical pipelines before deploying black-box automation.',
  },
  {
    title: 'Purposeful Innovation',
    detail: 'Directing deep-tech engineering toward real-world ecological and public health clarity.',
  },
];

export const PROBLEM_AREAS = [
  {
    number: '01',
    title: 'Fragmented Environmental Data',
    summary:
      'Readings from roadside nodes, public datasets, and regional stations often sit in disconnected formats with inconsistent timestamps and units.',
    investigationNote: 'Challenge under investigation',
    visualType: 'fragmented',
    metrics: ['CSV / JSON / Log Silos', 'Mixed Sampling Intervals', 'Unaligned Station IDs'],
  },
  {
    number: '02',
    title: 'Difficult Pollution Analysis',
    summary:
      'Turning raw particulate streams into clear, comparable indicators for PM2.5 and PM10 requires systematic cleaning, outlier checks, and baseline context.',
    investigationNote: 'Challenge under investigation',
    visualType: 'analysis',
    metrics: ['Raw Noise vs Signal', 'Missing Interval Gaps', 'Manual Spreadsheet Effort'],
  },
  {
    number: '03',
    title: 'Limited Understanding of Pollution Patterns',
    summary:
      'Without side-by-side spatial and temporal views, recurring rush-hour corridors, meteorological shifts, and localised spikes remain hard to interpret.',
    investigationNote: 'Challenge under investigation',
    visualType: 'patterns',
    metrics: ['Diurnal Peak Blindspots', 'Corridor Variance', 'Episodic Spike Context'],
  },
  {
    number: '04',
    title: 'Difficulty Evaluating Environmental Interventions',
    summary:
      'Measuring whether a traffic change, green buffer, or local mitigation effort shifts air quality over time requires structured before-and-after baselines.',
    investigationNote: 'Challenge under investigation',
    visualType: 'interventions',
    metrics: ['Baseline Comparison', 'Post-Action Tracking', 'Confidence Intervals'],
  },
];

export const AIR_CORE_FEATURES = [
  {
    title: 'PM2.5 Analysis',
    description: 'Fine particulate tracking with rolling averages and threshold context.',
  },
  {
    title: 'PM10 Analysis',
    description: 'Coarse dust and roadside particulate comparison alongside PM2.5 ratios.',
  },
  {
    title: 'Multi-Location Comparison',
    description: 'Side-by-side inspection across distinct simulated urban and roadside zones.',
  },
  {
    title: 'Pollution Trend Visualisation',
    description: 'Time-series curves revealing hourly peaks, baseline drift, and daily cycles.',
  },
  {
    title: 'Unusual-Reading Detection',
    description: 'Rule-based statistical flags highlighting sudden spikes or sensor anomalies.',
  },
  {
    title: 'Environmental Report Generation',
    description: 'Structured analytical summaries prepared for transparent technical review.',
  },
  {
    title: 'Future Pollution-Intervention Evaluation',
    description: 'Planned before-and-after baseline comparison for local mitigation efforts.',
  },
];

// SIMULATED DEMONSTRATION DATA ONLY — NOT ACTUAL POLLUTION MEASUREMENTS
export const DEMO_LOCATIONS = [
  {
    id: 'corridor-a',
    name: 'Roadside Corridor A',
    zoneType: 'High-Traffic Arterial (Simulated)',
    pm25: 118,
    pm10: 194,
    baselineDelta: '+34%',
    status: 'Elevated Spike',
    unusualFlag: true,
    flagReason: 'Morning congestion surge (+41 µg/m³ above 7-day rolling median)',
    coords: { x: 24, y: 38 },
    series24h: {
      pm25: [72, 68, 84, 132, 126, 98, 92, 118],
      pm10: [120, 114, 142, 214, 205, 165, 158, 194],
    },
    series7d: {
      pm25: [81, 86, 94, 102, 96, 89, 104, 118],
      pm10: [138, 144, 159, 171, 162, 148, 176, 194],
    },
  },
  {
    id: 'junction-b',
    name: 'Transit Junction B',
    zoneType: 'Mixed Commercial Hub (Simulated)',
    pm25: 89,
    pm10: 156,
    baselineDelta: '+16%',
    status: 'Moderate-High',
    unusualFlag: false,
    flagReason: 'Within expected commuter corridor variance',
    coords: { x: 54, y: 28 },
    series24h: {
      pm25: [58, 54, 67, 98, 94, 82, 79, 89],
      pm10: [98, 92, 118, 172, 164, 142, 138, 156],
    },
    series7d: {
      pm25: [71, 74, 79, 84, 80, 76, 82, 89],
      pm10: [124, 129, 136, 148, 140, 132, 145, 156],
    },
  },
  {
    id: 'perimeter-c',
    name: 'Industrial Edge C',
    zoneType: 'Logistics & Freight Zone (Simulated)',
    pm25: 104,
    pm10: 212,
    baselineDelta: '+28%',
    status: 'Coarse Dust Alert',
    unusualFlag: true,
    flagReason: 'Elevated PM10/PM2.5 ratio detected between 09:00–12:00 window',
    coords: { x: 78, y: 64 },
    series24h: {
      pm25: [66, 69, 82, 108, 112, 99, 95, 104],
      pm10: [135, 141, 178, 224, 232, 201, 196, 212],
    },
    series7d: {
      pm25: [79, 83, 88, 95, 92, 87, 98, 104],
      pm10: [164, 172, 181, 198, 190, 179, 202, 212],
    },
  },
  {
    id: 'residential-d',
    name: 'Residential Buffer D',
    zoneType: 'Low-Density Neighbourhood (Simulated)',
    pm25: 44,
    pm10: 78,
    baselineDelta: '-8%',
    status: 'Within Baseline',
    unusualFlag: false,
    flagReason: 'Steady ambient dispersion profile',
    coords: { x: 36, y: 74 },
    series24h: {
      pm25: [36, 34, 39, 49, 46, 41, 40, 44],
      pm10: [64, 60, 69, 86, 82, 74, 71, 78],
    },
    series7d: {
      pm25: [48, 46, 45, 47, 43, 42, 43, 44],
      pm10: [84, 81, 79, 83, 76, 75, 77, 78],
    },
  },
];

export const TIME_WINDOWS = {
  '24h': {
    label: '24-Hour Cycle (Simulated)',
    ticks: ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'],
  },
  '7d': {
    label: '7-Day Rolling Window (Simulated)',
    ticks: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7', 'Latest'],
  },
};

export const TECH_STACK = [
  {
    name: 'Python',
    stage: 'Core Foundation',
    role: 'Primary engineering language for data ingestion, cleaning pipelines, and statistical routines.',
  },
  {
    name: 'Pandas',
    stage: 'Data Structuring',
    role: 'Time-series alignment, missing-interval handling, rolling aggregations, and multi-site tabular comparison.',
  },
  {
    name: 'Streamlit',
    stage: 'Rapid Analytical Interface',
    role: 'Interactive early-stage dashboard prototyping for inspecting roadside datasets and threshold rules.',
  },
  {
    name: 'Matplotlib',
    stage: 'Scientific Plotting',
    role: 'Reproducible trend figures, distribution diagnostics, and clear particulate comparisons.',
  },
  {
    name: 'Environmental Datasets',
    stage: 'Evidence Layer',
    role: 'Public air-quality archives and structured sensor CSVs used to test cleaning and validation logic.',
  },
  {
    name: 'Future Machine-Learning Models',
    stage: 'Next-Phase R&D',
    role: 'Planned forecasting and anomaly-classification models introduced only after statistical baselines are verified.',
  },
];

export const FUTURE_DIVISIONS = [
  {
    code: 'DIVISION 01',
    name: 'NEXORA AIR',
    status: 'Initial Focus · Active Software R&D',
    description: 'Air-quality monitoring and pollution intelligence.',
    detail:
      'Developing software workflows for PM2.5 and PM10 multi-location analysis, trend detection, and transparent baseline reporting.',
    accent: 'teal',
  },
  {
    code: 'DIVISION 02',
    name: 'NEXORA WATER',
    status: 'Future R&D Direction',
    description: 'Water-quality monitoring and analytics.',
    detail:
      'Long-term research direction exploring dissolved solids, turbidity patterns, and contamination early-warning analytics.',
    accent: 'violet',
  },
  {
    code: 'DIVISION 03',
    name: 'NEXORA CLIMATE',
    status: 'Future R&D Direction',
    description: 'Climate intelligence and environmental analytics.',
    detail:
      'Long-term research direction focused on microclimate heat trends, urban environmental correlations, and longitudinal datasets.',
    accent: 'teal',
  },
  {
    code: 'DIVISION 04',
    name: 'NEXORA ROBOTICS',
    status: 'Future R&D Direction',
    description: 'Future environmental automation and robotics research.',
    detail:
      'Long-term research direction investigating autonomous mobile sensing units and automated environmental sampling platforms.',
    accent: 'violet',
  },
];

export const RESEARCH_PILLARS = [
  {
    title: 'Environmental Data Validation',
    description:
      'Filtering corrupted packets, timestamp drift, and impossible sensor spikes before any metric reaches a decision-maker.',
  },
  {
    title: 'Sensor Accuracy',
    description:
      'Studying humidity interference, calibration decay, and cross-validation requirements across low-cost and reference-grade hardware.',
  },
  {
    title: 'Scientific Measurement',
    description:
      'Respecting physical units, sampling intervals, and uncertainty bounds rather than oversimplifying environmental complexity.',
  },
  {
    title: 'Pollution Pattern Analysis',
    description:
      'Separating recurring diurnal traffic signatures from episodic industrial or meteorological events.',
  },
  {
    title: 'Intervention Evaluation',
    description:
      'Designing structured pre- and post-intervention comparison methods to test whether environmental actions produce measurable change.',
  },
  {
    title: 'Responsible AI',
    description:
      'Ensuring every automated alert or future predictive model remains interpretable, auditable, and transparent about confidence limits.',
  },
];

export const FOUNDER_PROFILE = {
  name: 'Prince Verma',
  role: 'Founder and Aspiring Chief Technology Officer',
  education: 'First-year B.Tech CSE AI & ML student at Newton School of Technology.',
  bio: 'Building NEXORA from first principles with a focus on turning raw environmental data into clear, scientifically grounded software tools—starting with roadside air-pollution intelligence in India.',
  interests: [
    'Artificial intelligence',
    'Python programming',
    'Environmental technology',
    'Scientific innovation',
    'Building meaningful technology',
  ],
};
