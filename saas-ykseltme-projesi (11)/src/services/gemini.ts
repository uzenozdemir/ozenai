// ─────────────────────────────────────────────────────────────────────────────
//  OzScan AI — Gemini Service  (Single source of truth)
//  Key, model, and all fetch logic live here — nowhere else.
// ─────────────────────────────────────────────────────────────────────────────

// ─── API Key (env-only, secure) ───────────────────────────────────────────────
//
// TODO: Vercel'e yüklerken VITE_GEMINI_API_KEY ortam değişkenini tanımlamayı unutmayın!
//       Ortam Değişkenleri → Ekle: VITE_GEMINI_API_KEY = <your key>
//
// YEREL GELİŞTİRME: Proje kök dizinindeki .env dosyasına şunu ekleyin:
//   VITE_GEMINI_API_KEY=AIzaSy...
//
// ⚠️  API ANAHTARINI ASLA KOD İÇİNE (HARDCODED) YAZMAYIN!
//     Güvenlik açığı oluşturur — her zaman ortam değişkeni kullanın.
//
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const GEMINI_KEY: string = (import.meta as any).env?.VITE_GEMINI_API_KEY ?? '';

// ─── Model cascade ────────────────────────────────────────────────────────────
//  gemini-1.5-flash ilk denenir (GA, stabil, hızlı).
//  Cascade FIRST HTTP 200'de durur.
const MODEL_CANDIDATES = [
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent',
  'https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent',
  'https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash-latest:generateContent',
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent',
  'https://generativelanguage.googleapis.com/v1/models/gemini-1.5-pro:generateContent',
];

// ─── Request body ─────────────────────────────────────────────────────────────
function buildBody(prompt: string, maxTokens = 1024) {
  return JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.3, maxOutputTokens: maxTokens },
  });
}

// ─── Core fetch — cascade across MODEL_CANDIDATES ────────────────────────────
//  Başarılı metin döndürür. Her hata durumunda THROWS.
//  CORS NOTU: Burada sadece Gemini API çağrısı yapılır.
//  Kullanıcının girdiği URL'ye fetch yapılmaz — CORS hatası olmaz.
export async function geminiCascadeFetch(
  prompt: string,
  maxTokens = 1024,
): Promise<string> {
  if (!GEMINI_KEY || !GEMINI_KEY.trim()) {
    console.error('API GERÇEK HATA: GEMINI_KEY boş — ortam değişkeni tanımlı değil');
    throw new Error('NO_KEY');
  }

  let lastErr = 'Bilinmeyen hata';

  for (const url of MODEL_CANDIDATES) {
    const modelLabel = url.split('/models/')[1]?.split(':')[0] ?? url;
    console.log(`[OzScan AI] 🔄 Deneniyor: ${modelLabel}…`);

    try {
      const res = await fetch(`${url}?key=${GEMINI_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: buildBody(prompt, maxTokens),
      });

      const rawBody = await res.text();

      if (res.ok) {
        // ── Parse the Gemini HTTP envelope ────────────────────────────────────
        let envelope: unknown;
        try {
          envelope = JSON.parse(rawBody);
        } catch (parseErr) {
          console.error(`API GERÇEK HATA: ${modelLabel} — HTTP yanıtı JSON değil:`, parseErr);
          console.error('Ham yanıt (ilk 500 karakter):', rawBody.slice(0, 500));
          lastErr = 'HTTP yanıtı geçerli JSON değil';
          continue;
        }

        // ── Extract the generated text from the Gemini envelope ──────────────
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const text: string = (envelope as any)?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        if (!text) {
          console.error(`API GERÇEK HATA: ${modelLabel} — envelope içinde metin yok:`, JSON.stringify(envelope).slice(0, 500));
          lastErr = 'Gemini boş içerik döndürdü';
          continue;
        }

        console.log(`%c[OzScan AI] ✅ ${modelLabel} BAŞARILI`, 'color:#22c55e;font-weight:bold');
        return text; // ← SUCCESS
      }

      // ── HTTP error ────────────────────────────────────────────────────────
      let apiMsg = `HTTP ${res.status}`;
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const errJson = JSON.parse(rawBody) as any;
        apiMsg = errJson?.error?.message ?? apiMsg;
      } catch { /* ham tutulur */ }

      console.error(`API GERÇEK HATA: ${modelLabel} → ${res.status} ${res.statusText}: ${apiMsg}`);
      lastErr = apiMsg;

    } catch (netErr) {
      // ── Network-level error (DNS, timeout, CORS, etc.) ────────────────────
      console.error(`API GERÇEK HATA: ${modelLabel} — Ağ/bağlantı hatası:`, netErr);
      lastErr = netErr instanceof Error ? netErr.message : String(netErr);
    }
  }

  console.error(`API GERÇEK HATA: Tüm ${MODEL_CANDIDATES.length} model denendi, hiçbiri başarılı olmadı. Son hata: ${lastErr}`);
  throw new Error(`GEMINI_ALL_FAILED::${lastErr}`);
}

// ─── JSON extractor ───────────────────────────────────────────────────────────
//  FIX: Gemini yanıtları genellikle markdown kod blokları içinde gelir.
//  Bu fonksiyon JSON.parse öncesinde TÜM ``` işaretlerini global olarak temizler.
export function extractJson<T>(text: string): T {
  // ── ADIM 1: Tüm markdown code fence'leri global olarak sil ─────────────────
  //  (Sadece baş/son değil, TÜMÜ — Gemini bazen ortaya da ekleyebilir)
  const cleanText = text
    .replace(/```json/g, '')   // ```json  kaldır (her yerde)
    .replace(/```/g, '')       // ``` kaldır (her yerde)
    .trim();

  // ── ADIM 2: İlk { veya [ karakterini bul — önceki metni at ──────────────────
  const fb = cleanText.indexOf('{');
  const fl = cleanText.indexOf('[');
  const start = fb === -1 ? fl : fl === -1 ? fb : Math.min(fb, fl);

  let jsonCandidate = start > 0 ? cleanText.slice(start) : cleanText;

  // ── ADIM 3: Son } veya ] sonrasını at ───────────────────────────────────────
  const lb = jsonCandidate.lastIndexOf('}');
  const ll = jsonCandidate.lastIndexOf(']');
  const end = Math.max(lb, ll);
  if (end !== -1 && end < jsonCandidate.length - 1) {
    jsonCandidate = jsonCandidate.slice(0, end + 1);
  }

  // ── ADIM 4: JSON.parse ────────────────────────────────────────────────────
  try {
    return JSON.parse(jsonCandidate) as T;
  } catch (parseErr) {
    console.error('API GERÇEK HATA: extractJson — JSON.parse başarısız');
    console.error('Ham metin (temizlenmiş, ilk 800 karakter):', jsonCandidate.slice(0, 800));
    console.error('Parse hatası:', parseErr);
    throw new Error('INVALID_JSON');
  }
}

// ─── Kullanıcıya gösterilecek hata mesajları ──────────────────────────────────
export function friendlyError(err: unknown, lang: string): string {
  const raw = err instanceof Error ? err.message : String(err);
  const tr = lang === 'tr';

  // Her hata konsola da yazılır — kök neden gizlenmez
  console.error('API GERÇEK HATA (friendlyError):', err);

  if (raw === 'NO_KEY') {
    return tr
      ? 'API bağlantısı kurulamadı. Lütfen sistem yöneticinizle iletişime geçin.'
      : 'API connection failed. Please contact your administrator.';
  }
  if (raw.startsWith('GEMINI_ALL_FAILED::')) {
    const detail = raw.replace('GEMINI_ALL_FAILED::', '');
    if (/quota|rate.?limit|429/i.test(detail))
      return tr
        ? 'Şu an yoğunluk var. Birkaç saniye bekleyip tekrar deneyin.'
        : 'High traffic — please wait a moment and try again.';
    if (/api.?key|invalid|401|403/i.test(detail))
      return tr
        ? 'API kimlik doğrulaması başarısız. Lütfen tekrar deneyin.'
        : 'API authentication failed. Please try again.';
    if (/not.?found|404/i.test(detail))
      return tr
        ? 'Analiz servisi geçici olarak erişilemiyor. Lütfen birazdan tekrar deneyin.'
        : 'Analysis service temporarily unavailable. Please try again shortly.';
    return tr
      ? 'Veri alınamadı. Lütfen birkaç saniye bekleyip tekrar deneyin.'
      : 'Could not retrieve data. Please wait a moment and try again.';
  }
  if (raw === 'INVALID_JSON')
    return tr
      ? 'Beklenmedik yanıt alındı. Lütfen tekrar deneyin.'
      : 'Unexpected response. Please try again.';

  return tr
    ? 'Beklenmedik bir hata oluştu. Lütfen tekrar deneyin.'
    : 'An unexpected error occurred. Please try again.';
}

export type BrandAnalysisResponse =
  | { notCommercial: true }
  | {
      notCommercial: false;
      securityScore: number;
      fraudProtectionScore: number;
      shippingSpeedScore: number;
      returnEaseScore: number;
      trustScore: number;
      overallScore: number;
      biggestWeakness: string;
      summary: string;
      strengths: string[];
      risks: string[];
    };

export function buildBrandAnalysisPrompt(brand: string, lang: string): string {
  const isTr = lang === 'tr';

  const langInstruction = isTr
    ? 'Döndürdüğün JSON içindeki tüm metin değerleri (summary, biggestWeakness, strengths öğeleri, risks öğeleri) kesinlikle Türkçe olmalıdır. JSON anahtar adları İngilizce kalabilir.'
    : 'Write all string values in the JSON (summary, biggestWeakness, strengths items, risks items) in English.';

  return `Sen bir e-ticaret güvenliği ve müşteri deneyimi analiz uzmanısın.

${langInstruction}

ADIM 1 — VARLIK DOĞRULAMA:
"${brand}" gerçek, tanınabilir bir ticari işletme mi?
DEĞİLSE (rastgele harfler, anlamsız metin, tek karakter), SADECE şunu döndür: {"notCommercial": true}

ADIM 2 — Gerçek bir işletmeyse, SADECE bu JSON'ı döndür (markdown yok, kod bloğu yok):
{
  "notCommercial": false,
  "securityScore": <0-100 arası tam sayı — ödeme güvenliği, hesap güvenliği, site güvenilirliği>,
  "fraudProtectionScore": <0-100 arası tam sayı — sahte ürün/dolandırıcılık riskine karşı koruma algısı>,
  "shippingSpeedScore": <0-100 arası tam sayı — teslimat hızı ve kargo takibi tutarlılığı>,
  "returnEaseScore": <0-100 arası tam sayı — iade/para iadesi kolaylığı ve süreç netliği>,
  "trustScore": <0-100 arası tam sayı — genel güvenilirlik ve müşteri destek kalitesi>,
  "overallScore": <0-100 arası tam sayı — tüm metriklerin ağırlıklı ortalaması>,
  "biggestWeakness": "<${isTr ? 'Türkçe' : 'English'}: Müşteri deneyimindeki en kronik sorun, tek ve net bir cümleyle>",
  "summary": "<${isTr ? 'Türkçe' : 'English'}: 2-3 cümlelik kısa özet>",
  "strengths": ["<güçlü yön 1>", "<güçlü yön 2>", "<güçlü yön 3>"],
  "risks": ["<risk 1>", "<risk 2>", "<risk 3>"]
}

SADECE JSON döndür — başka hiçbir metin ekleme.`;
}

export async function analyzeBrandWithGemini(
  brand: string,
  lang: string,
): Promise<BrandAnalysisResponse> {
  const prompt = buildBrandAnalysisPrompt(brand, lang);
  const text = await geminiCascadeFetch(prompt, 1200);
  return extractJson<BrandAnalysisResponse>(text);
}

export type CompareBrandsResponse = {
  brandA: Omit<Exclude<BrandAnalysisResponse, { notCommercial: true }>, 'notCommercial'> & { brand: string } & { notCommercial?: boolean };
  brandB: Omit<Exclude<BrandAnalysisResponse, { notCommercial: true }>, 'notCommercial'> & { brand: string } & { notCommercial?: boolean };
  winnerSummary?: string[];
};

export function buildCompareBrandsPrompt(a: string, b: string, lang: string): string {
  const isTr = lang === 'tr';
  const langInstruction = isTr
    ? 'winnerSummary alanındaki tüm metinler kesinlikle Türkçe olmalıdır. Hiçbir İngilizce kelime kullanma.'
    : 'Write winnerSummary text in English.';

  return `Sen bir e-ticaret güvenliği ve müşteri deneyimi analiz uzmanısın.

${langInstruction}

"${a}" ve "${b}" markalarını karşılaştır.

Her ikisinin de gerçek ticari marka olduğunu doğrula. Gerçek değilse notCommercial:true yap.

SADECE bu JSON'ı döndür (markdown yok, kod bloğu yok):
{
  "brandA": {
    "brand": "${a}",
    "notCommercial": false,
    "securityScore": <0-100>,
    "fraudProtectionScore": <0-100>,
    "shippingSpeedScore": <0-100>,
    "returnEaseScore": <0-100>,
    "trustScore": <0-100>,
    "overallScore": <0-100>
  },
  "brandB": {
    "brand": "${b}",
    "notCommercial": false,
    "securityScore": <0-100>,
    "fraudProtectionScore": <0-100>,
    "shippingSpeedScore": <0-100>,
    "returnEaseScore": <0-100>,
    "trustScore": <0-100>,
    "overallScore": <0-100>
  },
  "winnerSummary": [
    "<${isTr ? 'Türkçe' : 'English'}: Kazananın öne çıktığı en net neden>",
    "<${isTr ? 'Türkçe' : 'English'}: Farkın en belirgin olduğu metrik>"
  ]
}

Puanlar 5 puan içindeyse berabere sayılır ve winnerSummary'de açıkla.
SADECE JSON döndür.`;
}

export async function compareBrandsWithGemini(a: string, b: string, lang: string): Promise<CompareBrandsResponse> {
  const prompt = buildCompareBrandsPrompt(a, b, lang);
  const text = await geminiCascadeFetch(prompt, 1024);
  return extractJson<CompareBrandsResponse>(text);
}
