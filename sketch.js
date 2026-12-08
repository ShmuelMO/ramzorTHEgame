// =====================================================================
//  רמזור הזמנת ציוד – אפליקציית מלאי ומשחק נקודות (p5.js)
//  קורס אלגוריתמיקה ואיסוף נתונים
//
//  איך מריצים: מדביקים את כל הקובץ הזה ב-sketch.js בעורך של p5
//  (editor.p5js.org) ולוחצים ▶. אין צורך לשנות את index.html.
//
//  מסך הניהול (מלאי, נתונים נסתרים ודיאגרמות, QR ושליחת קישור, ייצוא לאקסל):
//  לוחצים 5 פעמים על הרמזור הקטן בראש המסך, ומקלידים את הקוד ADMIN_PIN.
//
//  הרקע, הנייר המגורען ומשיחות הצבע נוצרים בקוד (makeTextures), בלי קבצי תמונה.
// =====================================================================

// ---------- הגדרות שאפשר לשנות ----------

// כתובת ה-Web App של Google Apps Script (ראו קובץ ההוראות).
// כל עוד היא ריקה, הנתונים נשמרים רק בטלפון/במחשב הנוכחי.
const SHEETS_URL = 'https://script.google.com/macros/s/AKfycbxrht29cOzy-BUiHscM9h-0RgBrzjdn93gaL4C1MgFAC1T3taHSbYyCNoDI8lQmhAar/exec';

const ADMIN_PIN = '1234';      // קוד הכניסה למסך הניהול – כדאי לשנות
const DEFAULT_SETS = 10;       // כמה סטים של 36 גוונים יש במלאי
// שיטת הניקוד – ברירת המחדל. במסך הניהול (לשונית "ניקוד") אפשר לשנות נקודות, להפעיל ולכבות,
// ולהוסיף פרמטרים מהרשימה. cap = מקסימום פעמים ביום (0 = בלי הגבלה), every = כל כמה פעולות
const RULES = {
  missing:  { name: 'סימון "חסר"',             when: 'לחיצה על הכפתור הירוק ברמזור',              points: 2,  cap: 3 },
  half:     { name: 'סימון "חצי"',             when: 'לחיצה על הכפתור הכתום',                      points: 5,  cap: 0 },
  loan:     { name: 'השאלה',                   when: 'לחיצה על הכפתור האדום ורישום אצל מי',        points: 3,  cap: 0 },
  daily:    { name: 'כניסה יומית',             when: 'הכניסה הראשונה בכל יום',                      points: 5,  cap: 1 },
  upload:   { name: 'ציור לקיר',               when: 'העלאת ציור מדף הטסטים לקיר הציורים',         points: 5,  cap: 3 },
  pencil:   { name: 'ציור בעיפרון צבעוני',      when: 'קווים בעיפרון בדף הטסטים',                   points: 2,  cap: 10, every: 10 },
  brush:    { name: 'ציור במכחול צבעי מים',     when: 'משיכות מכחול בדף הטסטים',                     points: 2,  cap: 10, every: 10 },
  water:    { name: 'מים על עיפרון',            when: 'מכחול מים שממיס קו עיפרון',                   points: 3,  cap: 5 },
  newColor: { name: 'גוון חדש',                when: 'פעם ראשונה שמציירים בגוון מסוים',            points: 1,  cap: 10 },
  mix:      { name: 'ערבוב גוונים',             when: 'משיכות בכלי הערבוב',                          points: 2,  cap: 5,  every: 10 },
  splatter: { name: 'נתזים',                   when: 'נתזים בדף הטסטים',                            points: 1,  cap: 5,  every: 5 },
  allTools: { name: 'כל הכלים',                when: 'עיפרון, מכחול צבעי מים ומכחול מים באותו יום', points: 5,  cap: 1 },
  photo:    { name: 'תמונת פרופיל',             when: 'העלאת תמונה לפרופיל (פעם אחת)',               points: 5,  cap: 1 },
  streak:   { name: 'רצף כניסות',               when: 'כניסה 3 ימים ברצף',                            points: 10, cap: 1 },
};
// הפרמטרים שפעילים מההתחלה. השאר מחכים ב"הוספת פרמטר"
const DEFAULT_RULES = ['missing', 'half', 'loan', 'daily', 'upload', 'pencil', 'brush', 'water', 'newColor'];
const REPEAT_BLOCK_MIN = 30;
const LOAN_DAYS = 7;           // אחרי כמה ימים השאלה פתוחה נחשבת באיחור   // סימון זהה תוך כמה דקות לא מקבל נקודות

// ---------- 120 העפרונות: Faber-Castell Albrecht Dürer (צבעי מים) ----------
// [קוד, שם בעברית, שם באנגלית, צבע, עמידות לאור (1-3 כוכבים)]
const PENCILS = [
  [101, "לבן", "white", "#ffffff", 3],
  [103, "שנהב", "ivory", "#fff5de", 3],
  [102, "קרם", "cream", "#fff2bc", 2],
  [104, "צהוב בהיר שקוף", "light yellow glaze", "#f9ed66", 3],
  [205, "צהוב קדמיום לימוני", "cadmium yellow lemon", "#f1e858", 3],
  [105, "צהוב קדמיום בהיר", "light cadmium yellow", "#ffe62e", 3],
  [106, "צהוב כרום בהיר", "light chrome yellow", "#ffdf38", 2],
  [107, "צהוב קדמיום", "cadmium yellow", "#ffd618", 2],
  [108, "צהוב קדמיום כהה", "dark cadmium yellow", "#fdc400", 3],
  [109, "צהוב כרום כהה", "dark chrome yellow", "#f7a820", 2],
  [111, "כתום קדמיום", "cadmium orange", "#f28c10", 3],
  [113, "כתום שקוף", "orange glaze", "#ef7c28", 1],
  [115, "כתום קדמיום כהה", "dark cadmium orange", "#ee7326", 2],
  [117, "אדום קדמיום בהיר", "light cadmium red", "#e94a39", 3],
  [118, "אדום שני", "scarlet red", "#e2423b", 2],
  [121, "אדום גרניום חיוור", "pale geranium lake", "#e83946", 2],
  [219, "אדום שני עמוק", "deep scarlet red", "#e33e57", 2],
  [126, "קרמין קבוע", "permanent carmine", "#d52842", 2],
  [223, "אדום עמוק", "deep red", "#de2537", 2],
  [217, "אדום קדמיום בינוני", "middle cadmium red", "#be4149", 2],
  [225, "אדום כהה", "dark red", "#aa2e4f", 2],
  [142, "אדום פואה", "madder", "#cd3756", 2],
  [226, "ארגמן אליזרין", "alizarin crimson", "#db2855", 2],
  [127, "ורוד קרמין", "pink carmine", "#e3496e", 2],
  [124, "קרמין ורדרד", "rose carmine", "#e4546c", 2],
  [128, "ורוד סגלגל בהיר", "light purple pink", "#ec6896", 2],
  [123, "פוקסיה", "fuchsia", "#e9427f", 2],
  [133, "מג'נטה", "magenta", "#9b516a", 2],
  [119, "מג'נטה בהירה", "light magenta", "#dc8ab9", 1],
  [129, "ורוד פואה", "pink madder lake", "#f089b2", 2],
  [125, "ורוד סגלגל בינוני", "middle purple pink", "#c73983", 2],
  [134, "ארגמן", "crimson", "#a84693", 2],
  [160, "סגול מנגן", "manganese violet", "#a266a7", 1],
  [138, "סגול", "violet", "#9269ab", 2],
  [136, "סגול ארגמני", "purple violet", "#79549a", 2],
  [137, "סגול כחלחל", "blue violet", "#5e4b96", 2],
  [249, "סגול חלמית", "mauve", "#65519a", 2],
  [141, "כחול דלפט", "Delft blue", "#4b4594", 3],
  [157, "אינדיגו כהה", "dark indigo", "#454f5f", 3],
  [247, "כחול אינדנטרן", "indanthrene blue", "#475a96", 3],
  [151, "כחול הליו אדמדם", "helioblue reddish", "#226bb3", 3],
  [143, "כחול קובלט", "cobalt blue", "#0062ad", 3],
  [120, "אולטרמרין", "ultramarine", "#5469af", 2],
  [140, "אולטרמרין בהיר", "light ultramarine", "#6f9ed4", 3],
  [146, "תכלת שמיים", "sky blue", "#95b8e2", 3],
  [144, "כחול קובלט ירקרק", "cobalt blue greenish", "#1d65af", 3],
  [110, "כחול פתאלו", "phthalo blue", "#0079bf", 3],
  [152, "כחול פתאלו בינוני", "middle phthalo blue", "#3f9cd7", 3],
  [145, "כחול פתאלו בהיר", "light phthalo blue", "#52ade1", 2],
  [149, "טורקיז כחלחל", "bluish turquoise", "#0073a2", 3],
  [246, "כחול פרוסי", "Prussian blue", "#136396", 3],
  [155, "טורקיז הליו", "helio turquoise", "#007e93", 3],
  [153, "טורקיז קובלט", "cobalt turquoise", "#007fa3", 3],
  [154, "טורקיז קובלט בהיר", "light cobalt turquoise", "#79cadc", 1],
  [156, "ירוק קובלט", "cobalt green", "#00b2bb", 3],
  [158, "ירוק קובלט עמוק", "deep cobalt green", "#09675c", 3],
  [159, "ירוק הוקר", "Hooker's green", "#007662", 3],
  [264, "ירוק פתאלו כהה", "dark phthalo green", "#008b71", 2],
  [276, "ירוק תחמוצת כרום עז", "chrome oxide green fiery", "#008f78", 3],
  [161, "ירוק פתאלו", "phthalo green", "#00a387", 3],
  [163, "ירוק אמרלד", "emerald green", "#00a467", 3],
  [162, "ירוק פתאלו בהיר", "light phthalo green", "#44b386", 2],
  [171, "ירוק בהיר", "light green", "#accf7d", 3],
  [166, "ירוק דשא", "grass green", "#7fbc4f", 3],
  [112, "ירוק עלה", "leaf green", "#4faf4d", 3],
  [266, "ירוק קבוע", "permanent green", "#2e873c", 3],
  [167, "ירוק זית קבוע", "permanent green olive", "#527b4a", 3],
  [267, "ירוק אורן", "pine green", "#386049", 3],
  [278, "ירוק תחמוצת כרום", "chrome oxide green", "#53654c", 3],
  [165, "ירוק ערער", "juniper green", "#4a6c4c", 3],
  [173, "ירוק זית צהבהב", "olive green yellowish", "#656345", 2],
  [268, "ירוק זהוב", "green gold", "#d09a2f", 3],
  [170, "ירוק מאי", "May green", "#aabb48", 2],
  [168, "ירוק אדמה צהבהב", "earth green yellowish", "#8ea64c", 2],
  [174, "ירוק כרום אטום", "chromium green opaque", "#6f774e", 3],
  [172, "ירוק אדמה", "earth green", "#7d9170", 2],
  [169, "קפוט מורטואום", "caput mortuum", "#a3605a", 3],
  [263, "קפוט מורטואום סגול", "caput mortuum violet", "#8b5253", 3],
  [193, "קרמין שרוף", "burnt carmine", "#b05265", 1],
  [194, "סגול אדמדם", "red violet", "#90496d", 1],
  [135, "סגול אדמדם בהיר", "light red violet", "#b1649d", 1],
  [130, "סלמון", "salmon", "#f39b96", 1],
  [131, "אלמוג", "coral", "#f4a09f", 3],
  [132, "אדום בז'", "beige red", "#fac7a7", 3],
  [189, "קינמון", "cinnamon", "#e7af98", 2],
  [191, "אדום פומפיי", "Pompeian red", "#e67c84", 2],
  [192, "אדום הודי", "India red", "#994849", 2],
  [190, "אדום ונציאני", "Venetian red", "#de7d75", 2],
  [188, "סנגווין", "sanguine", "#d87050", 3],
  [187, "אוכרה שרופה", "burnt ochre", "#db995d", 2],
  [186, "טרקוטה", "terracotta", "#ea8d52", 2],
  [183, "אוכרה צהובה בהירה", "light yellow ochre", "#f3c058", 2],
  [185, "צהוב נאפולי", "Naples yellow", "#fbd451", 2],
  [184, "אוכרה נאפולי כהה", "dark Naples ochre", "#f6c653", 2],
  [182, "אוכרה חומה", "brown ochre", "#cb985b", 2],
  [180, "אומבר טבעי", "raw umber", "#a47a49", 2],
  [179, "ביסטר", "bistre", "#87684f", 2],
  [176, "חום ון דייק", "Van-Dyck-brown", "#755c54", 2],
  [178, "נוגט", "nougat", "#9e8570", 3],
  [280, "אומבר שרוף", "burnt umber", "#725b47", 3],
  [283, "סיינה שרופה", "burnt siena", "#935f47", 3],
  [177, "חום אגוז", "walnut brown", "#67544a", 3],
  [175, "ספיה כהה", "dark sepia", "#504e4b", 3],
  [275, "אפור חם 6", "warm grey VI", "#615b5b", 3],
  [274, "אפור חם 5", "warm grey V", "#6d6665", 3],
  [273, "אפור חם 4", "warm grey IV", "#868586", 3],
  [272, "אפור חם 3", "warm grey III", "#b2ada6", 3],
  [271, "אפור חם 2", "warm grey II", "#d0c9c6", 3],
  [270, "אפור חם 1", "warm grey I", "#e1d8d5", 3],
  [230, "אפור קר 1", "cold grey I", "#d4d9e0", 3],
  [231, "אפור קר 2", "cold grey II", "#c9ccd3", 3],
  [232, "אפור קר 3", "cold grey III", "#b8b9bf", 3],
  [233, "אפור קר 4", "cold grey IV", "#989c9e", 3],
  [234, "אפור קר 5", "cold grey V", "#78787c", 3],
  [235, "אפור קר 6", "cold grey VI", "#605d5c", 3],
  [181, "אפור פיין", "Payne's grey", "#505359", 3],
  [199, "שחור", "black", "#080808", 3],
  [251, "כסף", "silver", "#c0c0c0", 3],
  [250, "זהב", "gold", "#c9a643", 3],
  [252, "נחושת", "copper", "#b87333", 3]
];

// 36 הגוונים של הסט הרשמי "Albrecht Dürer 36" (לפי טבלת הצבעים של פאבר-קסטל)
const SET36 = [101, 102, 104, 107, 109, 110, 111, 112, 115, 120, 121, 124, 125, 133, 140, 151, 153, 156, 157, 163, 168, 171, 177, 180, 184, 187, 190, 191, 199, 217, 219, 225, 249, 264, 271, 274];

// ---------- מבנה הנתונים ----------

const STATUS = {
  missing: { he: 'חסר – צריך להזמין', short: 'חסר', cls: 'g', color: '#1fae5b' },
  half:    { he: 'נגמר עד חצי – 50% ומטה', short: 'חצי', cls: 'o', color: '#f28c10' },
  loan:    { he: 'בהשאלה', short: 'השאלה', cls: 'r', color: '#e23b3b' },
};
const LEVELS = [
  [0, 'מתחילה'], [30, 'מסמנת'], [80, 'שומרת מלאי'], [150, 'מנהלת מחסן'], [300, 'אלופת הרמזור'],
];
const LS = { avatars: 'ramzor_avatars', photo: 'ramzor_photo_done', caps: 'ramzor_caps', colors: 'ramzor_colors_used', days: 'ramzor_days', gallery: 'ramzor_gallery', user: 'ramzor_user', store: 'ramzor_store', pts: 'ramzor_pts', music: 'ramzor_music', url: 'ramzor_sheets_url', lastDay: 'ramzor_last_day', recent: 'ramzor_recent', sort: 'ramzor_sort' };

let user = null;           // { name, role, course }
let store = null;          // { stock, config, events }
let particles = [];
let floaters = [];
let ui = {};
let showAll = false;
let sortBy = 'num';        // num | color
let searchText = '';
let adminTab = 'stock';
let adminEvents = [];
let logoTaps = [];
let board = [];            // טבלת המובילות
let session = null;        // { sid, start }
let tex = {};              // טקסטורות שנוצרו בקוד: נייר, משיחות, רקע
let gallery = null;        // ציורים מהגיליון (null = עוד לא נטען)
let sheetInk = false;      // האם יש משהו מצויר בדף הטסטים
let sheetCodes = new Set(); // באילו גוונים ציירו בדף הנוכחי
let brushSize = 1, waterAmt = 0.5;   // מחוונים בדף הטסטים
let mixColor = null;       // הצבע ש"טעון" בכלי הערבוב
let strokeStats = null;    // נתונים על המשיכה הנוכחית (לניקוד)
let toolCount = {};        // כמה משיכות בכל כלי בכניסה הזאת
let recentCodes = [];      // גוונים אחרונים שנבחרו

const pencilByCode = {};
PENCILS.forEach(p => { pencilByCode[p[0]] = { code: p[0], he: p[1], en: p[2], hex: p[3], stars: p[4] }; });
const isActive = code => SET36.includes(code);
const isMobile = () => matchMedia('(pointer:coarse)').matches || innerWidth < 700;

// =====================================================================
//  p5
// =====================================================================

function setup() {
  injectStyle();
  loadScript('https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js').catch(() => {});
  const c = createCanvas(windowWidth, windowHeight);
  c.id('fx');
  drawingContext.direction = 'ltr';
  textFont('Arial');
  makeTextures();               // נייר מגורען, משיחות צבע ורקע – הכול אלגוריתמי
  store = loadStore();
  sortBy = readLS(LS.sort, 'num');
  buildApp();
  const saved = readLS(LS.user, null);
  const params = new URLSearchParams(location.search);
  if (params.get('course')) ui.course.value = params.get('course');
  if (saved) {
    ui.name.value = saved.name;
    if (!params.get('course')) ui.course.value = saved.course;
    setRole(saved.role);
  }
  if (params.has('admin')) openPinModal();
  syncFromServer();
  loadGallery();
  setInterval(syncFromServer, 30000);
  setInterval(flushDraw, 60000);
  addEventListener('pagehide', () => { if (user) endSession('יציאה מהדף'); });
}

function draw() {
  clear();
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.vy += 0.25; p.x += p.vx; p.y += p.vy; p.life -= 1;
    noStroke();
    fill(p.r, p.g, p.b, map(p.life, 0, p.max, 0, 230));
    if (p.shape === 0) circle(p.x, p.y, p.size);
    else { push(); translate(p.x, p.y); rotate(p.life * 0.2); rectMode(CENTER); rect(0, 0, p.size, p.size * 0.4); pop(); }
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.y -= 1.4; f.life -= 1;
    fill(30, 30, 30, map(f.life, 0, 60, 0, 255));
    stroke(255, map(f.life, 0, 60, 0, 255)); strokeWeight(4);
    textAlign(CENTER, CENTER); textSize(26); textStyle(BOLD);
    text(f.txt, f.x, f.y);
    if (f.life <= 0) floaters.splice(i, 1);
  }
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); drawingContext.direction = 'ltr'; fitSheet(); }

function burst(x, y, hex, txt) {
  const c = hexToRgb(hex);
  for (let i = 0; i < 28; i++) {
    const a = random(TWO_PI), s = random(2, 7);
    particles.push({ x, y, vx: cos(a) * s, vy: sin(a) * s - 3, r: c[0], g: c[1], b: c[2], size: random(5, 11), life: 50, max: 50, shape: i % 2 });
  }
  if (txt) floaters.push({ x, y: y - 20, txt, life: 60 });
}

// =====================================================================
//  טקסטורות אלגוריתמיות
// =====================================================================

// עיוות מצולע: בכל צלע מוסיפים נקודת אמצע ומזיזים אותה אקראית – כך נוצר קו מתאר של כתם צבעי מים
function deform(pts, depth, amt) {
  if (depth === 0) return pts;
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const len = dist(a.x, a.y, b.x, b.y);
    const ang = atan2(b.y - a.y, b.x - a.x) + HALF_PI;
    const off = randomGaussian() * len * amt;
    out.push(a, { x: (a.x + b.x) / 2 + cos(ang) * off, y: (a.y + b.y) / 2 + sin(ang) * off });
  }
  return deform(out, depth - 1, amt * 0.85);
}
function blob(cx, cy, rx, ry, n) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = TWO_PI * i / n; pts.push({ x: cx + cos(a) * rx * random(0.85, 1.1), y: cy + sin(a) * ry * random(0.85, 1.1) }); }
  return pts;
}
// נקודות לאורך היקף של מלבן, כל step פיקסלים
function rectPts(x0, y0, x1, y1, step) {
  const pts = [];
  for (let x = x0; x < x1; x += step) pts.push({ x, y: y0 });
  for (let y = y0; y < y1; y += step) pts.push({ x: x1, y });
  for (let x = x1; x > x0; x -= step) pts.push({ x, y: y1 });
  for (let y = y1; y > y0; y -= step) pts.push({ x: x0, y });
  return pts;
}
function shape(g, pts) { g.beginShape(); pts.forEach(p => g.vertex(p.x, p.y)); g.endShape(CLOSE); }

function makeTextures() {
  // 1. נייר מגורען לצבעי מים (אריח שחוזר על עצמו)
  const N = 320, gp = createGraphics(N, N);
  gp.pixelDensity(1);
  gp.loadPixels();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const n = noise(x * 0.09, y * 0.09) * 0.45 + noise(x * 0.5, y * 0.5) * 0.25 + random() * 0.3;
    const v = 232 + n * 23;
    const i = 4 * (y * N + x);
    gp.pixels[i] = v; gp.pixels[i + 1] = v - 2; gp.pixels[i + 2] = v - 7; gp.pixels[i + 3] = 255;
  }
  gp.updatePixels();
  tex.paper = gp.elt.toDataURL('image/png');
  tex.paperImg = new Image(); tex.paperImg.src = tex.paper;
  gp.remove();

  // 2. דוגמית הגוון בכל שורה, כמו בכרטיס דוגמיות אמיתי:
  //    בצד אחד קווי עיפרון יבשים, בצד השני שטיפת צבעי מים, ובאמצע הקווים נמסים לתוך המים.
  //    אלה מסכות לבנות בלבד – הצבע עצמו נשאר הגוון המדויק של העיפרון
  tex.wash = []; tex.hatch = [];
  for (let k = 0; k < 4; k++) {
    const g = createGraphics(640, 100);
    g.pixelDensity(1);
    g.noStroke();
    const base = deform(rectPts(250, 12, 632, 88, 32), 2, 0.25);
    for (let l = 0; l < 22; l++) { g.fill(255, 30); shape(g, deform(base, 2, 0.14)); }
    for (let n = 0; n < 6; n++) {                                         // "פרחים" של מים בקצה השטיפה
      const bl = deform(blob(random(215, 300), random(22, 78), random(22, 48), random(14, 28), 8), 2, 0.3);
      for (let m = 0; m < 7; m++) { g.fill(255, 20); shape(g, deform(bl, 2, 0.15)); }
    }
    g.noFill();
    for (let l = 0; l < 6; l++) { g.stroke(255, 40); g.strokeWeight(random(1.5, 3)); shape(g, deform(base, 1, 0.08)); }
    tex.wash.push(g.elt.toDataURL('image/png'));
    g.remove();
    // קווי עיפרון אלכסוניים ומגורענים: צפופים משמאל, ונעלמים לתוך השטיפה
    const p = createGraphics(640, 100);
    p.pixelDensity(1);
    p.noStroke();
    for (let x = 4; x < 400; x += random(3, 5.5)) {
      const fade = constrain(map(x, 210, 400, 1, 0), 0, 1);
      if (random() > 0.1 + fade) continue;
      const y0 = random(6, 22), y1 = random(78, 95), slant = random(20, 30);
      for (let t = 0; t < 1; t += 0.01) {
        const px = lerp(x, x + slant, t) + random(-0.8, 0.8), py = lerp(y1, y0, t);
        const grain = noise(px * 0.4, py * 0.4);
        if (random() < (0.25 + grain * 0.65) * (0.35 + 0.65 * fade)) { p.fill(255, 150 + grain * 105); p.rect(px, py, 1.7, 1.7); }
      }
    }
    tex.hatch.push(p.elt.toDataURL('image/png'));
    p.remove();
  }
  // כתם עגול (לתמונות פרופיל ולדוגמיות קטנות) ופס מלא (לעמודות בדיאגרמות)
  const bb = createGraphics(200, 200); bb.pixelDensity(1); bb.noStroke();
  const bbase = deform(blob(100, 100, 86, 86, 10), 2, 0.12);
  for (let l = 0; l < 22; l++) { bb.fill(255, 32); shape(bb, deform(bbase, 2, 0.06)); }
  tex.blob = bb.elt.toDataURL('image/png'); bb.remove();
  const bd = createGraphics(640, 60); bd.pixelDensity(1); bd.noStroke();
  const dbase = deform(rectPts(4, 6, 636, 54, 30), 2, 0.1);
  for (let l = 0; l < 22; l++) { bd.fill(255, 32); shape(bd, deform(dbase, 2, 0.05)); }
  tex.band = bd.elt.toDataURL('image/png'); bd.remove();

  // 3. דף הציור שמאחורי האפליקציה – בהשראת הקופסה של 120 העפרונות:
  //    נייר שמנת, שטיפות צבעי מים בכחול-טורקיז עם נגיעות צהוב, וקווי עיפרון מהירים
  const W = 1200, H = 1600, bg = createGraphics(W, H);
  bg.pixelDensity(1);
  bg.background(246, 241, 226);
  bg.noStroke();
  bg.blendMode(MULTIPLY);
  const blues = [110, 151, 153, 156, 140, 120, 149, 246].map(c => hexToRgb(pencilByCode[c].hex));
  const warm = [104, 107, 109, 171].map(c => hexToRgb(pencilByCode[c].hex));
  // שלושה "מוקדים" של ציור, כמו סקיצה שמתפזרת על הדף
  const hubs = [[W * 0.7, H * 0.18], [W * 0.25, H * 0.5], [W * 0.72, H * 0.82]];
  hubs.forEach(([hx, hy], k) => {
    for (let b = 0; b < 5; b++) {                    // שטיפות צבע
      const c = random() < 0.78 ? random(blues) : random(warm);
      const base = deform(blob(hx + random(-260, 260), hy + random(-200, 200), random(90, 230), random(60, 170), 9), 3, 0.4);
      for (let l = 0; l < 26; l++) { bg.fill(c[0], c[1], c[2], 6); shape(bg, deform(base, 3, 0.2)); }
    }
    for (let s = 0; s < 26; s++) {                   // קווי עיפרון: משיכות קשתיות מהירות
      const c = random() < 0.85 ? random(blues) : random(warm);
      let x = hx + random(-300, 300), y = hy + random(-240, 240);
      let ang = random(TWO_PI), len = random(60, 260), bend = random(-0.012, 0.012), wgt = random(1, 2.6);
      for (let t = 0; t < len; t++) {
        ang += bend; x += cos(ang); y += sin(ang);
        const g = noise(x * 0.3, y * 0.3);
        if (random() < 0.35 + g * 0.6) { bg.fill(c[0], c[1], c[2], 60 + g * 120); bg.rect(x + random(-wgt, wgt), y + random(-wgt, wgt), wgt, wgt); }
      }
    }
    for (let z = 0; z < 6; z++) {                    // קשקוש זיגזג, כמו בדיקת צבע
      const c = random(blues);
      let x = hx + random(-220, 220), y = hy + random(-180, 180);
      const dir = random(TWO_PI), amp = random(10, 26);
      for (let t = 0; t < 140; t++) {
        const px = x + cos(dir) * t + cos(dir + HALF_PI) * sin(t * 0.35) * amp, py = y + sin(dir) * t + sin(dir + HALF_PI) * sin(t * 0.35) * amp;
        if (random() < 0.6) { bg.fill(c[0], c[1], c[2], 120); bg.rect(px, py, 1.6, 1.6); }
      }
    }
    for (let d = 0; d < 40; d++) {                   // נתזים
      const c = random(blues); bg.fill(c[0], c[1], c[2], 40); bg.circle(hx + randomGaussian() * 160, hy + randomGaussian() * 140, random(2, 9));
    }
  });
  bg.blendMode(BLEND);
  tex.bg = bg.elt.toDataURL('image/jpeg', 0.85);
  bg.remove();
}

// =====================================================================
//  אחסון
// =====================================================================

function readLS(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function writeLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

function defaultStock(sets) {
  const s = {};
  PENCILS.forEach(p => { s[p[0]] = { qty: isActive(p[0]) ? sets : 0, half: 0, missing: 0, loans: [] }; });
  return s;
}
function loadStore() {
  const s = readLS(LS.store, null);
  if (s && s.stock) return s;
  return { stock: defaultStock(DEFAULT_SETS), config: { sets: DEFAULT_SETS, mode: 'auto' }, events: [] };
}
function saveStore() { writeLS(LS.store, store); }

function sheetsUrl() { return (readLS(LS.url, '') || SHEETS_URL || '').trim(); }
function remote() { return sheetsUrl().startsWith('https://'); }

// עדכון המלאי לפי סימון – אותה לוגיקה קיימת גם בסקריפט של Google
function applyEvent(st, cfg, ev) {
  if (+ev.repeat || (ev.type !== 'mark' && ev.type !== 'return')) return;
  const s = st[ev.code] || (st[ev.code] = { qty: 0, half: 0, missing: 0, loans: [] });
  const auto = cfg.mode === 'auto';
  // החזרה – נרשמת רק ממסך הניהול. עיפרון שחזר שלם חוזר למלאי; פגום או שלא חזר נספר כחסר
  if (ev.type === 'return') {
    const i = (s.loans || []).findIndex(l => l.ts === ev.loanTs);
    if (i >= 0) s.loans.splice(i, 1);
    if (ev.status === 'returned') { if (auto) s.qty++; } else s.missing++;
    return;
  }
  if (ev.status === 'missing') { s.missing++; if (auto) s.qty = Math.max(0, s.qty - 1); }
  if (ev.status === 'half') { s.half++; }
  if (ev.status === 'loan') { s.loans.push({ to: ev.borrower, by: ev.name, role: ev.role, course: ev.course, ts: ev.ts }); if (auto) s.qty = Math.max(0, s.qty - 1); }
}

function postRemote(body, beacon) {
  if (!remote()) return Promise.resolve();
  const data = JSON.stringify(body);
  if (beacon && navigator.sendBeacon) { navigator.sendBeacon(sheetsUrl(), new Blob([data], { type: 'text/plain' })); return Promise.resolve(); }
  return fetch(sheetsUrl(), { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: data })
    .catch(() => toast('אין חיבור לגיליון – הסימון נשמר במכשיר'));
}
function getRemote(params) {
  return fetch(sheetsUrl() + '?' + new URLSearchParams(params).toString()).then(r => r.json());
}
function syncFromServer() {
  if (!remote()) { if (user) renderSide(); return; }
  getRemote({ action: 'state' }).then(d => {
    if (d && d.stock && Object.keys(d.stock).length) {
      const sets = (d.config && d.config.sets) || DEFAULT_SETS;
      store.stock = defaultStock(sets);
      Object.assign(store.stock, d.stock);
    }
    if (d && d.config) store.config = Object.assign(store.config, d.config);
    if (d && d.board) board = d.board;
    saveStore();
    if (user) { renderList(); renderSide(); }
  }).catch(() => {});
}

// ---------- אירועים (כולל הנתונים הנסתרים) ----------

function makeEvent(type, extra) {
  const now = new Date();
  return Object.assign({
    ts: now.toISOString(),
    date: now.toLocaleDateString('he-IL'),
    time: now.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }),
    weekday: now.toLocaleDateString('he-IL', { weekday: 'long' }),
    hour: now.getHours(),
    type, name: user ? user.name : 'ניהול', role: user ? user.role : 'ניהול', course: user ? user.course : '',
    sid: session ? session.sid : '',
    device: isMobile() ? 'נייד' : 'מחשב',
  }, extra || {});
}
function recordEvent(ev, beacon) {
  store.events.push(ev);
  applyEvent(store.stock, store.config, ev);
  saveStore();
  postRemote({ action: 'event', ev }, beacon);
}

// ---------- נקודות ומקום בפודיום ----------

function userKey() { return user.name + '|' + user.role; }
function myPoints() { const all = readLS(LS.pts, {}); return all[userKey()] || 0; }
function addPoints(n) { const all = readLS(LS.pts, {}); all[userKey()] = (all[userKey()] || 0) + n; writeLS(LS.pts, all); }
function levelOf(p) { let l = LEVELS[0], i = 0; LEVELS.forEach((x, k) => { if (p >= x[0]) { l = x; i = k; } }); return { i, name: l[1], from: l[0], to: (LEVELS[i + 1] || [l[0] + 200])[0] }; }

function leaderboard(events) {
  const m = {};
  events.forEach(e => { if (!e.name) return; const k = e.name + '|' + e.role; m[k] = m[k] || { name: e.name, role: e.role, points: 0, fav: {} }; m[k].points += Number(e.points) || 0; if (e.code) m[k].fav[e.code] = (m[k].fav[e.code] || 0) + 1; });
  return Object.values(m).map(u => ({ name: u.name, role: u.role, points: u.points, fav: +topN(u.fav, 1).map(x => x[0])[0] || 0 })).sort((a, b) => b.points - a.points);
}
function currentBoard() {
  let list = (remote() && board.length ? board : leaderboard(store.events)).map(x => Object.assign({}, x));
  const me = list.find(x => x.name === user.name && x.role === user.role);
  if (me) me.points = Math.max(me.points, myPoints());
  else list.push({ name: user.name, role: user.role, points: myPoints(), fav: 0 });
  return list.sort((a, b) => b.points - a.points);
}

// ---------- שיטת הניקוד ----------

function rules() {
  let list = null;
  try { list = store.config.scoring ? JSON.parse(store.config.scoring) : null; } catch (e) {}
  if (!Array.isArray(list)) list = DEFAULT_RULES.map(k => Object.assign({ key: k, on: true }, RULES[k]));
  return list.filter(r => RULES[r.key]);
}
function activeRule(key) { return rules().find(r => r.key === key && r.on); }
// מחזיר כמה נקודות מגיעות לפעולה, ובודק את המקסימום היומי
function grant(key) {
  const r = activeRule(key);
  if (!r || !user) return 0;
  const caps = readLS(LS.caps, {});
  const k = userKey() + '|' + new Date().toDateString() + '|' + key;
  if (+r.cap > 0 && (caps[k] || 0) >= +r.cap) return 0;
  caps[k] = (caps[k] || 0) + 1;
  writeLS(LS.caps, caps);
  return Number(r.points) || 0;
}
// נקודות על פעולה שאינה סימון ברמזור – נרשמת כאירוע "score", עם צליל ואנימציה
function award(key, x, y, msg) {
  const before = levelOf(myPoints()).i;
  const pts = grant(key);
  if (!pts) return 0;
  addPoints(pts);
  const r = activeRule(key);
  recordEvent(makeEvent('score', { rule: key, view: r.name, points: pts }));
  sfx('coin');
  burst(x == null ? width / 2 : x, y == null ? height / 2 : y, '#f2c94c', '+' + pts);
  toast((msg ? msg + ' · ' : r.name + ' · ') + (pts === 1 ? 'נקודה אחת' : '‎+' + pts + ' נקודות'));
  if (levelOf(myPoints()).i > before) setTimeout(() => { sfx('level'); toast('עלית רמה: ' + levelOf(myPoints()).name + '!'); }, 900);
  renderSide();
  return pts;
}

// =====================================================================
//  צלילים ומוזיקת רקע (Web Audio, בלי קבצים)
// =====================================================================

let actx = null, musicOn = false, musicTimer = null, musicStep = 0, musicNote = 4;
const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0];
function audio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (actx && actx.state === 'suspended') actx.resume(); return actx; }
function tone(freq, dur, type, vol, delay) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || 0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
function sfx(kind) {
  if (kind === 'missing') { tone(523, .15, 'triangle', .2); tone(784, .25, 'triangle', .2, .12); }
  if (kind === 'half') { tone(440, .15, 'square', .08); tone(440, .15, 'square', .08, .18); }
  if (kind === 'loan') { tone(330, .2, 'sawtooth', .07); tone(247, .3, 'sawtooth', .07, .15); }
  if (kind === 'level') { [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', .18, i * .12)); }
  if (kind === 'no') { tone(160, .25, 'square', .07); }
  if (kind === 'click') { tone(900, .05, 'sine', .08); }
  if (kind === 'coin') { tone(988, .08, 'square', .06); tone(1319, .18, 'square', .06, .08); }
  if (kind === 'door') { tone(220, .15, 'triangle', .1); tone(165, .3, 'triangle', .1, .12); }
}
// צלילי ציור: רעש לבן שעובר מסנן – גבוה וקצר לעיפרון שמשתפשף בנייר, נמוך ורך למכחול רטוב
let noiseBuf = null, lastDrawSnd = 0;
function drawSound(t, d) {
  const now = performance.now();
  if (now - lastDrawSnd < (t === 'pencil' ? 45 : t === 'splatter' ? 70 : 110)) return;
  lastDrawSnd = now;
  const a = audio(); if (!a) return;
  if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noiseBuf;
  const speed = constrain(d / 12, 0.25, 1), T = a.currentTime;
  let vol = 0.04 * speed, dur = 0.16;
  if (t === 'pencil') { f.type = 'bandpass'; f.frequency.value = 3200 + random(-600, 600); f.Q.value = 1.2; vol = 0.06 * speed; dur = 0.05; }
  else if (t === 'splatter') { f.type = 'bandpass'; f.frequency.value = 1600 + random(-300, 300); f.Q.value = 3; vol = 0.08; dur = 0.03; }
  else if (t === 'eraser') { f.type = 'highpass'; f.frequency.value = 1500; vol = 0.03; dur = 0.06; }
  else { f.type = 'lowpass'; f.frequency.value = t === 'water' ? 600 : 1000; }
  g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
  src.connect(f); f.connect(g); g.connect(a.destination);
  src.start(T, random(0, 0.4)); src.stop(T + dur + 0.02);
}

// מוזיקה אלגוריתמית: הליכה אקראית על סולם פנטטוני + בס כל 4 פעמות
function musicTick() {
  musicNote = constrain(musicNote + floor(random(-2, 3)), 0, SCALE.length - 1);
  if (random() < 0.8) tone(SCALE[musicNote], 0.5, 'sine', 0.035);
  if (musicStep % 4 === 0) tone(SCALE[[0, 3, 4, 2][(musicStep / 4) % 4]] / 2, 1.2, 'triangle', 0.03);
  musicStep++;
}
function setMusic(on) {
  musicOn = on; writeLS(LS.music, on);
  clearInterval(musicTimer);
  if (on) { audio(); musicTimer = setInterval(musicTick, 380); }
  if (ui.musicBtn) ui.musicBtn.textContent = on ? '🔊' : '🔈';
}

// =====================================================================
//  בניית הממשק
// =====================================================================

function h(tag, attrs, kids) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) {
    if (k === 'on') for (const ev in attrs.on) e.addEventListener(ev, attrs.on[ev]);
    else if (k === 'text') e.textContent = attrs[k];
    else if (k === 'html') e.innerHTML = attrs[k];
    else e.setAttribute(k, attrs[k]);
  }
  (kids || []).forEach(c => c != null && e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c));
  return e;
}
// עיפרון מצויר ב-SVG (גוף בצבע הגוון, חלק מחודד מעץ, חוד בצבע)
function pencilSvg(hex, rot) {
  return `<svg viewBox="0 0 300 24" width="300" height="24" style="transform:rotate(${rot}deg)" aria-hidden="true"><rect x="0" y="3" width="236" height="18" rx="2" fill="${hex}"/><rect x="0" y="3" width="236" height="6" fill="#fff" opacity=".18"/><rect x="0" y="15" width="236" height="6" fill="#000" opacity=".15"/><rect x="6" y="3" width="2" height="18" fill="#000" opacity=".2"/><path d="M236 3 L282 12 L236 21Z" fill="#e8cfa0"/><path d="M270 9.8 L282 12 L270 14.2Z" fill="${hex}"/></svg>`;
}
// מכחול מצויר ב-SVG: ידית שחורה, טבעת מתכת ושיער. tip = צבע השיער (רטוב בצבע או במים)
function brushSvg(tip, rot, w) {
  return `<svg viewBox="0 0 300 24" width="${w || 300}" height="${(w || 300) * 0.08}" style="transform:rotate(${rot}deg)" aria-hidden="true"><path d="M0 9 Q90 6 190 8 L190 16 Q90 18 0 15Z" fill="#161616"/><path d="M10 9.5 Q90 7.5 185 9" stroke="#fff" stroke-opacity=".25" stroke-width="1.5" fill="none"/><rect x="190" y="6.5" width="38" height="11" rx="1.5" fill="#b9bcc2"/><rect x="190" y="7.5" width="38" height="3" fill="#fff" opacity=".5"/><path d="M228 6 Q262 4 296 12 Q262 20 228 18Z" fill="#8a6a45"/><path d="M262 8 Q282 9 296 12 Q282 15 262 16Z" fill="${tip}" opacity=".85"/></svg>`;
}
function pencilIcon(hex) { return `<svg viewBox="0 0 60 14" width="44" height="11" aria-hidden="true"><rect x="0" y="2" width="42" height="10" rx="1" fill="${hex}"/><rect x="0" y="2" width="42" height="3" fill="#fff" opacity=".25"/><path d="M42 2 L58 7 L42 12Z" fill="#e8cfa0"/><path d="M53 5.4 L58 7 L53 8.6Z" fill="${hex}"/></svg>`; }
function brushIcon(tip) { return brushSvg(tip, 0, 52).replace('viewBox="0 0 300 24"', 'viewBox="120 3 180 18" preserveAspectRatio="none"').replace(/height="[\d.]+"/, 'height="12"'); }
// תמונת פרופיל: אם הועלתה תמונה – מציגים אותה, אחרת כתם צבעי מים עם האות הראשונה
function avatarImg(name, role) {
  const m = readLS(LS.avatars, {});
  if (m[name + '|' + role]) return m[name + '|' + role];
  const b = board.find(x => x.name === name && x.role === role);
  return (b && b.avatar) || '';
}
function avatarEl(name, role, fav, cls) {
  const img = avatarImg(name, role);
  if (img) return h('div', { class: 'avatar photo ' + (cls || '') }, [h('img', { src: img, alt: name })]);
  const code = pencilByCode[fav] ? fav : SET36[name.length % 36];
  return h('div', { class: 'avatar ' + (cls || ''), style: washStyle(code) + ';--t:' + textColorFor(pencilByCode[code].hex) }, [h('span', { text: name.slice(0, 1) })]);
}
function pickPhoto() {
  const inp = h('input', { type: 'file', accept: 'image/*' });
  inp.style.display = 'none';
  document.body.appendChild(inp);
  inp.addEventListener('change', () => {
    const f = inp.files[0]; inp.remove();
    if (!f) return;
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => {
      // חיתוך לריבוע והקטנה ל-160 פיקסלים, כדי שהתמונה תהיה קטנה ותיכנס לגיליון
      const S = 160, c = document.createElement('canvas'); c.width = c.height = S;
      const s = Math.max(S / im.width, S / im.height);
      c.getContext('2d').drawImage(im, (S - im.width * s) / 2, (S - im.height * s) / 2, im.width * s, im.height * s);
      URL.revokeObjectURL(url);
      setPhoto(c.toDataURL('image/jpeg', 0.8));
    };
    im.onerror = () => toast('לא הצלחתי לפתוח את התמונה');
    im.src = url;
  });
  inp.click();
}
function setPhoto(img) {
  const m = readLS(LS.avatars, {}); m[userKey()] = img; writeLS(LS.avatars, m);
  postRemote({ action: 'avatar', name: user.name, role: user.role, img });
  recordEvent(makeEvent('avatar', {}));
  const done = readLS(LS.photo, {});
  toast('תמונת הפרופיל עודכנה');
  if (!done[userKey()]) { done[userKey()] = 1; writeLS(LS.photo, done); award('photo', width / 2, 140, 'תמונת הפרופיל עודכנה'); }
  renderSide();
}
const CAM_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 7h3l2-2.5h6L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" fill="currentColor"/><circle cx="12" cy="13" r="3.6" fill="#1f3a2f"/></svg>';

function logo(cls) { return h('div', { class: 'logo ' + (cls || '') }, [h('i', { class: 'lr' }), h('i', { class: 'lo' }), h('i', { class: 'lg' })]); }
function starsEl(n) { return h('span', { class: 'stars', title: 'עמידות לאור: ' + n + ' מתוך 3' }, ['★'.repeat(n), h('i', { text: '★'.repeat(3 - n) })]); }
function washStyle(code) { const p = pencilByCode[code]; return `--c:${p.hex};--m:url(${tex.wash[code % 4]});--h:url(${tex.hatch[(code >> 2) % 4]});--b:url(${tex.blob})`; }
const DOOR_SVG = '<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><path d="M7 4h16v24H7z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 4l10 3v24l-10-3z" fill="currentColor" opacity=".9"/><circle cx="14.5" cy="18" r="1.3" fill="#1d1d1f"/><path d="M23 16h6m-2.5-3 3 3-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

function buildApp() {
  document.documentElement.style.setProperty('--sheet', `url(${tex.bg})`);
  document.body.appendChild(h('div', { class: 'sheet-bg', 'aria-hidden': 'true' }));
  document.documentElement.style.setProperty('--paper', `url(${tex.paper})`);
  const app = h('div', { id: 'app' });
  document.body.appendChild(app);

  // --- מסך כניסה ---
  ui.role = 'סטודנטית';
  ui.roleBtns = ['סטודנטית', 'מרצה'].map(r => h('button', { class: 'seg', type: 'button', on: { click: () => { setRole(r); sfx('click'); } } }, [r]));
  ui.name = h('input', { placeholder: 'השם שלך', autocomplete: 'name' });
  ui.course = h('input', { placeholder: 'שם הקורס', list: 'courses' });
  ui.courseList = h('datalist', { id: 'courses' });
  const entry = h('section', { class: 'screen on', id: 'entry' }, [
    h('div', { class: 'hero' }, [logo('big'), h('h1', { text: 'רמזור הזמנת ציוד' }), h('p', { text: 'עפרונות צבעי מים · אלברכט דירר · פאבר-קסטל' }), h('div', { class: 'pencils', html: pencilSvg(pencilByCode[219].hex, -8) + brushSvg('#9fd3e6', -2) + pencilSvg(pencilByCode[153].hex, 6) })]),
    h('div', { class: 'card paper' }, [
      h('label', { text: 'אני' }), h('div', { class: 'segs' }, ui.roleBtns),
      h('label', { text: 'שם' }), ui.name,
      h('label', { text: 'שם הקורס' }), ui.course, ui.courseList,
      h('button', { class: 'big-btn', type: 'button', on: { click: enter } }, ['כניסה למשחק ▶']),
      h('p', { class: 'hint', text: 'נכנסתן דרך QR או קישור? שם הקורס כבר ממולא.' }),
    ]),
    ui.wall = h('div', { class: 'wall' }),
  ]);
  setRole('סטודנטית');

  // --- מסך המשחק ---
  ui.pts = h('span', { class: 'pts' });
  ui.musicBtn = h('button', { class: 'icon', type: 'button', title: 'מוזיקה', on: { click: () => setMusic(!musicOn) } }, ['🔈']);
  const topLogo = logo();
  topLogo.addEventListener('click', onLogoTap);
  const door = h('button', { class: 'door', type: 'button', title: 'יציאה', on: { click: logout } }, [h('span', { html: DOOR_SVG }), h('b', { text: 'יציאה' })]);
  ui.search = h('input', { class: 'search', type: 'search', placeholder: 'חיפוש לפי שם או מספר…', on: { input: e => { searchText = e.target.value.trim(); renderList(); } } });
  ui.chipSet = h('button', { class: 'chip', type: 'button', on: { click: () => { showAll = false; renderList(); } } }, ['הסט שלנו (36)']);
  ui.chipAll = h('button', { class: 'chip', type: 'button', on: { click: () => { showAll = true; recordEvent(makeEvent('view', { view: 'כל 120' })); renderList(); } } }, ['כל 120']);
  ui.chipNum = h('button', { class: 'chip', type: 'button', on: { click: () => { sortBy = 'num'; writeLS(LS.sort, sortBy); renderList(); } } }, ['לפי מספר']);
  ui.chipCol = h('button', { class: 'chip', type: 'button', on: { click: () => { sortBy = 'color'; writeLS(LS.sort, sortBy); renderList(); } } }, ['לפי צבע']);
  ui.list = h('div', { class: 'list' });
  ui.side = h('aside', { class: 'side' });
  const main = h('section', { class: 'screen', id: 'main' }, [
    h('header', { class: 'top' }, [topLogo, h('div', { class: 'ttl' }, [h('b', { text: 'רמזור הזמנת ציוד' })]), ui.pts, ui.musicBtn, door]),
    h('div', { class: 'layout' }, [
      h('div', { class: 'col-list' }, [
        h('div', { class: 'tools paper' }, [ui.search, h('div', { class: 'chips' }, [ui.chipSet, ui.chipAll, h('i', { class: 'sep' }), ui.chipNum, ui.chipCol])]),
        ui.list,
      ]),
      ui.side,
    ]),
  ]);
  buildSide();

  // --- מסך ניהול ---
  ui.adminBody = h('div', { class: 'admin-body' });
  ui.adminTabs = [['stock', 'מלאי'], ['data', 'נתונים'], ['score', 'ניקוד'], ['wall', 'ציורים'], ['share', 'שיתוף'], ['settings', 'הגדרות']].map(([k, t]) =>
    h('button', { class: 'tab', type: 'button', 'data-k': k, on: { click: () => { adminTab = k; renderAdmin(); } } }, [t]));
  const admin = h('section', { class: 'screen', id: 'admin' }, [
    h('header', { class: 'top' }, [logo(), h('div', { class: 'ttl' }, [h('b', { text: 'ניהול – רמזור הזמנת ציוד' })]),
      h('button', { class: 'icon', type: 'button', on: { click: () => { show(user ? 'main' : 'entry'); if (user) fitSheet(); } } }, ['✕'])]),
    h('div', { class: 'tabs paper' }, ui.adminTabs),
    ui.adminBody,
  ]);

  ui.toast = h('div', { class: 'toast' });
  ui.modal = h('div', { class: 'modal' });
  app.append(entry, main, admin, ui.toast, ui.modal);
  ui.screens = { entry, main, admin };
  refreshCourses();
}

function setRole(r) { ui.role = r; ui.roleBtns.forEach(b => b.classList.toggle('on', b.textContent === r)); }
function show(name) { for (const k in ui.screens) ui.screens[k].classList.toggle('on', k === name); window.scrollTo(0, 0); }
function refreshCourses() {
  const set = new Set(store.events.map(e => e.course).filter(Boolean));
  ui.courseList.innerHTML = '';
  set.forEach(c => ui.courseList.appendChild(h('option', { value: c })));
}

function enter() {
  const name = ui.name.value.trim(), course = ui.course.value.trim();
  if (!name || !course) { toast('צריך למלא שם ושם קורס'); sfx('no'); return; }
  user = { name, role: ui.role, course };
  writeLS(LS.user, user);
  session = { sid: Date.now().toString(36) + Math.floor(random(1e6)).toString(36), start: Date.now() };
  const bonus = grant('daily');
  if (bonus) addPoints(bonus);
  recordEvent(makeEvent('login', { points: bonus }));
  toolCount = {};
  // רצף כניסות: שומרים את הימים שבהם נכנסה
  const allDays = readLS(LS.days, {}), mine = allDays[userKey()] || [];
  const dayNo = d => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
  const today = dayNo(new Date());
  if (!mine.includes(today)) mine.push(today);
  allDays[userKey()] = mine.slice(-30); writeLS(LS.days, allDays);
  setMusic(readLS(LS.music, true));
  show('main');
  renderList();
  renderSide();
  fitSheet();
  syncFromServer();
  if (bonus) setTimeout(() => { burst(width / 2, 120, '#f2c94c', '+' + bonus); toast('בונוס כניסה יומי: ‎+' + bonus + ' נקודות'); sfx('level'); }, 300);
  if ([1, 2].every(i => mine.includes(today - i))) setTimeout(() => award('streak', width / 2, 160, '3 ימים ברצף!'), 1600);
}
function endSession(how) {
  flushDraw(true);
  const dur = session ? Math.round((Date.now() - session.start) / 1000) : 0;
  recordEvent(makeEvent('logout', { duration: dur, view: how }), true);
  session = null;
}
function logout() {
  sfx('door');
  endSession('כפתור יציאה');
  user = null; setMusic(false); closeDrawer(); show('entry'); loadGallery();
}

// =====================================================================
//  הרשימה
// =====================================================================

function textColorFor(hex) { const c = hexToRgb(hex); return (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114) > 150 ? '#1d1d1f' : '#ffffff'; }
function hexToRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

function renderList() {
  ui.chipSet.classList.toggle('on', !showAll);
  ui.chipAll.classList.toggle('on', showAll);
  ui.chipNum.classList.toggle('on', sortBy === 'num');
  ui.chipCol.classList.toggle('on', sortBy === 'color');
  ui.list.innerHTML = '';
  const q = searchText.toLowerCase();
  const list = sortBy === 'num' ? PENCILS.slice().sort((a, b) => a[0] - b[0]) : PENCILS;
  list.forEach(([code, he, en, hex, stars]) => {
    const active = isActive(code);
    if (!showAll && !active) return;
    if (q && !(String(code).includes(q) || he.includes(q) || en.toLowerCase().includes(q))) return;
    const st = store.stock[code] || { qty: 0 };
    const fg = textColorFor(hex);
    const btns = !active ? [] : ['missing', 'half', 'loan'].map(s => {
      const b = h('button', { class: 'tl ' + STATUS[s].cls, type: 'button', title: STATUS[s].he, 'aria-label': STATUS[s].he + ' – ' + he, on: { click: e => { e.stopPropagation(); onMark(code, s, e); } } }, [h('span', { text: STATUS[s].short })]);
      if (s === 'loan' && st.qty <= 0) { b.disabled = true; b.title = 'אין כרגע עיפרון פנוי להשאלה'; }
      return b;
    });
    const row = h('div', { class: 'row' + (active ? '' : ' off') + (pickCode === code ? ' picked' : ''), 'data-code': code, on: { click: () => pickColor(code) } }, [
      h('div', { class: 'swatch', style: washStyle(code) }, [h('i', { class: 'wash' }), h('i', { class: 'hatch' })]),
      h('div', { class: 'info', style: 'color:' + fg + ';--c:' + hex }, [
        h('div', { class: 'he' }, [h('span', { class: 'code', text: code + ' ' }), he]),
        h('div', { class: 'en' }, [en]),
        h('div', { class: 'meta' }, [starsEl(stars), active ? null : h('span', { class: 'tag', text: 'לא בסט' })]),
      ]),
      btns.length ? h('div', { class: 'btns' }, btns) : null,
    ]);
    ui.list.appendChild(row);
  });
  if (!ui.list.children.length) ui.list.appendChild(h('p', { class: 'empty paper', text: 'לא נמצאו עפרונות' }));
}

function onMark(code, status, e) {
  const r = e.currentTarget.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  if (status === 'loan') { openLoanModal(code, x, y); return; }
  doMark(code, status, '', x, y);
}

function doMark(code, status, borrower, x, y) {
  const p = pencilByCode[code];
  const recent = readLS(LS.recent, {});
  const key = userKey() + '|' + code + '|' + status;
  const now = Date.now();
  const repeat = recent[key] && now - recent[key] < REPEAT_BLOCK_MIN * 60000;
  const pts = repeat ? 0 : grant(status);
  recent[key] = now; writeLS(LS.recent, recent);
  const before = levelOf(myPoints()).i;
  recordEvent(makeEvent('mark', { code, colorHe: p.he, status, borrower, points: pts, repeat: repeat ? 1 : 0, view: showAll ? 'כל 120' : 'הסט' }));
  if (repeat) {
    toast('כבר סימנת את ' + p.he + ' לפני זמן קצר – הסימון נרשם בלי נקודות');
    sfx('no');
  } else {
    addPoints(pts);
    sfx(status);
    burst(x, y, p.hex === '#ffffff' ? '#cccccc' : p.hex, pts ? '+' + pts : '');
    toast((pts ? '‎+' + pts + ' נקודות · ' : '') + p.he + ': ' + STATUS[status].he + (borrower ? ' (אצל ' + borrower + ')' : ''));
    if (levelOf(myPoints()).i > before) setTimeout(() => { sfx('level'); toast('עלית רמה: ' + levelOf(myPoints()).name + '!'); burst(width / 2, height / 3, '#f2c94c'); }, 500);
  }
  renderList();
  renderSide();
  if (remote()) setTimeout(syncFromServer, 2500);
}

// =====================================================================
//  צד: פרופיל, פודיום ודף טסטים
// =====================================================================

let sheet = null, pickCode = 120, tool = 'pencil', drawing = false, lastPt = null, pendingDraw = null;

function buildSide() {
  ui.profile = h('div', { class: 'profile paper' });
  ui.podium = h('div', { class: 'podium paper' });
  ui.sheetWrap = h('div', { class: 'sheet-wrap' });
  ui.pickChip = h('div', { class: 'pick' });
  ui.toolBtns = [['pencil', 'עיפרון צבעוני'], ['brush', 'מכחול צבעי מים'], ['water', 'מכחול מים'], ['mix', 'ערבוב גוונים'], ['splatter', 'נתזים'], ['eraser', 'מחק']].map(([k, t]) =>
    h('button', { class: 'chip tool', type: 'button', 'data-k': k, title: TOOL_TIP[k], on: { click: () => { flushDraw(); tool = k; renderTools(); } } }, [h('span', { class: 'ico' }), t]));
  ui.sheetBox = h('div', { class: 'testsheet paper' }, [
    h('div', { class: 'sheet-head' }, [h('b', { text: 'דף טסטים' }), ui.pickChip,
      h('button', { class: 'icon dark close-drawer', type: 'button', on: { click: closeDrawer } }, ['✕'])]),
    h('div', { class: 'chips' }, [...ui.toolBtns, h('button', { class: 'chip', type: 'button', on: { click: () => { if (sheet) sheet.clear(); sheetInk = false; sheetCodes = new Set(); recordEvent(makeEvent('draw', { tool: 'ניקוי הדף' })); } } }, ['ניקוי'])]),
    ui.toolTip = h('p', { class: 'hint tooltip' }),
    h('div', { class: 'sliders' }, [
      h('label', {}, ['עובי', h('input', { type: 'range', min: 0.5, max: 2.5, step: 0.1, value: brushSize, on: { input: e => { brushSize = +e.target.value; } } })]),
      h('label', {}, ['מים', h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: waterAmt, on: { input: e => { waterAmt = +e.target.value; } } })]),
    ]),
    ui.recent = h('div', { class: 'recent' }),
    h('button', { class: 'big-btn upload', type: 'button', on: { click: openUploadModal } }, ['⬆ העלאה לקיר הציורים בדף הראשון']),
    ui.sheetWrap,
  ]);
  ui.fab = h('button', { class: 'fab', type: 'button', on: { click: openDrawer } }, ['✎ דף טסטים']);
  ui.side.append(h('div', { class: 'me-row' }, [ui.profile, ui.podium]), ui.sheetBox);
  document.body.appendChild(ui.fab);
  renderTools();
}
const TOOL_TIP = {
  pencil: 'קו יבש ומגורען, כמו עיפרון על נייר. נסי אחר כך לעבור עליו במכחול מים',
  brush: 'שכבה שקופה בגוון שבחרת. עם יותר מים הכתם גדול ובהיר יותר, וקולט קצת מהצבע שכבר על הדף',
  water: 'מכחול עם מים בלבד: עברי על קווי עיפרון והם יימסו לכתם רך עם שוליים כהים',
  mix: 'המכחול טעון בגוון שבחרת וקולט את הצבעים שמתחתיו – כך נוצרים גוונים חדשים',
  splatter: 'טיפות צבע סביב האצבע. יותר מים = טיפות גדולות ושקופות',
  eraser: 'מוחק',
};
function mixIcon(a, b) { return `<svg viewBox="0 0 30 16" width="30" height="16" aria-hidden="true"><circle cx="10" cy="8" r="7" fill="${a}" opacity=".8"/><circle cx="20" cy="8" r="7" fill="${b}" opacity=".8" style="mix-blend-mode:multiply"/></svg>`; }
function splatIcon(a) { return `<svg viewBox="0 0 30 16" width="30" height="16" aria-hidden="true">${[[6, 9, 3], [14, 5, 2], [19, 11, 3.5], [25, 6, 1.6], [11, 13, 1.4], [26, 13, 1.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/>`).join('')}</svg>`; }
function renderTools() {
  const hex = pencilByCode[pickCode].hex;
  ui.toolBtns.forEach(b => {
    const k = b.getAttribute('data-k');
    b.classList.toggle('on', k === tool);
    const prev = pencilByCode[recentCodes[1] || 133].hex;
    b.querySelector('.ico').innerHTML = k === 'pencil' ? pencilIcon(hex) : k === 'brush' ? brushIcon(hex) : k === 'water' ? brushIcon('#cfe9f3') : k === 'mix' ? mixIcon(hex, prev) : k === 'splatter' ? splatIcon(hex) : '⌫';
  });
  if (ui.toolTip) ui.toolTip.textContent = TOOL_TIP[tool];
  if (ui.recent) {
    ui.recent.innerHTML = '';
    if (recentCodes.length > 1) ui.recent.append(h('span', { class: 'hint', text: 'גוונים אחרונים:' }), ...recentCodes.map(c => h('button', { class: 'rc' + (c === pickCode ? ' on' : ''), type: 'button', title: c + ' ' + pencilByCode[c].he, style: washStyle(c), on: { click: () => pickColor(c) } })));
  }
}
function openDrawer() { document.body.classList.add('drawer-open'); fitSheet(); }
function closeDrawer() { flushDraw(); document.body.classList.remove('drawer-open'); }

function renderSide() {
  if (!user) return;
  const p = myPoints(), lv = levelOf(p);
  ui.pts.textContent = '⭐ ' + p;
  const list = currentBoard();
  const rank = list.findIndex(x => x.name === user.name && x.role === user.role) + 1;
  const fav = list[rank - 1] && list[rank - 1].fav ? list[rank - 1].fav : pickCode;
  ui.profile.innerHTML = '';
  ui.profile.append(
    avatarEl(user.name, user.role, fav, 'mine'),
    h('div', { class: 'who' }, [
      h('b', { text: user.name }),
      h('span', { text: user.role + ' · ' + user.course }),
      h('span', { class: 'lvl', text: 'רמה ' + (lv.i + 1) + ': ' + lv.name + ' · ' + p + ' נקודות' }),
      h('div', { class: 'bar' }, [h('i', { style: 'width:' + Math.min(100, ((p - lv.from) / (lv.to - lv.from)) * 100) + '%' })]),
    ]),
  );
  const av = ui.profile.firstChild;
  av.title = 'לחצי כדי להעלות תמונת פרופיל';
  av.setAttribute('role', 'button'); av.tabIndex = 0;
  av.addEventListener('click', pickPhoto);
  av.addEventListener('keydown', e => { if (e.key === 'Enter') pickPhoto(); });
  av.append(h('em', { class: 'rank-badge', title: 'מקום ' + rank + ' מתוך ' + list.length, text: rank }), h('i', { class: 'cam', html: CAM_SVG }));
  // פודיום: 2 – 1 – 3
  ui.podium.innerHTML = '';
  const order = [1, 0, 2];
  const steps = order.map(i => {
    const u = list[i];
    const mine = u && u.name === user.name && u.role === user.role;
    return h('div', { class: 'step s' + (i + 1) + (mine ? ' me' : '') }, [
      u ? avatarEl(u.name, u.role, u.fav, 'sm') : h('div', { class: 'avatar sm vacant' }),
      h('small', { text: u ? (mine ? 'את' : u.name) : '—' }),
      h('div', { class: 'block' }, [h('b', { text: i + 1 }), h('span', { text: u ? u.points : '' })]),
    ]);
  });
  ui.podium.append(h('div', { class: 'steps' }, steps),
    h('p', { class: 'hint', text: rank <= 3 ? 'את על הפודיום!' : 'מקום ' + rank + ' · עוד ' + Math.max(1, list[2].points - p + 1) + ' נק׳' }));
  renderPick();
}
function renderPick() {
  const p = pencilByCode[pickCode];
  ui.pickChip.innerHTML = '';
  ui.pickChip.append(h('i', { style: washStyle(pickCode) }), h('span', { text: p.code + ' ' + p.he }));
  if (ui.toolBtns) renderTools();
}

// בחירת גוון: נגיעה בשורה. נרשם בנתונים הנסתרים
function pickColor(code) {
  if (code !== pickCode) flushDraw();
  pickCode = code;
  recentCodes = [code, ...recentCodes.filter(c => c !== code)].slice(0, 8);
  recordEvent(makeEvent('pick', { code, colorHe: pencilByCode[code].he, active: isActive(code) ? 1 : 0, view: showAll ? 'כל 120' : 'הסט' }));
  document.querySelectorAll('.row.picked').forEach(r => r.classList.remove('picked'));
  const row = ui.list.querySelector('[data-code="' + code + '"]');
  if (row) row.classList.add('picked');
  renderPick();
  sfx('click');
  if (isMobile() && !document.body.classList.contains('drawer-open')) { ui.fab.classList.remove('pulse'); void ui.fab.offsetWidth; ui.fab.classList.add('pulse'); }
}

// ---------- דף הטסטים: ציור עם עכבר או אצבע ----------

function fitSheet() {
  if (!ui.sheetWrap || !ui.sheetWrap.offsetParent) return;
  const w = Math.round(ui.sheetWrap.clientWidth), hgt = Math.round(ui.sheetWrap.clientHeight);
  if (w < 20 || hgt < 20) return;
  if (sheet && sheet.width === w && sheet.height === hgt) return;
  const old = sheet;
  sheet = createGraphics(w, hgt);
  if (old) { sheet.image(old, 0, 0); old.remove(); }
  const el = sheet.elt;
  el.style.display = 'block'; el.style.width = w + 'px'; el.style.height = hgt + 'px';
  el.classList.add('sheet');
  ui.sheetWrap.innerHTML = '';
  ui.sheetWrap.appendChild(el);
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); el.setPointerCapture(e.pointerId); drawing = true; mixColor = null;
    strokeStats = { tool, dissolved: 0, sx: e.clientX, sy: e.clientY };
    lastPt = sheetPt(e); paint(lastPt, lastPt, e); countStroke();
    if (tool !== 'eraser') { sheetInk = true; if (tool !== 'water') sheetCodes.add(pickCode); }
  });
  el.addEventListener('pointermove', e => { if (!drawing) return; e.preventDefault(); const pt = sheetPt(e); paint(lastPt, pt, e); lastPt = pt; if (strokeStats) { strokeStats.sx = e.clientX; strokeStats.sy = e.clientY; } });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => el.addEventListener(t, endStroke));
}
function sheetPt(e) { const r = sheet.elt.getBoundingClientRect(); return { x: (e.clientX - r.left) * sheet.width / r.width, y: (e.clientY - r.top) * sheet.height / r.height }; }

// קריאת הצבעים שכבר על הדף באזור אחד (פעם אחת לכל תנועה – מהיר יותר מקריאה לכל נקודה)
function region(g, xa, ya, xb, yb) {
  const dpr = g.elt.width / g.width;
  const X = Math.max(0, Math.floor(Math.min(xa, xb) * dpr)), Y = Math.max(0, Math.floor(Math.min(ya, yb) * dpr));
  const W = Math.min(g.elt.width - X, Math.ceil(Math.abs(xb - xa) * dpr) + 2), H = Math.min(g.elt.height - Y, Math.ceil(Math.abs(yb - ya) * dpr) + 2);
  if (W <= 0 || H <= 0) return () => [0, 0, 0, 0];
  const data = g.drawingContext.getImageData(X, Y, W, H).data;
  return (x, y) => {
    const cx = Math.round(x * dpr) - X, cy = Math.round(y * dpr) - Y;
    if (cx < 0 || cy < 0 || cx >= W || cy >= H) return [0, 0, 0, 0];
    const i = 4 * (cy * W + cx);
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
  };
}
function mixRgb(a, b, t) { return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t); }

function paint(a, b, e) {
  const g = sheet, col = hexToRgb(pencilByCode[pickCode].hex);
  const d = Math.max(1, dist(a.x, a.y, b.x, b.y));
  const pr = e.pressure && e.pressure !== 0.5 ? e.pressure : 0.6;
  const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
  drawSound(tool, d);
  if (tool === 'eraser') { g.erase(); g.strokeWeight(26 * brushSize); g.line(a.x, a.y, b.x, b.y); g.noErase(); return; }

  if (tool === 'pencil') {
    // עיפרון צבעוני: נקודות קטנות שנתפסות רק על "בליטות" הנייר (noise) – מרקם מגורען ויבש
    const spread = 1.8 * brushSize;
    for (let t = 0; t <= d; t += 0.8) {
      const x = lerp(a.x, b.x, t / d), y = lerp(a.y, b.y, t / d);
      for (let k = 0; k < 3 + brushSize * 2; k++) {
        const px = x + random(-spread, spread), py = y + random(-spread, spread);
        const grain = noise(px * 0.35, py * 0.35);
        if (random() < 0.25 + grain * 0.7) { g.stroke(col[0], col[1], col[2], 120 + grain * 120); g.strokeWeight(random(0.8, 1.7)); g.point(px, py); }
      }
    }

  } else if (tool === 'brush') {
    // מכחול צבעי מים: עיגולים שקופים עם שוליים כהים. יותר מים = כתם גדול ובהיר,
    // והמכחול קולט קצת מהצבע שכבר על הדף (רטוב על רטוב)
    const size = (14 + 26 * pr) * brushSize * (0.7 + waterAmt * 0.8);
    const get = region(g, Math.min(a.x, b.x) - size, Math.min(a.y, b.y) - size, Math.max(a.x, b.x) + size, Math.max(a.y, b.y) + size);
    const alpha = 16 - waterAmt * 8;
    g.blendMode(MULTIPLY);
    for (let t = 0; t <= d; t += 2.5) {
      const x = lerp(a.x, b.x, t / d) + random(-1.5, 1.5), y = lerp(a.y, b.y, t / d) + random(-1.5, 1.5);
      const under = get(x, y);
      const c = under[3] > 20 && waterAmt > 0.2 ? mixRgb(col, under, 0.3 * waterAmt) : col;
      const s = size * random(0.85, 1.12);
      g.noStroke(); g.fill(c[0], c[1], c[2], alpha); g.circle(x, y, s);
      g.noFill(); g.stroke(c[0], c[1], c[2], alpha * 0.75); g.strokeWeight(1.4); g.circle(x, y, s);
    }
    if (waterAmt > 0.6 && random() < 0.35) {          // הרבה מים: נזילה קטנה בשוליים
      const ang = random(TWO_PI), r = size * 0.6;
      g.noStroke(); g.fill(col[0], col[1], col[2], 10);
      for (let i = 0; i < 6; i++) g.circle(b.x + cos(ang) * (r + i * 3), b.y + sin(ang) * (r + i * 3), size * 0.4 * (1 - i / 7));
    }
    g.blendMode(BLEND);

  } else if (tool === 'water') {
    // מכחול מים על עיפרון: הפיגמנט נמס ומתפשט לכתם רך, עם גרעיניות ו"פרח" כהה בשוליים –
    // אפקט שונה ממכחול הצבע, כמו בעפרונות צבעי מים אמיתיים
    const size = 30 * brushSize * (0.7 + waterAmt * 0.8), spread = size * (0.3 + waterAmt * 0.5);
    const get = region(g, Math.min(a.x, b.x) - size, Math.min(a.y, b.y) - size, Math.max(a.x, b.x) + size, Math.max(a.y, b.y) + size);
    g.noStroke();
    for (let t = 0; t <= d; t += 3) {
      const x = lerp(a.x, b.x, t / d), y = lerp(a.y, b.y, t / d);
      for (let k = 0; k < 4; k++) {
        const sx = x + random(-size / 2, size / 2), sy = y + random(-size / 2, size / 2);
        const u = get(sx, sy);
        if (u[3] > 15) {
          if (strokeStats) strokeStats.dissolved++;
          g.fill(u[0], u[1], u[2], 16);
          g.circle(sx + ux * 4 + random(-spread / 3, spread / 3), sy + uy * 4 + random(-spread / 3, spread / 3), random(10, 10 + spread));
          if (random() < 0.3) { g.fill(u[0] * 0.8, u[1] * 0.8, u[2] * 0.8, 80); g.rect(sx + random(-spread / 2, spread / 2), sy + random(-spread / 2, spread / 2), 1.3, 1.3); }
        }
      }
    }
    const u = get(b.x, b.y);
    if (u[3] > 15 && random() < 0.5) {
      g.noFill(); g.stroke(u[0] * 0.85, u[1] * 0.85, u[2] * 0.85, 18); g.strokeWeight(1.6);
      shape(g, deform(blob(b.x, b.y, size * 0.45, size * 0.4, 7), 2, 0.2));
    }

  } else if (tool === 'mix') {
    // ערבוב גוונים: המכחול "טעון" בצבע, ובכל נגיעה הוא קולט קצת מהצבע שמתחתיו
    if (!mixColor) mixColor = col.slice();
    const size = 22 * brushSize;
    const get = region(g, Math.min(a.x, b.x) - size, Math.min(a.y, b.y) - size, Math.max(a.x, b.x) + size, Math.max(a.y, b.y) + size);
    g.noStroke();
    for (let t = 0; t <= d; t += 3) {
      const x = lerp(a.x, b.x, t / d), y = lerp(a.y, b.y, t / d);
      const u = get(x + random(-size / 3, size / 3), y + random(-size / 3, size / 3));
      if (u[3] > 20) mixColor = mixRgb(mixColor, u, 0.12);
      g.fill(mixColor[0], mixColor[1], mixColor[2], 28);
      g.circle(x + random(-2, 2), y + random(-2, 2), size * random(0.8, 1.1));
    }

  } else if (tool === 'splatter') {
    // נתזים: טיפות בגדלים שונים סביב האצבע
    g.noStroke();
    const n = 2 + Math.round(waterAmt * 4);
    for (let i = 0; i < n; i++) {
      const r = Math.abs(randomGaussian()) * 26 * brushSize, ang = random(TWO_PI);
      g.fill(col[0], col[1], col[2], 150 - waterAmt * 90);
      g.circle(b.x + cos(ang) * r, b.y + sin(ang) * r, random(1.5, 4 + waterAmt * 10) * brushSize);
    }
  }
}

// סוף משיכה: ניקוד על ציור בדף הטסטים
function endStroke() {
  if (!drawing) return;
  drawing = false;
  const s = strokeStats; strokeStats = null;
  if (!user || !s || s.tool === 'eraser') return;
  const n = toolCount[s.tool] = (toolCount[s.tool] || 0) + 1;
  const r = activeRule(s.tool);
  if (r && r.every && n % Math.max(1, +r.every) === 0) award(s.tool, s.sx, s.sy);
  if (s.tool === 'water' && s.dissolved > 25) award('water', s.sx, s.sy, 'המים המיסו את העיפרון!');
  if (s.tool !== 'water') {
    const used = readLS(LS.colors, {}), mine = used[userKey()] = used[userKey()] || [];
    if (!mine.includes(pickCode)) { mine.push(pickCode); writeLS(LS.colors, used); award('newColor', s.sx, s.sy, 'ניסית גוון חדש: ' + pencilByCode[pickCode].he); }
  }
  if (toolCount.pencil && toolCount.brush && toolCount.water) award('allTools', s.sx, s.sy, 'השתמשת בכל הכלים');
}

function countStroke() {
  if (!user) return;
  if (!pendingDraw || pendingDraw.code !== pickCode || pendingDraw.tool !== tool) { flushDraw(); pendingDraw = { code: pickCode, tool, strokes: 0 }; }
  pendingDraw.strokes++;
}
function flushDraw(beacon) {
  if (!pendingDraw || !pendingDraw.strokes || !user) { pendingDraw = null; return; }
  const toolHe = { pencil: 'עיפרון צבעוני', brush: 'מכחול צבעי מים', water: 'מכחול מים', mix: 'ערבוב גוונים', splatter: 'נתזים', eraser: 'מחק' }[pendingDraw.tool];
  recordEvent(makeEvent('draw', { code: pendingDraw.code, colorHe: pencilByCode[pendingDraw.code].he, tool: toolHe, strokes: pendingDraw.strokes, active: isActive(pendingDraw.code) ? 1 : 0 }), beacon);
  pendingDraw = null;
}

// =====================================================================
//  קיר הציורים: ציורים מדף הטסטים שמוצגים בדף הראשון
// =====================================================================

function sheetImage() {
  const src = sheet.elt, s = Math.min(1, 420 / sheet.width);
  const c = document.createElement('canvas');
  c.width = Math.round(sheet.width * s); c.height = Math.round(sheet.height * s);
  const x = c.getContext('2d');
  x.fillStyle = '#f7f2e4'; x.fillRect(0, 0, c.width, c.height);
  if (tex.paperImg && tex.paperImg.complete) { x.globalCompositeOperation = 'multiply'; x.fillStyle = x.createPattern(tex.paperImg, 'repeat'); x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; }
  x.drawImage(src, 0, 0, c.width, c.height);
  // תא בגיליון של Google מוגבל ל-50,000 תווים – מורידים איכות עד שהתמונה נכנסת
  let q = 0.8, url = c.toDataURL('image/jpeg', q);
  while (url.length > 45000 && q > 0.25) { q -= 0.1; url = c.toDataURL('image/jpeg', q); }
  return url;
}

function openUploadModal() {
  flushDraw();
  if (!sheet || !sheetInk) { toast('קודם מציירים משהו בדף הטסטים'); sfx('no'); return; }
  const img = sheetImage();
  const title = h('input', { placeholder: 'שם לציור (לא חובה)', maxlength: 40 });
  openModal('העלאה לקיר הציורים', h('div', {}, [
    h('img', { src: img, class: 'preview', alt: 'הציור שלך' }),
    h('p', { class: 'hint', text: 'הציור יוצג בדף הראשון עם השם שלך, וכל מי שנכנסת לאפליקציה תראה אותו.' }),
    title,
  ]), [
    h('button', { class: 'big-btn', type: 'button', on: { click: () => { closeModal(); uploadDrawing(img, title.value.trim()); } } }, ['העלאה']),
    h('button', { class: 'ghost', type: 'button', on: { click: closeModal } }, ['ביטול']),
  ]);
}

function uploadDrawing(img, title) {
  const codes = [...sheetCodes];
  const d = { id: Date.now().toString(36) + Math.floor(random(1e5)).toString(36), ts: new Date().toISOString(), name: user.name, role: user.role, course: user.course, title, codes: codes.join(' '), img };
  const local = readLS(LS.gallery, []);
  local.unshift(d);
  try { localStorage.setItem(LS.gallery, JSON.stringify(local.slice(0, 24))); } catch (e) { toast('אין מקום בזיכרון של הדפדפן – הציור לא נשמר במכשיר'); }
  if (gallery) gallery.unshift(d);
  postRemote({ action: 'drawing', d });
  recordEvent(makeEvent('upload', { codes: d.codes, colorHe: codes.map(c => pencilByCode[c].he).join(', '), points: 0, view: title }));
  sfx('level');
  if (!award('upload', width / 2, height / 2, 'הציור עלה לקיר')) toast('הציור עלה לקיר בדף הראשון');
  renderSide();
  renderWall();
}

function wallItems() {
  const local = readLS(LS.gallery, []);
  if (!gallery) return local;
  const ids = new Set(gallery.map(d => d.id));
  return local.filter(d => !ids.has(d.id)).concat(gallery).sort((a, b) => (a.ts < b.ts ? 1 : -1));
}
function loadGallery() {
  if (!remote()) { renderWall(); return; }
  getRemote({ action: 'gallery' }).then(r => { if (r && r.drawings) { gallery = r.drawings; renderWall(); } }).catch(() => renderWall());
}
function renderWall() {
  if (!ui.wall) return;
  const items = wallItems().slice(0, 30);
  ui.wall.innerHTML = '';
  ui.wall.append(h('h2', { text: 'קיר הציורים' }),
    h('p', { class: 'hint', text: items.length ? 'ציורים מדף הטסטים. גם את יכולה להעלות לכאן ציור מתוך המשחק.' : 'עוד אין ציורים. אחרי הכניסה מציירים בדף הטסטים ולוחצים "העלאה לקיר הציורים".' }));
  if (!items.length) return;
  ui.wall.append(h('div', { class: 'frames' }, items.map(d => h('figure', { class: 'frame', on: { click: () => showDrawing(d) } }, [
    h('img', { src: d.img, alt: d.title || 'ציור של ' + d.name, loading: 'lazy' }),
    h('figcaption', {}, [h('b', { text: d.title || d.name }), h('span', { text: (d.title ? d.name + ' · ' : '') + new Date(d.ts).toLocaleDateString('he-IL') })]),
  ]))));
}
function showDrawing(d) {
  const codes = String(d.codes || '').split(' ').filter(c => pencilByCode[c]);
  openModal(d.title || 'ציור של ' + d.name, h('div', {}, [
    h('img', { src: d.img, class: 'preview', alt: '' }),
    h('p', { class: 'hint', text: d.name + ' · ' + d.role + ' · ' + d.course + ' · ' + new Date(d.ts).toLocaleDateString('he-IL') }),
    codes.length ? h('div', { class: 'used' }, codes.map(c => swatch(+c))) : null,
  ]), [h('button', { class: 'ghost', type: 'button', on: { click: closeModal } }, ['סגירה'])]);
}

// =====================================================================
//  חלונות קופצים
// =====================================================================

function openModal(title, body, actions) {
  ui.modal.innerHTML = '';
  ui.modal.appendChild(h('div', { class: 'box paper' }, [h('h3', { text: title }), body, h('div', { class: 'acts' }, actions)]));
  ui.modal.classList.add('on');
}
function closeModal() { ui.modal.classList.remove('on'); }

function openLoanModal(code, x, y) {
  const p = pencilByCode[code];
  const inp = h('input', { placeholder: 'אצל מי העיפרון?', value: user.name });
  openModal('השאלה: ' + p.he, h('div', {}, [h('p', { text: 'למי מושאל העיפרון? (אפשר לשנות את השם)' }), inp, h('p', { class: 'hint', text: 'ההשאלה נרשמת על הקורס ' + user.course + '. את ההחזרה מסמנים רק בדף הבקרה.' })]), [
    h('button', { class: 'big-btn r', type: 'button', on: { click: () => { const b = inp.value.trim(); if (!b) return; closeModal(); doMark(code, 'loan', b, x, y); } } }, ['אישור השאלה']),
    h('button', { class: 'ghost', type: 'button', on: { click: closeModal } }, ['ביטול']),
  ]);
  setTimeout(() => inp.select(), 50);
}

function onLogoTap() {
  const now = Date.now();
  logoTaps = logoTaps.filter(t => now - t < 2500); logoTaps.push(now);
  if (logoTaps.length >= 5) { logoTaps = []; openPinModal(); }
}
function openPinModal() {
  const inp = h('input', { type: 'password', inputmode: 'numeric', placeholder: 'קוד ניהול' });
  const go = () => { if (inp.value === ADMIN_PIN) { closeModal(); openAdmin(); } else { sfx('no'); inp.value = ''; inp.placeholder = 'קוד שגוי'; } };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  openModal('כניסה לניהול', inp, [h('button', { class: 'big-btn', type: 'button', on: { click: go } }, ['כניסה']), h('button', { class: 'ghost', type: 'button', on: { click: closeModal } }, ['ביטול'])]);
  setTimeout(() => inp.focus(), 50);
}

let toastTimer = null;
function toast(msg) { ui.toast.textContent = msg; ui.toast.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => ui.toast.classList.remove('on'), 2600); }
function loadScript(src) { return new Promise((res, rej) => { if (document.querySelector('script[src="' + src + '"]')) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }

// =====================================================================
//  מסך ניהול
// =====================================================================

function openAdmin() {
  closeDrawer();
  show('admin');
  adminEvents = store.events.slice();
  renderAdmin();
  if (remote()) {
    getRemote({ action: 'events', pin: ADMIN_PIN }).then(d => { if (d && d.events) { adminEvents = d.events; renderAdmin(); } }).catch(() => toast('לא הצלחתי לקרוא נתונים מהגיליון'));
  }
}
function renderAdmin() {
  ui.adminTabs.forEach(b => b.classList.toggle('on', b.getAttribute('data-k') === adminTab));
  ui.adminBody.innerHTML = '';
  ({ stock: adminStock, data: adminData, score: adminScore, wall: adminWall, share: adminShare, settings: adminSettings })[adminTab]();
}

// טבלה בסדר קריאה עברי: מס. מימין, הערות בסוף משמאל
function table(headers, rows) {
  const t = h('table', { class: 'tbl' });
  t.appendChild(h('tr', {}, ['מס.', ...headers].map(x => h('th', { text: x }))));
  if (!rows.length) t.appendChild(h('tr', {}, [h('td', { colspan: headers.length + 1, text: 'אין עדיין נתונים' })]));
  rows.forEach((r, i) => t.appendChild(h('tr', {}, [String(i + 1), ...r].map(x => x instanceof Node ? h('td', {}, [x]) : h('td', { text: String(x) })))));
  return h('div', { class: 'scroll' }, [t]);
}
function section(title, ...kids) { return h('div', { class: 'sec paper' }, [h('h3', { text: title }), ...kids]); }
function swatch(code) { const p = pencilByCode[code]; if (!p) return String(code); return h('span', { class: 'sw' }, [h('i', { style: washStyle(code) }), code + ' ' + p.he]); }

// ---------- דיאגרמות ----------

// עמודות אופקיות: [תווית, ערך, צבע]
function barChart(items, unit) {
  if (!items.length) return h('p', { class: 'hint', text: 'אין עדיין נתונים' });
  const max = Math.max(1, ...items.map(x => x[1]));
  return h('div', { class: 'bars' }, items.map(([label, v, col, note]) => h('div', { class: 'brow' }, [
    h('div', { class: 'blabel' }, [label]),
    h('div', { class: 'btrack' }, [h('i', { style: `width:${v / max * 100}%;--c:${col || '#5469af'};--m:url(${tex.band})` })]),
    h('div', { class: 'bval', text: v + (unit || '') + (note ? ' · ' + note : '') }),
  ])));
}
// עוגה (דונאט) ב-SVG: [תווית, ערך, צבע]
function donut(items) {
  const total = items.reduce((a, b) => a + b[1], 0);
  if (!total) return h('p', { class: 'hint', text: 'אין עדיין נתונים' });
  let acc = 0, paths = '';
  items.forEach(([, v, col]) => {
    const a0 = acc / total * TWO_PI - HALF_PI; acc += v; const a1 = acc / total * TWO_PI - HALF_PI;
    const large = a1 - a0 > PI ? 1 : 0, R = 46, r = 28;
    const p = (a, rr) => (60 + cos(a) * rr).toFixed(2) + ' ' + (60 + sin(a) * rr).toFixed(2);
    if (v === total) paths += `<circle cx="60" cy="60" r="37" fill="none" stroke="${col}" stroke-width="18"/>`;
    else paths += `<path d="M${p(a0, R)} A${R} ${R} 0 ${large} 1 ${p(a1, R)} L${p(a1, r)} A${r} ${r} 0 ${large} 0 ${p(a0, r)}Z" fill="${col}"/>`;
  });
  return h('div', { class: 'donut' }, [
    h('div', { html: `<svg viewBox="0 0 120 120" width="150" height="150">${paths}<text x="60" y="66" text-anchor="middle" font-size="18" font-weight="700">${total}</text></svg>` }),
    h('div', { class: 'dlegend' }, items.map(([l, v, col]) => h('span', {}, [h('i', { style: 'background:' + col }), l + ': ' + v + ' (' + Math.round(v / total * 100) + '%)']))),
  ]);
}
// עמודות אנכיות: [תווית, ערך]
function columns(items, col) {
  const max = Math.max(1, ...items.map(x => x[1]));
  return h('div', { class: 'cols' }, items.map(([l, v]) => h('div', { class: 'ccol', title: l + ': ' + v }, [h('em', { text: v || '' }), h('i', { style: `height:${v / max * 100}%;background:${col || 'var(--o)'}` }), h('span', { text: l })])));
}
// מפת חום: ימים × שעות
function heatmap(ev) {
  const days = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
  const m = {}; let max = 1;
  ev.forEach(e => { const d = new Date(e.ts); if (isNaN(d)) return; const k = d.getDay() + '_' + d.getHours(); m[k] = (m[k] || 0) + 1; max = Math.max(max, m[k]); });
  const grid = h('div', { class: 'heat' });
  grid.appendChild(h('span'));
  for (let hr = 0; hr < 24; hr++) grid.appendChild(h('span', { class: 'hh', text: hr % 3 === 0 ? hr : '' }));
  days.forEach((d, di) => {
    grid.appendChild(h('span', { class: 'hd', text: d }));
    for (let hr = 0; hr < 24; hr++) { const v = m[di + '_' + hr] || 0; grid.appendChild(h('i', { title: 'יום ' + d + ' ' + hr + ':00 – ' + v, style: 'opacity:' + (v ? 0.15 + 0.85 * v / max : 0.05) })); }
  });
  return grid;
}

// ---------- מלאי ----------

function adminStock() {
  const cfg = store.config;
  const modeSel = h('select', { on: { change: e => { cfg.mode = e.target.value; saveStore(); pushStock(); } } }, [
    h('option', { value: 'auto', text: 'חצי-אוטומטי: כל סימון מעדכן את המלאי' }),
    h('option', { value: 'manual', text: 'ידני: רק אני משנה כמויות' }),
  ]);
  modeSel.value = cfg.mode;
  const setsInp = h('input', { type: 'number', min: 0, value: cfg.sets, class: 'num' });
  const resetBtn = h('button', { class: 'small', type: 'button', on: { click: () => {
    cfg.sets = Math.max(0, parseInt(setsInp.value) || 0);
    SET36.forEach(c => { store.stock[c].qty = cfg.sets; });
    saveStore(); pushStock(); renderAdmin(); toast('המלאי עודכן לפי ' + cfg.sets + ' סטים');
  } } }, ['עדכון כל הסט לפי מספר הסטים']);

  const need = PENCILS.filter(p => isActive(p[0]) && store.stock[p[0]].qty < cfg.sets);
  const orderRows = need.map(p => [swatch(p[0]), cfg.sets - store.stock[p[0]].qty, 'במלאי ' + store.stock[p[0]].qty + ' מתוך ' + cfg.sets]);
  const orderTxt = () => 'רשימת הזמנה – Faber-Castell Albrecht Dürer\n' + need.map(p => p[0] + ' ' + p[2] + ' (' + p[1] + ') × ' + (cfg.sets - store.stock[p[0]].qty)).join('\n');
  const copyOrder = h('button', { class: 'small', type: 'button', on: { click: () => copyText(orderTxt(), 'רשימת ההזמנה הועתקה') } }, ['העתקת רשימת הזמנה']);

  const stockBars = barChart(PENCILS.filter(p => isActive(p[0])).sort((a, b) => store.stock[a[0]].qty - store.stock[b[0]].qty).slice(0, 12).map(p => [swatch(p[0]), store.stock[p[0]].qty, p[3]]));

  const rows = PENCILS.slice().sort((a, b) => (isActive(b[0]) - isActive(a[0])) || a[0] - b[0]).map(([code]) => {
    const s = store.stock[code];
    const inp = h('input', { type: 'number', min: 0, value: s.qty, class: 'num', on: { change: e => { s.qty = Math.max(0, parseInt(e.target.value) || 0); saveStore(); pushStock(); } } });
    const loans = h('div', {}, (s.loans || []).map(l => h('div', { class: 'loan', text: 'אצל ' + l.to + (l.course ? ' · ' + l.course : '') })));
    const note = (isActive(code) ? '' : 'לא בסט · ') + 'חסר ' + s.missing + ' · חצי ' + s.half;
    return [swatch(code), inp, loans, note];
  });

  const open = [];
  PENCILS.forEach(([code]) => (store.stock[code].loans || []).forEach(l => open.push(Object.assign({ code }, l))));
  open.sort((a, b) => (a.ts < b.ts ? -1 : 1));
  const openRows = open.map(l => {
    const days = (Date.now() - new Date(l.ts)) / 864e5;
    return [swatch(l.code), l.to, l.course || '—', Math.floor(days),
      h('div', { class: 'loan' }, [days > LOAN_DAYS ? h('b', { class: 'late', text: 'באיחור ' }) : null, h('button', { class: 'small', type: 'button', on: { click: () => openReturnModal(l) } }, ['החזרה…'])])];
  });

  ui.adminBody.append(
    section('השאלות פתוחות – ההחזרה נרשמת רק כאן',
      h('p', { class: 'hint', text: 'כל השאלה רשומה על הקורס שממנו יצא העיפרון. בהחזרה בוחרים אם חזר שלם, חזר פגום או לא חזר.' }),
      table(['גוון', 'אצל', 'קורס', 'ימים', 'הערות'], openRows)),
    section('אופן עדכון המלאי', modeSel, h('div', { class: 'row-inline' }, [h('span', { text: 'מספר סטים במלאי:' }), setsInp, resetBtn])),
    section('הגוונים עם הכי מעט מלאי', stockBars),
    section('מה צריך להזמין', table(['גוון', 'להזמין', 'הערות'], orderRows), copyOrder),
    section('כמויות לפי גוון', table(['גוון', 'כמות', 'בהשאלה', 'הערות'], rows)),
  );
}
function openReturnModal(l) {
  const p = pencilByCode[l.code];
  const days = Math.max(0, (Date.now() - new Date(l.ts)) / 864e5);
  const done = status => {
    closeModal();
    const ev = makeEvent('return', { code: l.code, colorHe: p.he, borrower: l.to, course: l.course || '', loanTs: l.ts, status, days: +days.toFixed(1) });
    recordEvent(ev);
    adminEvents.push(ev);   // כדי שהנתונים במסך הניהול יתעדכנו מיד
    renderAdmin();
    toast(p.he + ' אצל ' + l.to + ': ' + RESULT_HE[status]);
  };
  openModal('החזרה: ' + l.code + ' ' + p.he, h('div', {}, [
    h('p', { text: 'אצל ' + l.to + ' · קורס ' + (l.course || '—') + ' · ' + Math.floor(days) + ' ימים בהשאלה' }),
    h('p', { class: 'hint', text: 'עיפרון שחזר שלם חוזר למלאי. עיפרון פגום או שלא חזר נספר כחסר, ונכנס לנתונים של הקורס.' }),
  ]), [
    h('button', { class: 'big-btn', type: 'button', on: { click: () => done('returned') } }, ['חזר שלם']),
    h('button', { class: 'big-btn o', type: 'button', on: { click: () => done('damaged') } }, ['חזר פגום']),
    h('button', { class: 'big-btn r', type: 'button', on: { click: () => done('lost') } }, ['לא חזר']),
    h('button', { class: 'ghost', type: 'button', on: { click: closeModal } }, ['ביטול']),
  ]);
}
function pushStock() { postRemote({ action: 'setStock', pin: ADMIN_PIN, stock: store.stock, config: store.config }); }
function copyText(t, ok) { if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast(ok), () => toast('לא הצלחתי להעתיק')); }

// ---------- נתונים נסתרים ----------

function countBy(arr, f) { const m = {}; arr.forEach(x => { const k = f(x); if (k === undefined || k === '' || k === null) return; m[k] = (m[k] || 0) + 1; }); return m; }
function sumBy(arr, f, v) { const m = {}; arr.forEach(x => { const k = f(x); m[k] = (m[k] || 0) + (Number(v(x)) || 0); }); return m; }
function topN(m, n) { return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n || 10); }
const person = e => e.name + ' (' + e.role + ')';

function analyze(ev) {
  const marks = ev.filter(e => e.type === 'mark');
  const picks = ev.filter(e => e.type === 'pick');
  const draws = ev.filter(e => e.type === 'draw' && e.code);
  const logins = ev.filter(e => e.type === 'login');
  const outs = ev.filter(e => e.type === 'logout');
  // מי משתמשת מתי
  const users = {};
  ev.forEach(e => {
    if (!e.name) return;
    const k = person(e), d = new Date(e.ts);
    const u = users[k] = users[k] || { name: k, sessions: 0, first: d, last: d, hours: {}, minutes: 0, marks: 0, picks: 0, strokes: 0, device: {} };
    if (d < u.first) u.first = d; if (d > u.last) u.last = d;
    if (!isNaN(d)) u.hours[d.getHours()] = (u.hours[d.getHours()] || 0) + 1;
    if (e.type === 'login') u.sessions++;
    if (e.type === 'logout') u.minutes += (Number(e.duration) || 0) / 60;
    if (e.type === 'mark') u.marks++;
    if (e.type === 'pick') u.picks++;
    if (e.type === 'draw') u.strokes += Number(e.strokes) || 0;
    if (e.device) u.device[e.device] = 1;
  });
  return { marks, picks, draws, logins, outs, users: Object.values(users) };
}

// כל ההשאלות מתוך האירועים, עם התוצאה שלהן: חזר שלם, חזר פגום, לא חזר, או עדיין פתוחה
const RESULT_HE = { returned: 'חזר שלם', damaged: 'חזר פגום', lost: 'לא חזר', open: 'עדיין בהשאלה' };
function loansFrom(ev) {
  const rets = {};
  ev.filter(e => e.type === 'return').forEach(r => { rets[r.loanTs] = r; });
  return ev.filter(e => e.type === 'mark' && e.status === 'loan' && !+e.repeat).map(e => {
    const r = rets[e.ts];
    const end = r ? new Date(r.ts) : new Date();
    const days = Math.max(0, (end - new Date(e.ts)) / 864e5);
    return { code: +e.code, to: e.borrower || '', by: e.name, role: e.role, course: e.course || '—', ts: e.ts, result: r ? r.status : 'open', days, late: !r && days > LOAN_DAYS };
  });
}
// סיכום לפי מפתח (קורס או שם): כמה הושאלו, כמה חזרו, ואחוז השמירה על הציוד
function careBy(loans, key) {
  const m = {};
  loans.forEach(l => {
    const k = l[key] || '—';
    const o = m[k] = m[k] || { k, total: 0, returned: 0, damaged: 0, lost: 0, open: 0, late: 0, days: 0 };
    o.total++; o[l.result]++; if (l.late) o.late++;
    if (l.result !== 'open') o.days += l.days;
  });
  return Object.values(m).map(o => {
    const closed = o.returned + o.damaged + o.lost;
    o.rate = closed ? Math.round(o.returned / closed * 100) : null;   // אחוז שחזרו שלמים מתוך מה שנסגר
    o.avg = closed ? o.days / closed : null;
    return o;
  }).sort((a, b) => (b.rate == null ? -1 : b.rate) - (a.rate == null ? -1 : a.rate) || b.total - a.total);
}
function careRowsOf(list) {
  return list.map(o => [o.k, o.total, o.returned, o.damaged, o.lost, o.open, o.rate == null ? '—' : o.rate + '%',
    (o.avg == null ? '' : 'בממוצע ' + o.avg.toFixed(1) + ' ימים') + (o.late ? (o.avg == null ? '' : ' · ') + o.late + ' באיחור (מעל ' + LOAN_DAYS + ' ימים)' : '')]);
}

function adminData() {
  const ev = adminEvents, A = analyze(ev);
  const fmt = d => isNaN(d) ? '' : d.toLocaleDateString('he-IL') + ' ' + d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
  const avgMin = A.outs.length ? A.outs.reduce((a, e) => a + (Number(e.duration) || 0), 0) / A.outs.length / 60 : 0;

  const kpi = h('div', { class: 'kpis' }, [
    ['משתמשות', A.users.length], ['כניסות', A.logins.length], ['סימונים', A.marks.length], ['נגיעות בגוונים', A.picks.length], ['ציורים שהועלו', ev.filter(e => e.type === 'upload').length],
    ['קווים בדף הטסטים', A.draws.reduce((a, e) => a + (Number(e.strokes) || 0), 0)], ['דקות בממוצע לכניסה', avgMin.toFixed(1)],
  ].map(([l, v]) => h('div', { class: 'kpi' }, [h('b', { text: v }), h('span', { text: l })])));

  // פעילות לפי תאריך (30 הימים האחרונים)
  const byDate = {};
  ev.forEach(e => { const d = new Date(e.ts); if (isNaN(d)) return; const k = d.toISOString().slice(0, 10); byDate[k] = (byDate[k] || 0) + 1; });
  const days = [];
  for (let i = 29; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5); const k = d.toISOString().slice(0, 10); days.push([d.getDate() + '.' + (d.getMonth() + 1), byDate[k] || 0]); }

  // סטטוסים
  const st = countBy(A.marks, e => e.status);
  const statusDonut = donut(['missing', 'half', 'loan'].map(s => [STATUS[s].short, st[s] || 0, STATUS[s].color]));

  // פריטים
  const markBy = countBy(A.marks, e => e.code), pickBy = countBy(A.picks, e => e.code);
  const strokeBy = sumBy(A.draws, e => e.code, e => e.strokes);
  const popular = topN(markBy, 10).map(([c, n]) => [swatch(+c), n, pencilByCode[c] ? pencilByCode[c].hex : '#999']);
  const picked = topN(pickBy, 12).map(([c, n]) => [swatch(+c), n, pencilByCode[c] ? pencilByCode[c].hex : '#999', isActive(+c) ? '' : 'לא בסט']);
  const drawn = topN(strokeBy, 10).map(([c, n]) => [swatch(+c), n, pencilByCode[c] ? pencilByCode[c].hex : '#999']);
  const notInSet = topN(countBy(A.picks.filter(e => !isActive(+e.code)), e => e.code), 10).map(([c, n]) => [swatch(+c), n, 'נגיעות – אולי כדאי להזמין']);
  const unused = SET36.filter(c => !markBy[c] && !pickBy[c] && !strokeBy[c]).map(c => [swatch(c), 'אף פעולה']);
  const toolUse = sumBy(A.draws, e => e.tool, e => e.strokes);

  // השאלות
  const loanRows = [];
  PENCILS.forEach(([code]) => (store.stock[code].loans || []).forEach(l => loanRows.push([swatch(code), l.to, l.course || '—', 'סימנה: ' + l.by + ' · ' + new Date(l.ts).toLocaleDateString('he-IL')])));
  const L = loansFrom(ev);
  const byCourse = careBy(L, 'course'), byPerson = careBy(L, 'to');
  const lectLoans = careBy(L.filter(l => l.role === 'מרצה'), 'by');

  // קורסים, נקודות, מרצות
  const courseLogins = countBy(A.logins, e => e.course);
  const pts = sumBy(ev, person, e => e.points);
  const lect = ev.filter(e => e.role === 'מרצה' && e.type !== 'logout');
  const palette = SET36.map(c => pencilByCode[c].hex);

  // מי משתמשת מתי
  const usageRows = A.users.sort((a, b) => b.sessions - a.sessions).map(u => {
    const hr = topN(u.hours, 1)[0];
    return [u.name, u.sessions, u.minutes.toFixed(0), hr ? hr[0] + ':00' : '', fmt(u.last), Object.keys(u.device).join(', ') + ' · ' + u.marks + ' סימונים, ' + u.picks + ' נגיעות, ' + u.strokes + ' קווים'];
  });

  // חריגים
  const perUser = countBy(A.marks, person);
  const vals = Object.values(perUser);
  const mean = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
  const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / (vals.length || 1));
  const repeats = countBy(A.marks.filter(m => +m.repeat), person);
  const outRows = Object.entries(perUser).filter(([, n]) => n >= 5 && (n > mean + 2 * sd || n > mean * 2.5))
    .sort((a, b) => b[1] - a[1]).map(([p, n]) => [p, n, 'ממוצע ' + mean.toFixed(1) + (repeats[p] ? ' · סימונים חוזרים ' + repeats[p] : '')]);
  const repRows = topN(repeats, 10).filter(([p]) => !outRows.some(r => r[0] === p)).map(([p, n]) => [p, perUser[p], n + ' סימונים חוזרים']);

  const students = new Set(A.marks.filter(e => e.role === 'סטודנטית').map(e => e.name));


  ui.adminBody.append(
    h('p', { class: 'hint pad', text: 'מקור הנתונים: ' + (remote() ? 'גיליון Google (כל המכשירים)' : 'המכשיר הזה בלבד') + ' · ' + ev.length + ' אירועים' }),
    section('תמונת מצב', kpi),
    section('פעילות ב-30 הימים האחרונים', columns(days, 'var(--blue)')),
    section('מי משתמשת באפליקציה ומתי', heatmap(ev), h('p', { class: 'hint', text: 'כל משבצת היא שעה ביום בשבוע. ככל שהיא כהה יותר, היו בה יותר פעולות.' }),
      table(['שם', 'כניסות', 'דקות', 'שעה נפוצה', 'פעם אחרונה', 'הערות'], usageRows)),
    section('סוגי הסימונים', statusDonut),
    section('אילו פריטים פופולריים (סימונים ברמזור)', barChart(popular)),
    section('באילו גוונים נוגעות הכי הרבה (כולל 120)', barChart(picked)),
    section('גוונים שלא בסט ומעניינים משתמשות', table(['גוון', 'נגיעות', 'הערות'], notInSet)),
    section('דף הטסטים: באילו גוונים ציירו', barChart(drawn, ' קווים'), donut(Object.entries(toolUse).map(([t, v], i) => [t, v, ['#5469af', '#e3496e', '#999'][i % 3]]))),
    section('אילו פריטים לא בשימוש (מתוך הסט)', table(['גוון', 'הערות'], unused)),
    section('אילו עפרונות בהשאלה ואצל מי', table(['גוון', 'אצל', 'קורס', 'הערות'], loanRows)),
    section('איזה קורס שומר על הציוד',
      h('p', { class: 'hint', text: 'כל השאלה נרשמת על הקורס שממנו יצא העיפרון. "שמירה" = כמה אחוז מההשאלות שנסגרו חזרו שלמות. השאלה שעדיין פתוחה לא נספרת באחוז, אבל אחרי ' + LOAN_DAYS + ' ימים היא מסומנת באיחור.' }),
      barChart(byCourse.filter(o => o.rate != null).map((o, i) => [o.k, o.rate, palette[(i * 5 + 1) % 36], o.total + ' השאלות']), '%'),
      table(['קורס', 'הושאלו', 'חזרו שלמים', 'חזרו פגומים', 'לא חזרו', 'פתוחות', 'שמירה', 'הערות'], careRowsOf(byCourse)),
      donut(['returned', 'damaged', 'lost', 'open'].map((k, i) => [RESULT_HE[k], L.filter(l => l.result === k).length, ['#1fae5b', '#f28c10', '#e23b3b', '#9aa3ad'][i]]))),
    section('באיזה קורס נכנסים יותר למשחק', barChart(topN(courseLogins, 10).map(([c, n], i) => [c, n, palette[(i * 5) % 36]]), ' כניסות')),
    section('המשתמשות עם הכי הרבה נקודות', barChart(topN(pts, 10).map(([p, n], i) => [p, n, palette[(i * 7 + 3) % 36]]), ' נק׳')),
    section('המרצות הפעילות ביותר', barChart(topN(countBy(lect, e => e.name), 10).map(([n, c], i) => [n, c, palette[(i * 11 + 9) % 36]]), ' פעולות')),
    section('מידע חריג – מי מסמנת הרבה יותר מאחרות', table(['שם', 'סימונים', 'הערות'], outRows.concat(repRows))),
    section('מי שומרת על הציוד – לפי מי שהעיפרון היה אצלה',
      table(['שם', 'הושאלו', 'חזרו שלמים', 'חזרו פגומים', 'לא חזרו', 'פתוחות', 'שמירה', 'הערות'], careRowsOf(byPerson))),
    section('מרצות – השאלות שהן רשמו',
      h('p', { class: 'hint', text: 'השאלות שמרצה סימנה בקורס שלה, ומה קרה איתן.' }),
      table(['מרצה', 'הושאלו', 'חזרו שלמים', 'חזרו פגומים', 'לא חזרו', 'פתוחות', 'שמירה', 'הערות'], careRowsOf(lectLoans))),
    section('שאלות פתוחות',
      h('p', { text: 'סטודנטיות שהשתמשו בסטים: ' + students.size }),
      h('p', { class: 'hint', text: 'הנתונים על שמירת ציוד מבוססים רק על השאלות שסומנו באפליקציה, ועל ההחזרות שנרשמו בדף הבקרה.' })),
    section('ייצוא',
      h('button', { class: 'big-btn', type: 'button', on: { click: () => exportExcel(ev) } }, ['ייצוא כל הנתונים לאקסל (xlsx)']),
      h('button', { class: 'small', type: 'button', on: { click: () => downloadCsv(ev) } }, ['ייצוא CSV'])),
  );
}

// ---------- ייצוא לאקסל ----------

const EXPORT_COLS = [['ts', 'חותמת זמן'], ['date', 'תאריך'], ['time', 'שעה'], ['weekday', 'יום'], ['type', 'סוג'], ['name', 'שם'], ['role', 'תפקיד'], ['course', 'קורס'], ['code', 'קוד'], ['colorHe', 'גוון'], ['status', 'סימון'], ['borrower', 'אצל מי'], ['points', 'נקודות'], ['repeat', 'חוזר'], ['view', 'תצוגה'], ['tool', 'כלי'], ['strokes', 'קווים'], ['duration', 'משך (שניות)'], ['device', 'מכשיר'], ['codes', 'גוונים בציור'], ['rule', 'פרמטר ניקוד'], ['loanTs', 'תחילת ההשאלה'], ['days', 'ימים בהשאלה'], ['sid', 'מזהה כניסה']];
const TYPE_HE = { return: 'החזרה', score: 'נקודות', avatar: 'תמונת פרופיל', upload: 'העלאת ציור', login: 'כניסה', logout: 'יציאה', mark: 'סימון', pick: 'נגיעה בגוון', draw: 'ציור', view: 'תצוגה' };

function exportExcel(ev) {
  toast('מכין קובץ אקסל…');
  loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js').then(() => {
    const A = analyze(ev);
    const wb = XLSX.utils.book_new();
    const add = (name, rows) => { const ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = rows[0].map(() => ({ wch: 16 })); XLSX.utils.book_append_sheet(wb, ws, name); };
    add('אירועים', [EXPORT_COLS.map(c => c[1]), ...ev.map(e => EXPORT_COLS.map(([k]) => k === 'type' ? (TYPE_HE[e[k]] || e[k]) : k === 'status' ? (STATUS[e[k]] ? STATUS[e[k]].short : RESULT_HE[e[k]] || e[k] || '') : (e[k] === undefined ? '' : e[k])))]);
    const mb = countBy(A.marks, e => e.code), pb = countBy(A.picks, e => e.code), sb = sumBy(A.draws, e => e.code, e => e.strokes);
    add('גוונים', [['מס.', 'קוד', 'גוון', 'שם באנגלית', 'עמידות לאור', 'בסט', 'במלאי', 'חסר', 'חצי', 'בהשאלה', 'סימונים', 'נגיעות', 'קווים בדף טסטים', 'הערות'],
      ...PENCILS.map((p, i) => { const s = store.stock[p[0]]; return [i + 1, p[0], p[1], p[2], '★'.repeat(p[4]), isActive(p[0]) ? 'כן' : 'לא', s.qty, s.missing, s.half, (s.loans || []).map(l => l.to).join(', '), mb[p[0]] || 0, pb[p[0]] || 0, sb[p[0]] || 0, '']; })]);
    const careHead = ['מס.', 'שם', 'הושאלו', 'חזרו שלמים', 'חזרו פגומים', 'לא חזרו', 'פתוחות', 'שמירה %', 'ימים בממוצע', 'הערות'];
    const careRowsX = list => list.map((o, i) => [i + 1, o.k, o.total, o.returned, o.damaged, o.lost, o.open, o.rate == null ? '' : o.rate, o.avg == null ? '' : +o.avg.toFixed(1), o.late ? o.late + ' באיחור' : '']);
    const LL = loansFrom(ev);
    add('השאלות', [['מס.', 'קוד', 'גוון', 'אצל', 'קורס', 'סימנה', 'תפקיד', 'תחילת ההשאלה', 'ימים', 'תוצאה', 'הערות'],
      ...LL.map((l, i) => [i + 1, l.code, pencilByCode[l.code] ? pencilByCode[l.code].he : '', l.to, l.course, l.by, l.role, new Date(l.ts).toLocaleString('he-IL'), +l.days.toFixed(1), RESULT_HE[l.result], l.late ? 'באיחור' : ''])]);
    add('שמירה לפי קורס', [careHead.map(x => x === 'שם' ? 'קורס' : x), ...careRowsX(careBy(LL, 'course'))]);
    add('שמירה לפי שם', [careHead, ...careRowsX(careBy(LL, 'to'))]);
    add('משתמשות', [['מס.', 'שם', 'כניסות', 'דקות', 'סימונים', 'נגיעות', 'קווים', 'פעם ראשונה', 'פעם אחרונה', 'הערות'],
      ...A.users.map((u, i) => [i + 1, u.name, u.sessions, Math.round(u.minutes), u.marks, u.picks, u.strokes, u.first.toLocaleString('he-IL'), u.last.toLocaleString('he-IL'), Object.keys(u.device).join(', ')])]);
    wb.Workbook = { Views: [{ RTL: true }] };
    XLSX.writeFile(wb, 'ramzor-data.xlsx');
  }).catch(() => toast('לא הצלחתי לטעון את ספריית האקסל'));
}
function downloadCsv(ev) {
  const esc = v => '"' + String(v === undefined ? '' : v).replace(/"/g, '""') + '"';
  const csv = '﻿' + EXPORT_COLS.map(c => c[1]).join(',') + '\n' + ev.map(e => EXPORT_COLS.map(([k]) => esc(e[k])).join(',')).join('\n');
  const a = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'ramzor-data.csv' });
  document.body.appendChild(a); a.click(); a.remove();
}

// ---------- שיטת הניקוד ----------

function adminScore() {
  const list = rules().map(r => Object.assign({}, r));
  const save = () => { store.config.scoring = JSON.stringify(list); saveStore(); pushStock(); };
  const num = (r, k, min) => h('input', { type: 'number', min: min || 0, value: r[k] == null ? '' : r[k], class: 'num', on: { change: e => { r[k] = Math.max(min || 0, parseInt(e.target.value) || 0); save(); toast('נשמר'); } } });
  const rows = list.map((r, i) => {
    const cat = RULES[r.key];
    const on = h('input', { type: 'checkbox', 'aria-label': 'פעיל' });
    on.checked = !!r.on;
    on.addEventListener('change', () => { r.on = on.checked; save(); });
    const name = h('input', { value: r.name, class: 'wide', on: { change: e => { r.name = e.target.value.trim() || cat.name; save(); } } });
    const del = h('button', { class: 'small danger', type: 'button', on: { click: () => { list.splice(i, 1); save(); renderAdmin(); } } }, ['הסרה']);
    const fld = (label, el) => h('label', { class: 'rf' }, [h('span', { text: label }), el]);
    return h('div', { class: 'rule' + (r.on ? '' : ' off') }, [
      h('div', { class: 'rule-top' }, [h('b', { class: 'rno', text: i + 1 }), on, name, del]),
      h('p', { class: 'hint', text: cat.when }),
      h('div', { class: 'rule-nums' }, [fld('נקודות', num(r, 'points')), cat.every ? fld('כל כמה משיכות', num(r, 'every', 1)) : null, fld('מקסימום ביום', num(r, 'cap'))]),
    ]);
  });
  const missingKeys = Object.keys(RULES).filter(k => !list.some(r => r.key === k));
  const sel = h('select', {}, missingKeys.map(k => h('option', { value: k, text: RULES[k].name + ' – ' + RULES[k].when })));
  const add = h('button', { class: 'big-btn', type: 'button', on: { click: () => {
    const k = sel.value; if (!k) return;
    list.push(Object.assign({ key: k, on: true }, RULES[k])); save(); renderAdmin(); toast('הפרמטר נוסף');
  } } }, ['הוספת פרמטר']);
  const reset = h('button', { class: 'small', type: 'button', on: { click: () => { delete store.config.scoring; saveStore(); pushStock(); renderAdmin(); toast('הניקוד חזר לברירת המחדל'); } } }, ['חזרה לברירת המחדל']);

  // כמה נקודות חולקו בפועל לפי כל פרמטר
  const given = {};
  adminEvents.forEach(e => {
    const p = Number(e.points) || 0; if (!p) return;
    const k = e.type === 'score' ? e.rule : e.type === 'mark' ? e.status : e.type === 'login' ? 'daily' : e.type;
    given[k] = (given[k] || 0) + p;
  });
  const palette = SET36.map(c => pencilByCode[c].hex);

  ui.adminBody.append(
    section('שיטת הניקוד', h('p', { class: 'hint', text: 'כל שינוי נשמר מיד ומגיע לכל הטלפונים (כשהגיליון מחובר). "מקסימום ביום" 0 = בלי הגבלה. "כל כמה" = אחרי כמה משיכות מקבלים את הנקודות.' }),
      h('div', { class: 'rules' }, rows)),
    section('הוספת פרמטר', missingKeys.length ? sel : h('p', { class: 'hint', text: 'כל הפרמטרים כבר ברשימה' }), missingKeys.length ? add : null, reset),
    section('כללים קבועים',
      h('p', { text: 'סימון של אותו גוון באותו צבע תוך ' + REPEAT_BLOCK_MIN + ' דקות נרשם בלי נקודות, ומופיע בנתונים החריגים.' }),
      h('p', { text: 'הנקודות של כל משתמשת הן סכום הנקודות על כל הפעולות שלה, והן קובעות את המקום בפודיום.' })),
    section('רמות', table(['רמה', 'מ-', 'הערות'], LEVELS.map(([p, n], i) => [n, p + ' נקודות', i === LEVELS.length - 1 ? 'הרמה הגבוהה' : '']))),
    section('נקודות שחולקו לפי פרמטר', barChart(topN(given, 20).map(([k, v], i) => [RULES[k] ? (list.find(r => r.key === k) || RULES[k]).name : k, v, palette[(i * 5 + 2) % 36]]), ' נק׳')),
  );
}

// ---------- ניהול קיר הציורים ----------

function adminWall() {
  const items = wallItems();
  const del = d => {
    const local = readLS(LS.gallery, []).filter(x => x.id !== d.id);
    writeLS(LS.gallery, local);
    if (gallery) gallery = gallery.filter(x => x.id !== d.id);
    postRemote({ action: 'deleteDrawing', pin: ADMIN_PIN, id: d.id });
    renderAdmin(); renderWall(); toast('הציור הוסר מהקיר');
  };
  const rows = items.map(d => [h('img', { src: d.img, class: 'thumb', alt: '' }), d.title || '—', d.name + ' (' + d.role + ')', new Date(d.ts).toLocaleString('he-IL'),
    h('button', { class: 'small danger', type: 'button', on: { click: () => openModal('הסרת ציור מהקיר', h('p', { text: 'הציור של ' + d.name + ' יוסר מהקיר בדף הראשון. אי אפשר לבטל.' }), [
      h('button', { class: 'big-btn r', type: 'button', on: { click: () => { closeModal(); del(d); } } }, ['הסרה']),
      h('button', { class: 'ghost', type: 'button', on: { click: closeModal } }, ['ביטול'])]) } }, ['הסרה'])]);
  ui.adminBody.append(section('ציורים בקיר (' + items.length + ')', table(['ציור', 'שם הציור', 'ציירה', 'מתי', 'הערות'], rows)));
}

// ---------- QR ושליחת קישור ----------

function adminShare() {
  const base = location.href.split('?')[0].split('#')[0];
  const urlInp = h('input', { value: readLS('ramzor_qr_base', base), placeholder: 'כתובת האפליקציה' });
  const courseInp = h('input', { placeholder: 'שם הקורס (לא חובה)', list: 'courses' });
  const link = () => { writeLS('ramzor_qr_base', urlInp.value.trim()); return urlInp.value.trim() + (courseInp.value.trim() ? '?course=' + encodeURIComponent(courseInp.value.trim()) : ''); };
  const msg = () => 'הצטרפי לרמזור הזמנת ציוד – עפרונות צבעי מים: ' + link();
  const box = h('div', { class: 'qrbox' });
  const linkTxt = h('p', { class: 'hint ltr' });
  const makeQr = () => {
    const u = link(); box.innerHTML = ''; linkTxt.textContent = u;
    if (!window.QRCode) { toast('ספריית ה-QR עוד נטענת, נסו שוב'); return; }
    new QRCode(box, { text: u, width: 220, height: 220 });
  };
  const dlQr = h('button', { class: 'small', type: 'button', on: { click: () => {
    const img = box.querySelector('img') || box.querySelector('canvas'); if (!img) return;
    const a = h('a', { href: img.src || img.toDataURL(), download: 'ramzor-qr.png' }); document.body.appendChild(a); a.click(); a.remove();
  } } }, ['הורדת תמונת QR']);
  const enc = s => encodeURIComponent(s);
  const shareBtns = h('div', { class: 'share' }, [
    h('button', { class: 'small', type: 'button', on: { click: () => copyText(link(), 'הקישור הועתק') } }, ['העתקת הקישור']),
    h('a', { class: 'small wa', target: '_blank', rel: 'noopener', on: { click: e => { e.currentTarget.href = 'https://wa.me/?text=' + enc(msg()); } }, href: '#' }, ['שליחה בוואטסאפ']),
    h('a', { class: 'small', on: { click: e => { e.currentTarget.href = 'sms:?&body=' + enc(msg()); } }, href: '#' }, ['שליחה ב-SMS']),
    h('a', { class: 'small', on: { click: e => { e.currentTarget.href = 'mailto:?subject=' + enc('רמזור הזמנת ציוד') + '&body=' + enc(msg()); } }, href: '#' }, ['שליחה במייל']),
    navigator.share ? h('button', { class: 'small', type: 'button', on: { click: () => navigator.share({ title: 'רמזור הזמנת ציוד', text: msg(), url: link() }).catch(() => {}) } }, ['שיתוף מהטלפון…']) : null,
  ]);
  ui.adminBody.append(
    section('הכתובת שנשלחת',
      h('p', { class: 'hint', text: 'בעורך של p5 הכתובת כאן היא של העורך. הדביקו את הכתובת הציבורית של האפליקציה (קישור Share › Fullscreen או GitHub Pages).' }),
      h('label', { text: 'כתובת' }), urlInp,
      h('label', { text: 'קורס – יתמלא אוטומטית בכניסה' }), courseInp),
    section('שליחת קישור לנייד', shareBtns, h('p', { class: 'hint', text: 'הקישור נפתח ישר במסך הכניסה, עם שם הקורס.' })),
    section('קוד QR', h('button', { class: 'big-btn', type: 'button', on: { click: makeQr } }, ['יצירת QR']), box, linkTxt, dlQr),
  );
}

// ---------- הגדרות ----------

function adminSettings() {
  const urlInp = h('input', { value: readLS(LS.url, '') || SHEETS_URL, placeholder: 'https://script.google.com/macros/s/…/exec', class: 'ltr' });
  const status = h('p', { class: 'hint', text: remote() ? 'מחובר לגיליון' : 'לא מחובר – הנתונים נשמרים רק במכשיר הזה' });
  const test = () => {
    writeLS(LS.url, urlInp.value.trim());
    if (!remote()) { status.textContent = 'הכתובת צריכה להתחיל ב-https://'; return; }
    status.textContent = 'בודק…';
    getRemote({ action: 'ping' }).then(d => { status.textContent = d && d.app === 'ramzor' ? '✓ החיבור עובד' : 'התקבלה תשובה לא צפויה'; syncFromServer(); })
      .catch(() => { status.textContent = '✗ אין חיבור. בדקו שהפריסה היא "Anyone" ושהכתובת מסתיימת ב-/exec'; });
  };
  const upload = h('button', { class: 'small', type: 'button', on: { click: () => {
    if (!remote()) return toast('קודם צריך לחבר גיליון');
    postRemote({ action: 'import', pin: ADMIN_PIN, events: store.events, stock: store.stock, config: store.config }).then(() => toast('הנתונים מהמכשיר נשלחו לגיליון'));
  } } }, ['העלאת הנתונים מהמכשיר הזה לגיליון']);
  const wipe = h('button', { class: 'small danger', type: 'button', on: { click: () => openModal('איפוס הנתונים במכשיר', h('p', { text: 'כל הסימונים, הנקודות והמלאי שנשמרו במכשיר הזה יימחקו. הגיליון לא ישתנה. אי אפשר לבטל.' }), [
    h('button', { class: 'big-btn r', type: 'button', on: { click: () => { [LS.store, LS.pts, LS.recent, LS.lastDay].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} }); store = loadStore(); closeModal(); renderAdmin(); toast('הנתונים במכשיר אופסו'); } } }, ['מחיקה']),
    h('button', { class: 'ghost', type: 'button', on: { click: closeModal } }, ['ביטול'])]) } }, ['איפוס הנתונים במכשיר']);
  ui.adminBody.append(
    section('חיבור ל-Google Sheets', h('label', { text: 'כתובת ה-Web App' }), urlInp, h('button', { class: 'big-btn', type: 'button', on: { click: test } }, ['שמירה ובדיקה']), status, upload),
    section('תחזוקה', wipe),
  );
}

// =====================================================================
//  עיצוב
// =====================================================================

function injectStyle() {
  const css = `
  @import url('https://fonts.googleapis.com/css2?family=Rubik:wght@400;600;800&display=swap');
  :root{--tin:#1f3a2f;--tin2:#163026;--cream:#efe7cc;--ink:#1d1d1f;--g:#1fae5b;--o:#f28c10;--r:#e23b3b;--blue:#5469af;--line:rgba(60,50,30,.14);--card:rgba(250,246,234,.86)}
  *{box-sizing:border-box;min-width:0}
  html,body{margin:0;color:var(--ink);font-family:Rubik,system-ui,Arial,sans-serif;direction:rtl}
  body{background:radial-gradient(120% 90% at 50% 40%,#28483a,var(--tin2));min-height:100vh}
  .sheet-bg{position:fixed;top:0;bottom:0;left:50%;width:min(1180px,100vw);transform:translateX(-50%);background:#f6f1e2 var(--sheet) center/cover no-repeat;z-index:-1;box-shadow:0 0 0 6px var(--tin),0 0 0 7px #cbbf94,0 0 40px rgba(0,0,0,.5)}
  @media(min-width:1200px){.sheet-bg{top:10px;bottom:10px;border-radius:6px}}
  #fx{position:fixed;inset:0;pointer-events:none;z-index:60}
  #app{max-width:1180px;margin:0 auto;min-height:100vh}
  .paper{background-color:var(--card);background-image:var(--paper);background-blend-mode:multiply}
  .screen{display:none;padding-bottom:70px}.screen.on{display:block}
  button{font-family:inherit;cursor:pointer;color:inherit}
  input,select{font-family:inherit;font-size:16px;width:100%;padding:12px;border:2px solid var(--line);border-radius:12px;background:#fffdf8;color:var(--ink)}
  input:focus,select:focus,button:focus-visible{outline:2px solid #1d1d1f;outline-offset:1px}
  label{display:block;font-weight:600;margin:14px 0 6px;font-size:14px}
  .ltr{direction:ltr;text-align:left}
  .logo{display:inline-flex;flex-direction:column;gap:3px;background:#111;padding:5px;border-radius:9px;flex:none;cursor:pointer}
  .logo i{width:11px;height:11px;border-radius:50%;display:block}
  .logo .lr{background:var(--r)}.logo .lo{background:var(--o)}.logo .lg{background:var(--g)}
  .logo.big{padding:10px;gap:8px;border-radius:18px;cursor:default}.logo.big i{width:34px;height:34px;box-shadow:0 0 18px currentColor}
  .logo.big .lr{color:var(--r);animation:blink 3s infinite}.logo.big .lo{color:var(--o);animation:blink 3s 1s infinite}.logo.big .lg{color:var(--g);animation:blink 3s 2s infinite}
  @keyframes blink{0%,30%{opacity:1}35%,100%{opacity:.35}}
  .hero{text-align:center;padding:40px 20px 10px}.pencils{display:flex;flex-direction:column;align-items:center;gap:0;margin-top:14px}.pencils svg{max-width:80vw;height:auto;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}.hero h1{margin:16px 0 4px;font-size:32px;font-weight:800}.hero p{margin:0;opacity:.75}
  .card{max-width:520px;margin:16px auto;padding:18px;border-radius:20px;box-shadow:0 4px 20px rgba(0,0,0,.08)}
  #entry .card{margin:16px}
  @media(min-width:560px){#entry .card{margin:16px auto}}
  .segs{display:flex;gap:8px}.seg{flex:1;padding:12px;border:2px solid var(--line);background:#fffdf8;border-radius:12px;font-size:16px;font-weight:600}
  .seg.on{background:var(--tin);color:var(--cream);border-color:var(--tin)}
  .big-btn{display:block;width:100%;margin-top:14px;padding:14px;border:0;border-radius:14px;background:var(--tin);color:var(--cream);font-size:17px;font-weight:800}
  .big-btn.r{background:var(--r)}.big-btn.o{background:var(--o)}.late{color:var(--r)}
  .ghost{display:block;width:100%;margin-top:8px;padding:12px;border:0;background:none;font-size:16px;color:#666}
  .hint{font-size:13px;opacity:.7;margin:8px 0 0}.pad{padding:0 4px}
  header.top{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:10px;padding:8px 12px;background:var(--tin);color:var(--cream);border-bottom:2px solid #cbbf94}
  .ttl{flex:1}.ttl b{display:block;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pts{background:#f2c94c;color:#1d1d1f;font-weight:800;border-radius:20px;padding:5px 10px;font-size:15px;white-space:nowrap}
  .icon{background:none;border:0;color:var(--cream);font-size:22px;padding:4px;min-width:36px;min-height:36px}.icon.dark{color:var(--ink)}
  .door{display:flex;flex-direction:column;align-items:center;gap:1px;background:none;border:0;color:var(--cream);padding:2px 4px;font-size:11px}
  .door b{font-weight:600}.door:hover svg path:nth-child(2){transform:skewY(-8deg);transform-origin:7px 4px}
  .layout{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;padding:12px}
  @media(min-width:960px){.layout{grid-template-columns:minmax(0,1fr) 380px}.side{position:sticky;top:64px;align-self:start;max-height:calc(100vh - 76px);overflow:auto}}
  .dot{width:12px;height:12px;border-radius:50%;display:inline-block}.dot.g{background:var(--g)}.dot.o{background:var(--o)}.dot.r{background:var(--r)}
  .tools{padding:10px 12px;margin:8px 0;border-radius:14px}.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center}
  .chip{border:2px solid var(--line);background:#fffdf8;border-radius:20px;padding:6px 12px;font-size:14px;font-weight:600;min-height:36px}.chip.on{background:var(--tin);color:var(--cream);border-color:var(--tin)}
  .sep{width:1px;height:22px;background:var(--line);margin:0 4px}
  .list{border-radius:14px;overflow:hidden;box-shadow:0 2px 14px rgba(0,0,0,.07)}
  .row{position:relative;display:flex;align-items:center;gap:8px;padding:12px 12px;min-height:84px;background:#fbf8f1 var(--paper);border-bottom:1px solid var(--line);cursor:pointer}
  .row.picked{box-shadow:inset 0 0 0 3px #1d1d1f}
  .swatch{position:absolute;top:4px;bottom:4px;right:4px;left:150px;pointer-events:none}.row.off .swatch{left:4px}
  .swatch i{position:absolute;inset:0;background-color:var(--c)}
  .swatch .wash{background-image:var(--paper);background-blend-mode:multiply;opacity:.92;-webkit-mask:var(--m) center/100% 100% no-repeat;mask:var(--m) center/100% 100% no-repeat}
  .swatch .hatch{-webkit-mask:var(--h) center/100% 100% no-repeat;mask:var(--h) center/100% 100% no-repeat}
  .info{position:relative;flex:1;padding-right:6px;text-shadow:0 0 6px var(--c),0 0 3px var(--c)}.he{font-weight:800;font-size:16px}.code{font-weight:600;opacity:.8;font-size:13px}
  .en{font-size:12px;opacity:.85;direction:ltr;text-align:right}
  .meta{display:flex;gap:8px;align-items:center;margin-top:2px}
  .stars{color:#c9930a;font-size:12px;letter-spacing:1px;background:rgba(255,253,246,.92);border-radius:8px;padding:0 6px;line-height:18px}.stars i{font-style:normal;color:rgba(0,0,0,.18);text-shadow:none}
  .tag{font-size:11px;font-weight:600;background:rgba(255,255,255,.85);color:#1d1d1f;border-radius:8px;padding:1px 7px}
  .btns{position:relative;display:flex;gap:6px;flex:none}
  .tl{width:44px;height:44px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);color:#fff;font-size:10px;font-weight:800;padding:0;transition:transform .1s}
  .tl:active{transform:scale(.88)}.tl.g{background:var(--g)}.tl.o{background:var(--o)}.tl.r{background:var(--r)}
  .tl:disabled{opacity:.28;cursor:not-allowed;box-shadow:none}
  .empty{text-align:center;padding:30px;margin:0}
  .side{display:flex;flex-direction:column;gap:12px}
  .me-row{display:grid;grid-template-columns:minmax(0,1fr) 148px;gap:10px}
  .profile{display:flex;align-items:center;gap:10px;padding:12px;border-radius:16px}
  .avatar .rank-badge{position:absolute;bottom:-4px;left:-6px;background:var(--tin);color:var(--cream);font-style:normal;font-size:12px;font-weight:800;min-width:22px;height:22px;border-radius:11px;display:grid;place-items:center;border:2px solid var(--cream);padding:0 4px}
  .avatar{position:relative;width:58px;height:58px;flex:none;display:grid;place-items:center;font-weight:800;font-size:24px}
  .avatar::before{content:'';position:absolute;inset:0;background-color:var(--c);background-image:var(--paper);background-blend-mode:multiply;-webkit-mask:var(--b) center/100% 100% no-repeat;mask:var(--b) center/100% 100% no-repeat;border-radius:50%}
  .avatar.photo::before{display:none}.avatar.photo img{position:relative;width:100%;height:100%;object-fit:cover;border-radius:50%;box-shadow:0 0 0 2px var(--cream),0 1px 4px rgba(0,0,0,.3)}
  .avatar.mine{cursor:pointer}.avatar .cam{position:absolute;bottom:-3px;right:-4px;width:22px;height:22px;border-radius:50%;background:var(--cream);color:var(--tin);display:grid;place-items:center;box-shadow:0 1px 3px rgba(0,0,0,.3)}
  .avatar span{position:relative;color:var(--t,#fff)}.avatar::after{content:'';position:absolute;inset:2px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
  .avatar.sm{width:24px;height:24px;font-size:11px}.avatar.vacant::before{background:rgba(0,0,0,.12)}
  .who{flex:1;display:flex;flex-direction:column;gap:2px;font-size:13px}.who b{font-size:17px}.lvl{font-weight:600}
  .bar{height:8px;background:var(--line);border-radius:5px;overflow:hidden;margin-top:4px}.bar i{display:block;height:100%;background:linear-gradient(90deg,var(--g),#f2c94c);transition:width .5s}
  .rank{text-align:center;display:flex;flex-direction:column;line-height:1.1}.rank b{font-size:30px}.rank span{font-size:12px;font-weight:600}.rank small{font-size:11px;opacity:.7}
  .podium{padding:8px 8px 6px;border-radius:16px;display:flex;flex-direction:column;justify-content:flex-end}.podium .hint{font-size:10px;margin:3px 0 0;text-align:center;white-space:nowrap}
  .steps{display:flex;align-items:flex-end;justify-content:center;gap:3px}
  .step{display:flex;flex-direction:column;align-items:center;gap:2px;width:33%}.step small{font-size:10px;font-weight:600;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .block{width:100%;border-radius:5px 5px 0 0;background:#1d1d1f;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:9px;line-height:1.1}
  .block b{font-size:13px}.s1 .block{height:38px;background:#d4a017}.s2 .block{height:28px;background:#9aa3ad}.s3 .block{height:21px;background:#b87333}.s3 .block span{display:none}
  .step.me small{background:#1d1d1f;color:#fff;border-radius:8px;padding:0 6px}
  .testsheet{padding:12px;border-radius:16px;display:flex;flex-direction:column}
  .sheet-head{display:flex;align-items:center;gap:10px}.sheet-head b{font-size:16px}
  .pick{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;flex:1}.pick i{width:24px;height:24px;display:inline-block;background-color:var(--c);-webkit-mask:var(--b) center/100% 100% no-repeat;mask:var(--b) center/100% 100% no-repeat}
    .close-drawer{display:none}
  .tooltip{margin:6px 0 0;min-height:2.6em}
  .sliders{display:flex;gap:14px;margin-top:6px}.sliders label{flex:1;display:flex;align-items:center;gap:8px;margin:0;font-size:13px}.sliders input{padding:0;border:0;background:none;accent-color:var(--tin)}
  .recent{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px}.recent .hint{margin:0}
  .rc{width:28px;height:28px;border:0;padding:0;background-color:var(--c);-webkit-mask:var(--b) center/100% 100% no-repeat;mask:var(--b) center/100% 100% no-repeat}.rc.on{outline:2px solid var(--tin);outline-offset:2px}
  .wide{flex:1;min-width:0;padding:6px 8px}
  .rules{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;margin-top:10px}
  .rule{background:rgba(255,255,255,.55);border-radius:12px;padding:10px}.rule.off{opacity:.55}
  .rule-top{display:flex;align-items:center;gap:8px}.rule-top input[type=checkbox]{width:22px;height:22px;flex:none;accent-color:var(--tin)}.rule-top .small{margin:0}
  .rno{opacity:.5;font-size:13px;min-width:1.2em}.rule .hint{margin:6px 0}
  .rule-nums{display:flex;flex-wrap:wrap;gap:10px}.rf{display:flex;align-items:center;gap:6px;margin:0;font-size:13px;font-weight:600}
  .big-btn.upload{margin-top:10px;padding:11px;font-size:15px}
  .wall{max-width:900px;margin:26px auto 0;padding:0 16px}.wall h2{margin:0;font-size:24px}
  .wall>h2,.wall>.hint{display:table;background:rgba(250,246,234,.88);padding:2px 10px;border-radius:8px;margin-top:4px}
  .frames{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px;margin-top:12px}
  .frame{margin:0;background:#fffdf6;padding:8px 8px 6px;border-radius:4px;box-shadow:0 3px 10px rgba(0,0,0,.18);cursor:pointer;transition:transform .15s}
  .frame:nth-child(3n+1){transform:rotate(-1.2deg)}.frame:nth-child(3n+2){transform:rotate(.9deg)}.frame:hover{transform:rotate(0) scale(1.03)}
  .frame img{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:2px;background:#f7f2e4}
  .frame figcaption{display:flex;flex-direction:column;font-size:12px;margin-top:5px}.frame figcaption b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .preview{display:block;width:100%;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.15);margin-bottom:8px}
  .used{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px;margin-top:8px}
  .thumb{width:64px;height:64px;object-fit:cover;border-radius:4px;display:block}
  .tool{display:inline-flex;align-items:center;gap:6px}.tool .ico{display:inline-flex;align-items:center;min-width:20px}.tool .ico svg{display:block}
  .pencils svg{margin:-2px 0}
  .sheet-wrap{margin-top:10px;height:360px;border-radius:10px;background:#fdfbf6 var(--paper);box-shadow:inset 0 0 0 1px var(--line);overflow:hidden;touch-action:none}
  .sheet{touch-action:none;cursor:crosshair}
  .fab{display:none}
  @media(max-width:959px){
    .side{display:grid;grid-template-columns:minmax(0,1fr);order:-1}
    .layout>.side{order:-1}
    .testsheet{position:fixed;left:0;right:0;bottom:0;z-index:40;border-radius:18px 18px 0 0;box-shadow:0 -6px 24px rgba(0,0,0,.2);transform:translateY(105%);transition:transform .3s}
    .drawer-open .testsheet{transform:none}
    .sheet-wrap{height:42vh}
    .close-drawer{display:block}
    .fab{display:block;position:fixed;bottom:16px;left:16px;z-index:35;border:0;border-radius:24px;padding:12px 18px;background:#1d1d1f;color:#fff;font-size:15px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.3)}
    .drawer-open .fab{display:none}
    .fab.pulse{animation:pulse .6s 2}
    body:not(:has(#main.on)) .fab{display:none}
  }
  @media(min-width:960px){body:not(:has(#main.on)) .fab{display:none}}
  @keyframes pulse{50%{transform:scale(1.12)}}
  @media(max-width:600px){.swatch{left:140px}.tl{width:40px;height:40px}.profile{padding:10px}.avatar{width:46px;height:46px;font-size:20px}.me-row{grid-template-columns:minmax(0,1fr) 128px;gap:8px}.who{font-size:12px}.who b{font-size:15px}.podium .hint{margin-top:4px}.chip{font-size:13px;padding:5px 10px}.sep{display:none}.layout{gap:10px;padding:10px}}
  .toast{position:fixed;bottom:18px;left:50%;transform:translate(-50%,140px);background:#1d1d1f;color:#fff;padding:12px 18px;border-radius:14px;font-size:14px;max-width:90vw;z-index:70;transition:transform .3s;text-align:center}
  .toast.on{transform:translate(-50%,0)}
  .modal{position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center;z-index:80;padding:20px}
  .modal.on{display:flex}.modal .box{border-radius:20px;padding:20px;width:100%;max-width:380px}.modal h3{margin:0 0 10px}
  .tabs{display:flex;position:sticky;top:52px;z-index:15;border-bottom:1px solid var(--line);overflow-x:auto}
  .tab{flex:1 0 auto;border:0;background:none;padding:12px 10px;font-size:15px;font-weight:600;border-bottom:3px solid transparent;min-height:44px}.tab.on{border-color:var(--tin)}
  .admin-body{padding:12px;max-width:900px;margin:0 auto}
  .sec{border-radius:16px;padding:14px;margin-bottom:12px}.sec h3{margin:0 0 10px;font-size:16px}
  .scroll{overflow-x:auto}
  .tbl{width:100%;border-collapse:collapse;font-size:13px}.tbl th,.tbl td{border-bottom:1px solid var(--line);padding:7px 5px;text-align:right;vertical-align:middle}
  .tbl th{background:rgba(0,0,0,.04);font-weight:600;white-space:nowrap}.tbl th:first-child,.tbl td:first-child{width:30px;opacity:.6}
  .tbl td:last-child{min-width:84px}
  .sw{display:inline-flex;align-items:center;gap:6px}.sw i{width:20px;height:20px;flex:none;background-color:var(--c);-webkit-mask:var(--b) center/100% 100% no-repeat;mask:var(--b) center/100% 100% no-repeat}
  .num{width:56px;padding:6px 2px;text-align:center}
  .small{display:inline-block;border:2px solid var(--line);background:#fffdf8;border-radius:10px;padding:8px 12px;font-size:13px;font-weight:600;margin:8px 0 0 6px;color:var(--ink);text-decoration:none}
  .small.danger{color:var(--r);border-color:var(--r)}.small.wa{border-color:#25d366}
  .share{display:flex;flex-wrap:wrap}
  .row-inline{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}
  .loan{font-size:12px;margin:2px 0}.loan .small{margin:0 4px;padding:2px 6px}
  .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}
  .kpi{background:rgba(255,255,255,.6);border-radius:12px;padding:10px;display:flex;flex-direction:column}.kpi b{font-size:26px}.kpi span{font-size:12px;opacity:.75}
  .bars{display:flex;flex-direction:column;gap:6px}
  .brow{display:grid;grid-template-columns:minmax(0,9em) minmax(0,1fr) auto;gap:8px;align-items:center;font-size:13px}
  .blabel{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .btrack{height:18px;background:rgba(0,0,0,.05);border-radius:4px;overflow:hidden}
  .btrack i{display:block;height:100%;background-color:var(--c);background-image:var(--paper);background-blend-mode:multiply;-webkit-mask:var(--m) center/100% 100% no-repeat;mask:var(--m) center/100% 100% no-repeat;min-width:6px}
  .bval{font-weight:600;white-space:nowrap}
  .donut{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:8px}.dlegend{display:flex;flex-direction:column;gap:4px;font-size:13px}
  .dlegend span{display:flex;align-items:center;gap:6px}.dlegend i{width:12px;height:12px;border-radius:3px}
  .cols{display:flex;align-items:flex-end;gap:2px;height:140px;direction:ltr}
  .ccol{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font-size:9px}
  .ccol i{display:block;width:100%;border-radius:3px 3px 0 0;min-height:1px}.ccol em{font-style:normal;font-size:9px}.ccol span{height:12px;writing-mode:vertical-rl;transform:rotate(180deg);height:30px}
  .heat{display:grid;grid-template-columns:18px repeat(24,minmax(0,1fr));gap:2px;direction:ltr;font-size:9px;margin-bottom:8px}
  .heat i{aspect-ratio:1;background:var(--blue);border-radius:2px}.heat .hd{text-align:center;font-size:11px}.heat .hh{text-align:center}
  .qrbox{display:flex;justify-content:center;margin-top:14px}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
  `;
  document.head.appendChild(h('style', { text: css }));
  if (!document.querySelector('meta[name=viewport]')) document.head.appendChild(h('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' }));
}
