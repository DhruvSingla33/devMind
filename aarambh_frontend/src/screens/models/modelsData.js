// Content for the new Aarambh landing page, copied from the aarambh2.html design.
// Live models load their standalone HTML from /public/labs/<id>.html. (Kept out
// of /models/ so it never collides with the SPA route /models/:id — see
// ModelFrame.web.js for why.)

export const MODELS = [
  {
    id: 'cardiac-cycle', name: 'Cardiac Cycle Lab', subj: 'Physiology', thumb: 'cycle', img: require('../../images/models/cardiac-cycle.png'), imgBg: '#0a0f16', live: true,
    desc: 'Wiggers diagram, animated heart and PV loop, all in sync. Loop any of the 7 phases.',
    feat: ['Animation', 'Sound', 'Quiz', '7 conditions'],
    keys: 'cardiac cycle wiggers pressure volume pv loop phases systole diastole isovolumetric ejection filling s1 s2 s3 s4 aortic stenosis regurgitation mitral heart failure exercise jvp a c v wave dicrotic notch ejection fraction',
    tips: ['Tap a number (1–7) to loop one phase', 'Drag across the Wiggers diagram to scrub', 'Try a disease, then take the quiz at the bottom'],
  },
  {
    // Heart Murmur Lab — now served by the v2 HTML. The id/route (/models/heart-sounds)
    // and saved state stay the same; `file` just swaps which HTML the frame loads
    // (-> /labs/heart-sounds-v2.html). The old /labs/heart-sounds.html is kept on disk,
    // deprecated. v2 has no aarambhSettings() hook, so the header gear was dropped
    // (settings: true removed).
    id: 'heart-sounds', file: 'heart-sounds-v2', name: 'Heart Murmur Lab', subj: 'Medicine · Cardiology', thumb: 'murmur', img: require('../../images/models/heart-murmur.png'), live: true,
    desc: 'Hear 14 valvular and congenital murmurs while watching valves, blood flow and the abnormal jets.',
    feat: ['Sound', 'Animation', 'Auscultation sites'],
    keys: 'murmur heart sounds valve aortic stenosis regurgitation mitral prolapse tricuspid pulmonary vsd asd pda coarctation tetralogy fallot hcm hypertrophic auscultation valsalva squat handgrip phonocardiogram s1 s2 click opening snap',
    tips: ['Pick a condition, then press Listen (use headphones)', 'Tap a chest area to move the stethoscope', 'Try Valsalva, squatting and handgrip'],
  },
  // DEPRECATED (old v1 Heart Murmur Lab — kept for reference, not live). The entry
  // above now points at heart-sounds-v2.html via `file`. To roll back to v1, remove
  // the `file` field (and restore `settings: true`) on the entry above.
  // {
  //   id: 'heart-sounds', settings: true, name: 'Heart Murmur Lab', subj: 'Medicine · Cardiology', thumb: 'murmur', live: true,
  //   desc: 'Hear 14 valvular and congenital murmurs while watching valves, blood flow and the abnormal jets.',
  //   feat: ['Sound', 'Animation', 'Auscultation sites'],
  //   keys: 'murmur heart sounds valve aortic stenosis regurgitation mitral prolapse tricuspid pulmonary vsd asd pda coarctation tetralogy fallot hcm hypertrophic auscultation valsalva squat handgrip phonocardiogram s1 s2 click opening snap',
  //   tips: ['Pick a condition, then press Listen (use headphones)', 'Tap a chest area to move the stethoscope', 'Try Valsalva, squatting and handgrip'],
  // },
  {
    id: 'diagnose-the-patient', part: true, name: 'Diagnose the Patient', subj: 'Medicine · Clinical cases', thumb: 'diagnose', img: require('../../images/models/diagnose.png'), imgBg: '#eceefb', live: true,
    desc: 'Meet a patient, take a history, examine and order tests — each move costs points — then make the diagnosis across 250 cases.',
    feat: ['Interactive', 'Quiz', '250 cases'],
    keys: 'diagnose patient clinical case history examination investigations diagnosis medicine surgery obgy pediatrics scoring game differential symptoms signs',
    tips: ['Ask history questions before you examine', 'Every question and test costs points', 'Lock in your diagnosis to earn up to three stars'],
  },
  {
    id: 'ecg', part: true, name: 'ECG Lab', subj: 'Medicine · Cardiology', thumb: 'ecg', img: require('../../images/models/ecg.png'), imgBg: '#fdf1ef', live: true,
    desc: '26 conditions on a live monitor, with the conduction system lighting up and a full 12‑lead.',
    feat: ['Live monitor', '12‑lead', '26 conditions'],
    keys: 'ecg ekg electrocardiogram af atrial fibrillation flutter svt vt vf torsades asystole heart block wenckebach mobitz rbbb lbbb wpw stemi nstemi pericarditis hyperkalaemia hypokalaemia potassium lvh long qt arrhythmia conduction',
    tips: ['Choose a condition (🔒 ones are Pro)', 'Tap different leads above the monitor', 'Scroll down for beat anatomy and the 12‑lead'],
  },
  {
    // JVP Lab — standalone HTML at /labs/jvp.html (built from "JVP model Pro"). 4 conditions
    // + the 10-question quiz are free; aarambhLock(pro) unlocks all 18 conditions and every quiz.
    id: 'jvp', part: true, name: 'JVP Lab', subj: 'Medicine · Cardiology', thumb: 'jvp', img: require('../../images/models/jvp.png'), imgBg: '#000000', live: true,
    desc: 'Watch the a, c and v waves and x and y descents rise and fall with a moving heart, then compare TR, tamponade, complete heart block and more.',
    feat: ['Animation', 'Quiz', 'Conditions'],
    keys: 'jvp jugular venous pressure pulse waves a c v x y descent cannon tricuspid regurgitation stenosis tamponade constrictive pericarditis complete heart block atrial fibrillation kussmaul right heart failure neck veins ijv',
    tips: ['Start with Learn to step through each wave', 'In Conditions, tap Breathing to see the JVP change', 'Tap any label on the heart to learn about it'],
  },
  {
    id: 'echo', part: true, name: 'EchoLab', subj: 'Medicine · Cardiology', thumb: 'echo', img: require('../../images/models/echo.png'), imgBg: '#0a1016', live: true,
    desc: 'Open a true-scale 3D heart for the normal echo or any pathology, with the matching standard echo views and clips underneath.',
    feat: ['3D', 'Ultrasound', '48 pathologies'],
    keys: 'echo echocardiography echocardiogram cardiac ultrasound usg sonography 3d heart valve mitral aortic tricuspid pulmonary stenosis regurgitation prolapse vegetation endocarditis cardiomyopathy dcm hcm lv thrombus pericardial effusion tamponade myxoma mass asd vsd pda pfo avsd coarctation aortic dissection marfan ebstein eisenmenger carcinoid prosthetic valve plax psax a4c a2c a5c subcostal ivc suprasternal parasternal apical',
    tips: ['Start with the normal echo, then compare a pathology', 'Drag the probe to scan · drag elsewhere to rotate', '🔒 pathologies are Pro'],
  },
  {
    id: 'inguinal', pro: true, paid: true, name: 'Inguinal Canal 3D', subj: 'Anatomy · Surgery', thumb: 'inguinal', img: require('../../images/models/inguinal.png'), imgBg: '#eef1f8', live: true,
    desc: 'Rotate, peel the layers and watch indirect, direct and femoral hernias form, including the laparoscopic view.',
    feat: ['3D', 'Hernias', 'Dissection'],
    keys: 'inguinal canal hernia indirect direct femoral hesselbach triangle deep ring superficial ring spermatic cord anatomy surgery 3d laparoscopic tep tapp conjoint tendon external oblique cremaster',
    tips: ['Drag to rotate, pinch to zoom, tap to name a part', 'Use Dissect to peel off layers', 'Pick a hernia and drag the size slider'],
  },
  {
    id: 'liver-usg', part: true, name: 'Liver USG Simulator', subj: 'Radiology · Surgery', thumb: 'liverusg', img: require('../../images/models/liver-usg.png'), imgBg: '#0d1117', live: true,
    desc: 'Move a virtual probe over the abdomen and read live liver ultrasound images, normal anatomy to common pathology.',
    feat: ['Interactive', 'Ultrasound', 'Pathology'],
    keys: 'liver usg ultrasound ultrasonography sonography probe abdomen hepatic gallbladder portal vein fatty liver cirrhosis abscess cyst hemangioma hcc metastasis radiology surgery',
    tips: ['Drag the probe across the abdomen', 'Change the condition to compare findings', 'Tap structures to name them'],
  },
  {
    id: 'abg', part: true, name: 'ABG Lab', subj: 'Medicine · Respiratory', thumb: 'abg', img: require('../../images/models/abg.png'), imgBg: '#eef1f8', live: true,
    desc: 'Enter pH, pCO₂ and HCO₃ and get a stepwise interpretation — primary disorder, compensation and the anion gap.',
    feat: ['Interactive', 'Acid–base', 'Compensation'],
    keys: 'abg arterial blood gas acid base ph pco2 paco2 hco3 bicarbonate base excess anion gap delta ratio respiratory metabolic acidosis alkalosis compensation henderson hasselbalch winters expected mixed disorder oxygenation pao2 fio2',
    tips: ['Type in the pH, pCO₂ and HCO₃ values', 'Read the step‑by‑step working, not just the verdict', 'Check whether compensation is appropriate'],
  },
  { id: 'lung', part: true, name: 'Lung Sounds Lab', subj: 'Medicine · Respiratory', thumb: 'lung', img: require('../../images/models/lung.png'), imgBg: '#0e1a1a', live: true, desc: 'Crackles, wheeze, stridor, bronchial breathing and pleural rub on a tap‑to‑listen chest.', feat: ['Sound'], keys: 'lung breath sounds crackles wheeze stridor respiratory chest bronchial pleural rub auscultation' },
  { id: 'fetal', name: 'Fetal Circulation', subj: 'Physiology · OBGY', thumb: 'fetal', live: false, desc: 'Follow blood through the foramen ovale and ductus arteriosus, and watch what changes at birth.', feat: ['Animation'], keys: 'fetal circulation foramen ovale ductus arteriosus obgy paediatrics' },
  { id: 'ctg', name: 'CTG Lab', subj: 'OBGY', thumb: 'ctg', live: false, desc: 'Accelerations and early, late and variable decelerations with fetal heart sounds.', feat: ['Sound', 'Quiz'], keys: 'ctg cardiotocography fetal heart rate deceleration obgy labour' },
  { id: 'eye', name: 'Visual Pathway', subj: 'Anatomy · Ophthalmology', thumb: 'eye', live: false, desc: 'Tap a lesion anywhere along the pathway and see the field defect it causes.', feat: ['Interactive'], keys: 'visual pathway field defect hemianopia optic chiasma ophthalmology neuro' },
  { id: 'nerve', name: 'Brachial Plexus', subj: 'Anatomy', thumb: 'nerve', live: false, desc: 'Injure any root, trunk or nerve and see the deficit: Erb, Klumpke, wrist drop, claw hand.', feat: ['Interactive'], keys: 'brachial plexus erb klumpke wrist drop claw hand nerve injury anatomy upper limb' },
];

export const FILTERS = ['All', 'Physiology', 'Medicine', 'Anatomy', 'Coming soon'];

export const PRICE = {
  month: { p: 99, label: 'monthly', per: '/ month', was: '', mo: 'Billed every month' },
  half: { p: 399, label: '6 months', per: '/ 6 months', was: '₹594', mo: 'About ₹67 per month' },
  year: { p: 699, label: 'yearly', per: '/ year', was: '₹1,188', mo: '' },
};

// Display-only mirror of the server's coupons (Aarambh-Backend/src/constants/
// coupons.js). `off` is the flat ₹ discount; `plans` are the PRICE keys it works
// on. The actual charged amount is always recomputed by the backend — this is
// only so the pay sheet can show the discount before the user pays.
export const COUPONS = {
  NEWYEAR2027: { off: 200, plans: ['year'], label: '₹200 off' },
};

export const FREE_FEATURES = [
  { ok: true, text: 'Cardiac Cycle Lab and Heart Murmur Lab' },
  { ok: true, text: 'ECG Lab: normal and sinus rhythms, STEMI, NSTEMI and pericarditis' },
  { ok: true, text: 'Diagnose the Patient: 2 free cases in every subject' },
  { ok: true, text: 'Liver USG: normal liver, gallstones and acute cholecystitis' },
  { ok: true, text: 'EchoLab: normal echo and three aortic pathologies' },
  { ok: true, text: 'JVP Lab: four conditions and the 10-question quiz' },
  { ok: true, text: 'Quizzes inside free models' },
  { ok: true, text: 'Light and dark mode, slow‑motion controls' },
  { ok: true, text: 'Progress saved on this device' },
  { ok: false, text: 'ECG arrhythmias, blocks and electrolytes; all 250 cases; all liver USG patients; Inguinal Canal 3D; new models' },
  { ok: false, text: 'Mock tests and spaced revision' },
];

export const PRO_FEATURES = [
  { bold: 'All models', text: ', including all 26 ECG conditions, all 250 Diagnose the Patient cases, every Liver USG patient and Inguinal Canal 3D' },
  { text: 'Every new model as soon as it launches' },
  { text: 'All conditions, quizzes and explanations' },
  { text: 'Mock tests and spaced revision', soon: true },
  { text: 'Progress synced across phone and laptop' },
  { text: 'Request the next model you want built' },
];

export const FAQS = [
  ['Is Aarambh really free to start?', 'Yes! You can get started with Aarambh without paying anything. Explore the available free features and upgrade if you want access to additional features.'],
  ['Can I cancel my Pro subscription anytime?', 'You can stop using Pro anytime. A refund is given only if your Pro subscription is not working, and only within 7 days of purchase. We do not offer refunds if you simply change your mind or no longer want Pro. See our Cancellation and Refund Policy for details.'],
  ['Which payment methods will you accept?', 'We support secure online payments through the payment options available at checkout. Available methods may include UPI, debit cards, credit cards and net banking.'],
  ['Is there a student or group discount?', 'Currently, we do not offer student or group discounts. All subscriptions are available at the prices listed on our Pricing page.'],
];

export const STEPS = [
  { n: 1, color: 'sun', title: 'See it', text: 'Valves open, blood flows, impulses travel and layers peel away, all moving in real time and in slow motion.' },
  { n: 2, color: '#ff4f6d', title: 'Hear it', text: 'Heart sounds, murmurs and monitor beeps play in sync with what you see. Use headphones for the best experience.' },
  { n: 3, color: 'indigo', title: 'Test it', text: 'Exam‑style questions with instant explanations, and a button that takes you straight to the answer in the model.' },
];

export const WHY = [
  ['Made for phones', 'Big buttons, slow‑motion controls and layouts that fit one hand.'],
  ['No sign‑up', 'Open a model and start. Your progress is saved on your device.'],
  ['Exam focused', 'Clinical pearls, criteria and mnemonics for NEET PG and INI‑CET.'],
  ['Light and dark', 'Comfortable for late‑night revision. Tap the theme button anytime.'],
];

export function filterModels(filter, query) {
  const q = query.trim().toLowerCase();
  return MODELS.filter((m) => {
    if (filter === 'Coming soon' && m.live) return false;
    if (filter !== 'All' && filter !== 'Coming soon' && !m.subj.includes(filter)) return false;
    if (!q) return true;
    const hay = `${m.name} ${m.subj} ${m.desc} ${m.keys}`.toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  });
}

export const getModel = (id) => MODELS.find((m) => m.live && m.id === id);
