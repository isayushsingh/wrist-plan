// Maps dataset exercises to movements. A movement listed in RENDERED has a 3D animation in
// tools/render3d/render.html (EX[key]); other keys fall back to the original raster animation.
// Keys here must match the EX keys there.

export const MOTIONS = {
  bench: 'Bench press', 'bench-incline': 'Incline press', 'smith-incline': 'Smith incline press', 'smith-decline': 'Smith decline press', chestpress: 'Machine chest press',
  ohp: 'Shoulder press', arnold: 'Arnold press', lateral: 'Lateral raise', frontraise: 'Front raise',
  fly: 'Chest fly', crossover: 'Cable crossover', 'crossover-up': 'Low-to-high crossover',
  pushdown: 'Triceps pushdown', ohext: 'Overhead triceps extension', 'ohext-db': 'Dumbbell overhead extension', kickback: 'Triceps kickback', skull: 'Skull crusher',
  curl: 'Biceps curl', wristcurl: 'Wrist curl', 'row-kneel': 'Half-kneeling cable row', 'curl-cable': 'Cable curl', 'curl-reverse': 'Reverse curl', 'curl-hammer': 'Hammer curl', preacher: 'Preacher curl',
  legext: 'Leg extension', legcurl: 'Leg curl', legpress: 'Leg press',
  calfseated: 'Seated calf raise', calfstand: 'Standing calf raise',
  pulldown: 'Lat pulldown', pullup: 'Pull-up (assisted)', cablerow: 'Seated cable row', row: 'Bent-over row (dumbbells)',
  'row-bb': 'Bent-over row (barbell)', 'row-1arm': 'One-arm dumbbell row', 'row-chest': 'Chest-supported row',
  'straight-arm-pulldown': 'Straight-arm pulldown', 'reverse-fly': 'Reverse pec deck', pecdeck: 'Pec deck', 'curl-incline': 'Incline dumbbell curl',
  facepull: 'Rear-delt row', 'face-pull': 'Face pull', shrug: 'Shrug (dumbbells)', 'shrug-bb': 'Shrug (barbell)',
  'shrug-smith': 'Shrug (Smith machine)', 'upright-row': 'Upright row',
  rdl: 'Romanian deadlift (dumbbells)', 'rdl-bb': 'Romanian deadlift (barbell)', deadlift: 'Deadlift', squat: 'Squat (barbell)',
  'squat-smith': 'Squat (Smith machine)', 'squat-front': 'Squat', 'legcurl-seated': 'Seated leg curl',
  adduction: 'Hip adduction machine', abduction: 'Hip abduction machine',
  lunge: 'Lunge', bridge: 'Glute bridge',
  hangraise: 'Hanging leg raise', crunch: 'Crunch', deadbug: 'Dead bug', twist: 'Russian twist',
  plank: 'Plank', 'side-plank': 'Side plank', pallof: 'Pallof press', 'reverse-crunch': 'Reverse crunch', 'cable-crunch': 'Cable crunch', woodchop: 'Cable woodchop',
  pushup: 'Push-up', dip: 'Dip',
};

// first match wins: [regex on the cleaned exercise name, motion key or fn(name, equipment) → key]
const RULES = [
  // cardio, stretches and explosive lifts have no fitting movement: they keep the original animation
  [/(?<!out)stretch|mobility|foam|\broll(er|ing)?\b|\bjump|\brun\b|\brunning\b|sprint|\bbike\b|cycl|\bwalk(?!ing lunge)|\bskip|burpee|\bjacks?\b|climber|\bswing|\bclean\b|snatch|\bthrow|\bslam|windmill/, null],
  [/seated hip adduction|adductor|hip adduction machine|lever.*adduction/, 'adduction'],
  [/seated hip abduction|abductor|hip abduction machine|lever.*abduction/, 'abduction'],
  [/abduction|adduction/, null],
  [/pallof/, 'pallof'],
  [/wood ?chop/, 'woodchop'],
  [/side plank/, 'side-plank'],
  [/reverse crunch/, 'reverse-crunch'],
  [/cable (kneeling )?crunch|kneeling cable crunch|rope crunch/, 'cable-crunch'],
  [/leg press|sled .*press|hack squat/, 'legpress'],
  [/leg extension/, 'legext'],
  [/seated leg curl|seated hamstring curl/, 'legcurl-seated'],
  [/leg curl|hamstring curl/, 'legcurl'],
  [/calf|heel raise/, (n) => (/seated/.test(n) ? 'calfseated' : 'calfstand')],
  [/romanian|stiff[- ]?leg|straight leg deadlift|good morning|single leg deadlift/, (n, eq) => (eq === 'bb' ? 'rdl-bb' : 'rdl')],
  [/deadlift|rack pull/, 'deadlift'],
  [/hip thrust|bridge|hip raise|hip lift|pelvic tilt|hip extension/, 'bridge'],
  [/lunge|split squat|step[- ]?up/, 'lunge'],
  [/smith.*squat/, 'squat-smith'],
  [/squat/, (n, eq) => (eq === 'bb' ? 'squat' : 'squat-front')],
  [/straight[- ]arm.*pull ?-?down/, 'straight-arm-pulldown'],
  [/pulldown|pull-down|pull down/, 'pulldown'],
  [/pull[- ]?up|chin[- ]?up|muscle up/, 'pullup'],
  [/face pull/, 'face-pull'],
  [/reverse fly|rear delt fly|reverse pec|pec deck rear/, 'reverse-fly'],
  [/pec deck|lever seated fly|chest fly machine/, 'pecdeck'],
  [/rear delt|rear lateral/, 'facepull'],
  [/upright row/, 'upright-row'],
  [/(half[- ])?kneeling.*(one|single)[- ]arm.*row|(one|single)[- ]arm.*row.*kneeling/, 'row-kneel'],
  [/one arm.*row|single arm.*row/, (n, eq) => (eq === 'cable' ? 'cablerow' : 'row-1arm')],
  [/chest[- ]supported|incline.*row|prone.*row/, 'row-chest'],
  [/(seated|cable|machine|lever|low).*row|row.*(seated|cable|machine)/, 'cablerow'],
  [/row/, (n, eq) => (eq === 'bb' ? 'row-bb' : 'row')],
  [/smith.*shrug|shrug.*smith/, 'shrug-smith'],
  [/shrug/, (n, eq) => (eq === 'bb' ? 'shrug-bb' : 'shrug')],
  [/skull|lying.*(triceps|tricep) extension|lying extension/, 'skull'],
  [/push ?down|press ?down/, 'pushdown'],
  [/kickback|kick back/, 'kickback'],
  [/^dumbbells? (seated |standing )?triceps extension|dumbbell.*(behind[- ]the[- ]head|overhead).*extension/, 'ohext-db'],
  [/overhead.*(triceps|extension)|triceps extension|tricep extension|french press/, 'ohext'],
  [/preacher|spider curl|concentration curl/, 'preacher'],
  [/wrist curl|wrist roller/, 'wristcurl'],
  [/hammer curl/, 'curl-hammer'],
  [/reverse curl|reverse grip curl/, 'curl-reverse'],
  [/^cable (standing )?(biceps )?curl$|^cable curl/, 'curl-cable'],
  [/incline.*curl/, (n) => (/prone/.test(n) ? 'curl' : 'curl-incline')],
  [/curl/, 'curl'],
  [/lateral raise|side raise|lateral delt/, 'lateral'],
  [/front raise/, 'frontraise'],
  [/arnold/, 'arnold'],
  [/shoulder press|military press|overhead press|push press|landmine press/, 'ohp'],
  [/low to high|low-to-high|upper chest crossover|low cable fly|incline.*cable fly/, 'crossover-up'],
  [/crossover|cable fly|cable chest fly|pec deck|chest fly machine|standing fly/, 'crossover'],
  [/fly|flye/, 'fly'],
  [/smith.*incline.*(bench )?press/, 'smith-incline'],
  [/smith.*decline.*(bench )?press/, 'smith-decline'],
  [/incline.*press/, 'bench-incline'],
  [/(lever|machine).*chest press|chest press/, 'chestpress'],
  [/bench press|floor press|decline.*press|close[- ]grip press|chest press/, 'bench'],
  [/push[- ]?up|press[- ]?up/, 'pushup'],
  [/dip/, 'dip'],
  [/hanging.*(leg|knee) raise|captains chair|toes to bar/, 'hangraise'],
  [/dead bug|bird dog|lying leg raise|leg raise|flutter|scissor/, 'deadbug'],
  [/twist|woodchop|wood chop|russian/, 'twist'],
  [/crunch|sit[- ]?up|jackknife|v[- ]up|pull[- ]in|knee tuck/, 'crunch'],
  [/plank|hollow|hold/, 'plank'],
  [/\bpress\b/, 'ohp'],
];

function equipmentKey(eq) {
  eq = (eq || '').toLowerCase();
  if (/barbell|smith|trap bar/.test(eq)) return 'bb';
  if (/dumbbell/.test(eq)) return 'db';
  if (/kettlebell/.test(eq)) return 'kb';
  if (/cable|rope|band/.test(eq)) return 'cable';
  if (/machine|lever|sled|assisted/.test(eq)) return 'machine';
  return 'bw';
}

// movements with a 3D render (EX in tools/render3d/render.html)
export const RENDERED = new Set(['bench', 'bench-incline', 'smith-incline', 'smith-decline', 'chestpress', 'ohp', 'arnold', 'lateral', 'frontraise', 'fly',
  'crossover-up', 'crossover', 'dip', 'kickback', 'pecdeck', 'ohext-db', 'curl-cable', 'curl-reverse', 'wristcurl', 'row-kneel', 'pushdown', 'ohext', 'skull', 'curl', 'curl-hammer', 'preacher', 'legext', 'legcurl', 'legpress',
  'calfseated', 'pulldown', 'cablerow', 'row', 'row-bb', 'row-1arm', 'row-chest', 'pullup', 'straight-arm-pulldown', 'reverse-fly',
  'curl-incline', 'deadlift', 'squat-smith', 'legcurl-seated', 'adduction', 'abduction', 'calfstand', 'rdl-bb', 'facepull', 'face-pull', 'shrug', 'shrug-bb', 'shrug-smith', 'upright-row', 'rdl', 'squat', 'lunge', 'bridge', 'hangraise', 'deadbug',
  'pushup', 'twist', 'plank', 'side-plank', 'pallof', 'reverse-crunch', 'cable-crunch', 'woodchop']);

export function motionFor(name, equipment) {
  const n = name.toLowerCase(), eq = equipmentKey(equipment);
  for (const [re, m] of RULES) if (re.test(n)) return typeof m === 'function' ? m(n, eq) : m;
  return null;
}

// dataset muscle names → the figure's muscle groups
const MUSCLE = {
  pectorals: 'chest', chest: 'chest', 'upper chest': 'chest', 'serratus anterior': 'chest',
  delts: 'delts', shoulders: 'delts', deltoids: 'delts', 'rear deltoids': 'delts', 'rotator cuff': 'delts',
  triceps: 'triceps', biceps: 'biceps', brachialis: 'biceps',
  forearms: 'forearms', wrists: 'forearms', 'wrist flexors': 'forearms', 'wrist extensors': 'forearms', 'grip muscles': 'forearms', hands: 'forearms',
  lats: 'lats', 'latissimus dorsi': 'lats', back: 'lats',
  'upper back': 'traps', traps: 'traps', trapezius: 'traps', rhomboids: 'traps', 'levator scapulae': 'traps', sternocleidomastoid: 'traps',
  spine: 'lowerback', 'lower back': 'lowerback',
  abs: 'abs', core: 'abs', obliques: 'abs', abdominals: 'abs', 'lower abs': 'abs',
  glutes: 'glutes', abductors: 'glutes',
  quads: 'quads', quadriceps: 'quads', 'hip flexors': 'quads', adductors: 'quads', 'inner thighs': 'quads', groin: 'quads',
  hamstrings: 'hamstrings',
  calves: 'calves', soleus: 'calves',
};

export function musclesFor(e) {
  const p = [...new Set([e.target].map((m) => MUSCLE[(m || '').toLowerCase()]).filter(Boolean))];
  const s = [...new Set((e.secondary_muscles || []).map((m) => MUSCLE[(m || '').toLowerCase()]).filter((m) => m && !p.includes(m)))].slice(0, 3);
  return { p, s };
}

export function motionInfo(e) {
  return { m: motionFor(e.name, e.equipment), eq: equipmentKey(e.equipment), ...musclesFor(e) };
}
