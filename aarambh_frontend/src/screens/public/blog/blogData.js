// ============================================================================
//  BLOG INDEX  (public — no login required)
//
//  To add a new blog post, do TWO things:
//   1. Put the blog's full HTML file in:  aarambh_frontend/public/blogs/<slug>.html
//      (Expo serves everything in /public at the web root, so that file is
//       reachable at the URL  /blogs/<slug>.html )
//   2. Add one entry to the array below. Keep `slug` identical to the file
//      name (without ".html"). Newest posts can go at the top.
//
//  The blog list and post screens read everything from here.
// ============================================================================

const blogs = [
  {
    slug: 'abg-interpretation', // -> loads /blogs/abg-interpretation.html
    title: 'ABG Interpretation: A Case-Based Guide',
    excerpt:
      'A systematic way to read every arterial blood gas, plus 14 worked clinical cases — from diabetic ketoacidosis to salicylate overdose — each with the pathophysiology, causes and a clinical pearl. The written companion to the interactive ABG lab.',
    date: '2026-12-20', // YYYY-MM-DD
    author: 'Mukul',
    authorUrl: 'https://www.instagram.com/chale_mukul',
    tags: ['Medical', 'Article'],
  },

  {
    slug: 'heart-murmurs', // -> loads /blogs/heart-murmurs.html
    title: 'Heart Murmurs: A Complete Guide',
    excerpt:
      'Timing, character, best listening spot, radiation and bedside maneuvers for 13 valve lesions and shunts — from aortic stenosis to tetralogy of Fallot. The written companion to the murmur lab.',
    date: '2026-12-20',
    author: 'Mukul',
    authorUrl: 'https://www.instagram.com/chale_mukul',
    tags: ['Medical', 'Article'],
  },

  {
    slug: 'ecg-interpretation', // -> loads /blogs/ecg-interpretation.html
    title: 'ECG Interpretation: Rhythms & Patterns',
    excerpt:
      'A systematic reading order plus 24 rhythms and patterns — atrial fibrillation, VT, STEMI, heart block, hyperkalaemia and more — each with key features, causes and a clinical pearl.',
    date: '2026-12-20',
    author: 'Mukul',
    authorUrl: 'https://www.instagram.com/chale_mukul',
    tags: ['Medical', 'Article'],
  },

  {
    slug: 'cardiac-cycle', // -> loads /blogs/cardiac-cycle.html
    title: 'The Cardiac Cycle, Phase by Phase',
    excerpt:
      'The seven phases of one heartbeat on the Wiggers diagram, with the pressures, valve events, heart sounds (S1–S4) and jugular venous waves that belong to each phase.',
    date: '2026-12-20',
    author: 'Mukul',
    authorUrl: 'https://www.instagram.com/chale_mukul',
    tags: ['Medical', 'Article'],
  },

  {
    slug: 'echocardiography-findings', // -> loads /blogs/echocardiography-findings.html
    title: 'Echocardiography: A Findings Atlas',
    excerpt:
      '48 classic echo findings grouped by region — aorta, mitral, tricuspid, prosthetic valves, myocardium, pericardium, masses, thrombus and congenital shunts — each with a one-line description.',
    date: '2026-12-20',
    author: 'Mukul',
    authorUrl: 'https://www.instagram.com/chale_mukul',
    tags: ['Medical', 'Article'],
  },

  {
    slug: 'heart-sounds-auscultation', // -> loads /blogs/heart-sounds-auscultation.html
    title: 'Heart Sounds & Auscultation',
    excerpt:
      'The five listening areas, S1 and S2 and the splitting of S2, the added sounds S3 and S4, and how four bedside maneuvers change a murmur.',
    date: '2026-12-20',
    author: 'Mukul',
    authorUrl: 'https://www.instagram.com/chale_mukul',
    tags: ['Medical', 'Article'],
  },

  // Add more posts here, e.g.:
  // {
  //   slug: 'my-next-blog',
  //   title: 'My Next Blog',
  //   excerpt: 'Short summary shown on the blog list card.',
  //   date: '2026-12-01',
  //   author: 'Aarambh Study',
  //   tags: ['Topic'],
  // },
];

export const getAllBlogs = () =>
  [...blogs].sort((a, b) => new Date(b.date) - new Date(a.date));

export const getBlogBySlug = (slug) => blogs.find((b) => b.slug === slug) || null;

export default blogs;
