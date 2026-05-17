// ─────────────────────────────────────────────────────────────────────────────
//  OzScan AI — Marka Veritabanı (Offline-Öncelikli Model)
// ─────────────────────────────────────────────────────────────────────────────

import type { ScanResult } from '../context/AppContext';

export interface BrandEntry extends Omit<ScanResult, 'id' | 'url' | 'date'> {
  aliases: string[];
  industry: string;
  country: string;
  lastResearched: string;
}

// ─────────────────────────────────────────────────────────────────────────────
//  ÖN YÜKLENMIŞ MARKA VERİTABANI
// ─────────────────────────────────────────────────────────────────────────────
const BRAND_DB: BrandEntry[] = [
  {
    brand: 'Zara', aliases: ['zara', 'zara.com', 'inditex', 'zara tr'],
    industry: 'Hızlı Moda', country: 'İspanya',
    securityScore: 72,
    fraudProtectionScore: 58,
    shippingSpeedScore: 54,
    returnEaseScore: 48,
    overallScore: 58,
    trustScore: 63,
    biggestWeakness: 'İade süreçleri yavaş ilerlemekte ve müşteri hizmetlerine ulaşmak uzun bekleme süreleri gerektirmektedir.',
    summary: 'Zara için değerlendirme; ödeme güvenliği, dolandırıcılık riski, kargo hızı ve iade kolaylığı başlıklarında tahmini bir müşteri deneyimi fotoğrafı sunar.',
    strengths: ['Ödeme adımlarında güvenli akış', 'Sipariş takip akışı genelde net', 'İade talebi oluşturma seçeneği yaygın'],
    risks: ['Yoğun dönemlerde kargo gecikmeleri', 'Stok/teslimat bilgisi tutarsızlığı', 'İade onayının uzaması'],
    lastResearched: '2024-11-01',
  },
  {
    brand: 'Nike', aliases: ['nike', 'nike.com', 'nikeid', 'nike inc'],
    industry: 'Spor Giyim', country: 'ABD',
    securityScore: 78,
    fraudProtectionScore: 70,
    shippingSpeedScore: 66,
    returnEaseScore: 60,
    overallScore: 71,
    trustScore: 80,
    biggestWeakness: 'Yoğun dönemlerde sipariş teslim süreleri uzamakta; stok bilgisi her zaman gerçeği yansıtmamaktadır.',
    summary: 'Nike için değerlendirme; ödeme güvenliği, sahte ürün/dolandırıcılık riski, teslimat performansı ve iade akışının pratikliği üzerinden özetlenir.',
    strengths: ['Güçlü marka doğrulama ve sipariş takibi', 'İade talebi oluşturma süreci yaygın', 'Müşteri destek kanalları görünür'],
    risks: ['Yoğun dönem teslimat gecikmeleri', 'Stok bilgisinde tutarsızlık', 'Kampanya dönemlerinde iade yoğunluğu'],
    lastResearched: '2024-10-20',
  },
  {
    brand: 'Adidas', aliases: ['adidas', 'adidas.com', 'adi dassler'],
    industry: 'Spor Giyim', country: 'Almanya',
    securityScore: 77,
    fraudProtectionScore: 68,
    shippingSpeedScore: 64,
    returnEaseScore: 58,
    overallScore: 69,
    trustScore: 78,
    biggestWeakness: 'Sınırlı sayıda üretilen ürünlerde sahte/replika satış şikayetleri zaman zaman gündeme gelmektedir.',
    summary: 'Adidas için değerlendirme; ödeme güvenliği, sahte ürün riski, kargo performansı ve iade kolaylığı üzerinden pratik bir tablo sunar.',
    strengths: ['Sipariş sürecinde net bilgilendirme', 'Kargo takibi genelde stabil', 'İade seçenekleri görünür'],
    risks: ['Sınırlı stok ürünlerde sahte ürün riski', 'Kampanya dönemlerinde teslimat gecikmesi', 'İade yoğunluğu dönemsel artış'],
    lastResearched: '2024-11-05',
  },
  {
    brand: 'Shein', aliases: ['shein', 'shein.com', 'she in'],
    industry: 'Ultra Hızlı Moda', country: 'Çin',
    securityScore: 34,
    fraudProtectionScore: 26,
    shippingSpeedScore: 22,
    returnEaseScore: 20,
    overallScore: 24,
    trustScore: 28,
    biggestWeakness: 'Yanlış veya hasarlı ürün gönderimi son derece yaygın; iade ve para iadesi süreçleri uzun ve güvenilmezdir.',
    summary: 'Shein için değerlendirme; ödeme güvenliği, dolandırıcılık/sahte ürün riski, teslimat hızı ve iade süreçlerinin pratikliği üzerinden hazırlanır.',
    strengths: ['Geniş ürün yelpazesi', 'Temel sipariş takip görünürlüğü'],
    risks: ['Hasarlı/yanlış ürün şikayetleri', 'İade/para iadesinde gecikmeler', 'Satıcı/ürün doğrulamasında tutarsızlık algısı'],
    lastResearched: '2024-09-15',
  },
  {
    brand: 'IKEA', aliases: ['ikea', 'ikea.com', 'ingvar kamprad'],
    industry: 'Mobilya & Ev Ürünleri', country: 'Hollanda',
    securityScore: 74,
    fraudProtectionScore: 68,
    shippingSpeedScore: 52,
    returnEaseScore: 55,
    overallScore: 62,
    trustScore: 70,
    biggestWeakness: 'Büyük mobilyalarda eksik veya hatalı parça gönderimi yaygın şikayetler arasındadır; montaj sonrası teslimat imkânı her bölgede mevcut değildir.',
    summary: 'IKEA için değerlendirme; ödeme güvenliği, dolandırıcılık riski, teslimat/kurulum süreci ve iade kolaylığı üzerinden hazırlanır.',
    strengths: ['Sipariş ve teslimat bilgilendirmesi', 'Mağaza/iade noktası ağı geniş', 'Parça/servis süreçleri erişilebilir'],
    risks: ['Büyük ürünlerde teslimat/eksik parça riski', 'Teslimat randevusu gecikmeleri', 'İade sürecinde paketleme/taşıma zorluğu'],
    lastResearched: '2024-10-12',
  },
  {
    brand: 'Apple', aliases: ['apple', 'apple.com', 'apple inc'],
    industry: 'Teknoloji', country: 'ABD',
    securityScore: 86,
    fraudProtectionScore: 80,
    shippingSpeedScore: 70,
    returnEaseScore: 66,
    overallScore: 78,
    trustScore: 86,
    biggestWeakness: 'Yetkili servis dışında onarım imkânı son derece kısıtlıdır; onarım maliyetleri cihaz fiyatlarının büyük bölümüne ulaşabilmektedir.',
    summary: 'Apple için değerlendirme; ödeme güvenliği, dolandırıcılık riski, teslimat hızları ve iade süreçlerinin netliği üzerinden hazırlanır.',
    strengths: ['Güçlü hesap ve ödeme güvenliği', 'Sipariş takip akışı net', 'İade politikası çoğu pazarda belirgin'],
    risks: ['Servis/onarım maliyetleri yüksek algısı', 'Bazı bölgelerde randevu/servis yoğunluğu', 'İade sürecinde koşulların sıkı algılanması'],
    lastResearched: '2024-11-01',
  },
  {
    brand: 'Amazon', aliases: ['amazon', 'amazon.com', 'aws', 'amzn'],
    industry: 'E-ticaret & Bulut', country: 'ABD',
    securityScore: 78,
    fraudProtectionScore: 74,
    shippingSpeedScore: 82,
    returnEaseScore: 76,
    overallScore: 78,
    trustScore: 82,
    biggestWeakness: 'Üçüncü taraf satıcı ürünlerinde kalite denetimi yetersiz; sahte veya tanımlanmayan ürün teslimatı şikayetleri yaygındır.',
    summary: 'Amazon için değerlendirme; ödeme güvenliği, dolandırıcılık/sahte ürün riski, kargo hızı ve iade süreçlerinin pratikliği üzerinden özetlenir.',
    strengths: ['Hızlı teslimat seçenekleri', 'İade akışı genelde kolay', 'Ödeme ve hesap güvenliği seçenekleri'],
    risks: ['Üçüncü taraf satıcılarda sahte ürün riski', 'Satıcı destek süreçlerinde tutarsızlık', 'Bazı kategorilerde kalite değişkenliği'],
    lastResearched: '2024-10-18',
  },
  {
    brand: 'Samsung', aliases: ['samsung', 'samsung.com', 'samsung electronics'],
    industry: 'Teknoloji', country: 'Güney Kore',
    securityScore: 80,
    fraudProtectionScore: 72,
    shippingSpeedScore: 62,
    returnEaseScore: 58,
    overallScore: 68,
    trustScore: 76,
    biggestWeakness: 'Garanti kapsamındaki arızalar için yetkili servis randevuları uzun bekleme süresi gerektirmekte; bazı durumlarda onarım yerine yeni cihaz satışı yönlendirilmektedir.',
    summary: 'Samsung için değerlendirme; ödeme güvenliği, dolandırıcılık riski, kargo performansı ve iade/servis süreçlerinin netliği üzerinden hazırlanır.',
    strengths: ['Hesap ve ödeme güvenliği adımları güçlü', 'Sipariş bilgilendirmesi net', 'Servis ağı yaygın'],
    risks: ['Servis randevu yoğunluğu', 'İade/servis sürecinde yönlendirme karmaşası', 'Bazı bölgelerde teslimat gecikmesi'],
    lastResearched: '2024-10-14',
  },
    brand: 'Trendyol', aliases: ['trendyol', 'trendyol.com', 'trendyol group'],
    industry: 'E-ticaret & Moda', country: 'Türkiye',
    securityScore: 66,
    fraudProtectionScore: 58,
    shippingSpeedScore: 64,
    returnEaseScore: 46,
    overallScore: 58,
    trustScore: 61,
    biggestWeakness: 'Üçüncü taraf satıcı ürünlerinde kalite denetimi yetersiz; kırılgan ürünlerde (cam, porselen) hasarlı teslimat şikayetleri yüksek orandadır.',
    summary: 'Trendyol için değerlendirme; ödeme güvenliği, satıcı kaynaklı riskler, teslimat performansı ve iade kolaylığı üzerinden hazırlanır.',
    strengths: ['Geniş satıcı/ürün seçeneği', 'Kargo takibi çoğu siparişte mevcut', 'Kampanya dönemlerinde güçlü lojistik kapasite'],
    risks: ['Satıcı bazlı kalite/dolandırıcılık riski', 'Hasarlı teslimat şikayetleri', 'İade sürecinde tutarsız deneyim'],
    lastResearched: '2024-09-01',
  },
  {
    brand: 'Hepsiburada', aliases: ['hepsiburada', 'hepsiburada.com'],
    industry: 'E-ticaret', country: 'Türkiye',
    securityScore: 64,
    fraudProtectionScore: 56,
    shippingSpeedScore: 60,
    returnEaseScore: 44,
    overallScore: 56,
    trustScore: 59,
    biggestWeakness: 'Elektronik ürün iadelerinde süreç uzun ve bürokratiktir; kargo hasarı karşılaşılan sorunlar arasında sık yer almaktadır.',
    summary: 'Hepsiburada için değerlendirme; ödeme güvenliği, dolandırıcılık riski, kargo hızı ve iade süreçlerinin pratikliği üzerinden özetlenir.',
    strengths: ['Ödeme adımlarında güvenlik algısı', 'Kargo entegrasyonu yaygın', 'Sipariş bilgilendirmesi net'],
    risks: ['Bazı kategorilerde iade prosedürü ağır', 'Kargo hasarı şikayetleri', 'Satıcı bazlı tutarsızlık'],
    lastResearched: '2024-08-15',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
//  Smart URL Normalizer — query'yi arama anahtarına indirger
// ─────────────────────────────────────────────────────────────────────────────
export function lookupBrand(query: string): BrandEntry | null {
  const q = query.toLowerCase().trim()
    .replace(/https?:\/\//i, '')
    .replace(/www\./i, '')
    .replace(/\.(com|net|org|co\.uk|com\.tr|io|app).*$/i, '')
    .replace(/[^a-z0-9& ]/g, '')
    .trim();

  if (!q || q.length < 2) return null;

  for (const entry of BRAND_DB) {
    if (entry.brand.toLowerCase() === q) return entry;
    for (const alias of entry.aliases) {
      if (alias.toLowerCase() === q) return entry;
      if (q.includes(alias.toLowerCase()) || alias.toLowerCase().includes(q)) return entry;
    }
  }
  return null;
}

// ── BrandEntry → ScanResult dönüşümü ─────────────────────────────────────────
export function entryToScanResult(entry: BrandEntry, query: string): import('../context/AppContext').ScanResult {
  return {
    id:               `db_${entry.brand.toLowerCase().replace(/\s/g, '_')}_${Date.now()}`,
    brand:            entry.brand,
    url:              query.includes('.') ? query : `${entry.brand.toLowerCase().replace(/\s/g, '')}.com`,
    date:             new Date().toISOString(),
    securityScore:        entry.securityScore,
    fraudProtectionScore: entry.fraudProtectionScore,
    shippingSpeedScore:   entry.shippingSpeedScore,
    returnEaseScore:      entry.returnEaseScore,
    overallScore:     entry.overallScore,
    summary:          entry.summary,
    strengths:        entry.strengths,
    risks:            entry.risks,
    trustScore:       entry.trustScore,
    biggestWeakness:  entry.biggestWeakness,
  };
}

// ── Dışa aktarımlar ───────────────────────────────────────────────────────────
export const BRAND_DB_COUNT = BRAND_DB.length;
export const ALL_BRAND_NAMES = BRAND_DB.map(e => e.brand);
