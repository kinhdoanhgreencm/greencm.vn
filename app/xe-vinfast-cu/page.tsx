import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { OG_BASE } from '@/lib/seo';
import XeVinfastCuClient from './XeVinfastCuClient';
import { BreadcrumbSchema, ItemListSchema } from '../../components/SchemaMarkup';
import { getAvailableUsedCars } from '../../lib/usedCars';
import { formatPrice } from '../../lib/usedCarLabels';
import { BLOG_POSTS } from '../../constants';
import type { UsedCarListing, FaqItem } from '../../types';

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://greencm.vn';
const PATH = '/xe-vinfast-cu';

// Trang dựng sẵn, làm mới mỗi 5 phút; trang quản trị gọi revalidatePath khi sửa tin.
// Bộ lọc (?dong-xe=, ?gia=...) chạy trên trình duyệt, canonical luôn trỏ về trang này.
export const revalidate = 300;

/* ---------- Số liệu rút từ kho đang bán ---------- */

const uniq = <T,>(list: T[]) => Array.from(new Set(list));

function priceRange(cars: UsedCarListing[]): string {
  const prices = cars.map((c) => c.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? formatPrice(min) : `${formatPrice(min)} đến ${formatPrice(max)}`;
}

function wardsOf(cars: UsedCarListing[]): string[] {
  return uniq(cars.map((c) => (c.ward || '').replace(/^(P\.|Phường)\s*/i, '').trim()).filter(Boolean));
}

interface ModelRow {
  model: string;
  count: number;
  years: string;
  battery: string;
  odo: string;
  price: string;
}

function modelRows(cars: UsedCarListing[]): ModelRow[] {
  const groups = new Map<string, UsedCarListing[]>();
  cars.forEach((c) => {
    const key = c.model.trim();
    groups.set(key, [...(groups.get(key) || []), c]);
  });
  return Array.from(groups.entries())
    .map(([model, list]) => {
      const years = uniq(list.map((c) => c.modelYear)).sort();
      const odos = list.map((c) => c.odoKm);
      const km = (n: number) => n.toLocaleString('vi-VN');
      const pins = uniq(list.map((c) => (c.batteryOwnership === 'purchased' ? 'Mua pin' : c.batteryOwnership === 'leased' ? 'Thuê pin' : '')).filter(Boolean));
      return {
        model,
        count: list.length,
        years: years.length > 1 ? `${years[0]} đến ${years[years.length - 1]}` : String(years[0]),
        battery: pins.join(', ') || 'Xem trong tin',
        odo: Math.min(...odos) === Math.max(...odos) ? `${km(odos[0])} km` : `${km(Math.min(...odos))} đến ${km(Math.max(...odos))} km`,
        price: priceRange(list),
        minPrice: Math.min(...list.map((c) => c.price)),
      };
    })
    .sort((a, b) => a.minPrice - b.minPrice);
}

/** "11/2026" và "29/11/2026" theo giờ Việt Nam */
function todayLabels() {
  const parts = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
  return { month: `${get('month')}/${get('year')}`, day: `${get('day')}/${get('month')}/${get('year')}` };
}

/* ---------- Metadata ---------- */

export async function generateMetadata(): Promise<Metadata> {
  const cars = await getAvailableUsedCars({}, { strict: true });
  const models = uniq(cars.map((c) => c.model.trim()));
  const wards = wardsOf(cars);
  const stock = cars.length > 0 ? `${cars.length} xe VinFast cũ đang bán tại TP.HCM: ${models.slice(0, 5).join(', ')}.` : 'Xe VinFast cũ tại TP.HCM.';
  const place = wards.length > 0 ? ` Xem xe tại P. ${wards[0]}.` : '';
  const description = `${stock} Mỗi tin ghi mua pin hay thuê pin, hạn sạc miễn phí, biển số, odo.${place} Hỗ trợ trả góp, sang tên.`;

  return {
    title: 'Xe VinFast cũ TP.HCM: rõ pin, odo chuẩn | Lướt Auto',
    description,
    keywords: [
      'xe vinfast cũ tphcm',
      'xe vinfast cũ hồ chí minh',
      'mua xe vinfast cũ',
      'xe điện vinfast cũ tphcm',
      'vf3 cũ tphcm',
      'vf5 cũ tphcm',
      'vf8 cũ tphcm',
      'xe vinfast cũ mua pin',
      'lướt auto',
    ],
    alternates: { canonical: `${baseUrl}${PATH}` },
    openGraph: {
      ...OG_BASE,
      title: 'Xe VinFast cũ TP.HCM, ghi rõ pin và biển số | Lướt Auto',
      description: 'Xe VinFast đã qua sử dụng đang ở TP.HCM, ghi rõ mua pin hay thuê pin, loại biển số, odo. Có trả góp và làm thủ tục sang tên.',
      url: `${baseUrl}${PATH}`,
      images: [{ url: '/images/xe/vf6.webp', width: 1024, height: 572, alt: 'Xe VinFast cũ tại TP.HCM, Lướt Auto' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Xe VinFast cũ TP.HCM | Lướt Auto',
      description: 'Ghi rõ mua pin hay thuê pin, biển số, odo. Hẹn xem xe và lái thử tại TP.HCM.',
      images: ['/images/xe/vf6.webp'],
    },
  };
}

/* ---------- Hỏi đáp ---------- */

function buildFaq(cars: UsedCarListing[]): FaqItem[] {
  const wards = wardsOf(cars);
  const where = wards.length > 0
    ? `Xe đang ở TP.HCM, hiện tại ở P. ${wards.join(', P. ')}. Mỗi tin ghi phường nơi xe đậu.`
    : 'Xe đang ở TP.HCM, mỗi tin ghi phường nơi xe đậu.';
  const price = cars.length > 0
    ? `Kho đang có ${cars.length} xe, giá bán từ ${priceRange(cars)}. Giá`
    : 'Giá';

  return [
    {
      question: 'Xem xe VinFast cũ của Lướt Auto ở đâu tại TP.HCM?',
      answer: `${where} Bạn nhắn Zalo hoặc gọi 0916 513 720 để hẹn giờ, đến xem tận nơi và lái thử trước khi đặt cọc.`,
    },
    {
      question: 'Xe VinFast cũ ở TP.HCM giá bao nhiêu?',
      answer: `${price} tuỳ dòng xe, đời xe, số km và pin mua hay thuê. Xe thuê pin thường rẻ hơn xe mua pin cùng đời vì người mua trả thêm phí thuê pin hằng tháng. Bảng giá theo dòng xe ở trên lấy từ chính các xe đang bán.`,
    },
    {
      question: 'Nên mua xe VinFast cũ bản mua pin hay thuê pin?',
      answer: 'Đi nhiều trong thành phố, giữ xe lâu thì bản mua pin đỡ một khoản phí cố định mỗi tháng. Muốn trả trước ít tiền thì bản thuê pin dễ vào hơn. Tin nào cũng ghi rõ xe đang mua pin hay thuê pin.',
    },
    {
      question: 'Xe VinFast cũ còn hợp đồng thuê pin có mua được không?',
      answer: 'Mua được. Chủ mới tiếp tục hợp đồng thuê pin hoặc mua lại pin theo chính sách của VinFast tại thời điểm sang tên. Lướt Auto kiểm tra hợp đồng thuê pin của xe và hướng dẫn bạn thủ tục.',
    },
    {
      question: 'Mua xe điện VinFast cũ có còn bảo hành pin không?',
      answer: 'Tuỳ từng xe. Lướt Auto tra thời hạn bảo hành còn lại của xe và pin với xưởng dịch vụ VinFast rồi báo bạn trước khi đặt cọc.',
    },
    {
      question: 'Lướt Auto kiểm định chất lượng xe cũ như thế nào?',
      answer: 'Xe qua 3 bước: kiểm tra khung và thân vỏ (đâm đụng, ngập nước); đối chiếu odo và giấy tờ; khách lái thử trên đường trước khi đặt cọc.',
    },
    {
      question: 'Mua xe VinFast cũ ở TP.HCM có trả góp được không?',
      answer: 'Có. Lướt Auto hỗ trợ làm hồ sơ vay qua ngân hàng. Mức vay và thời hạn tuỳ ngân hàng duyệt theo xe và hồ sơ của bạn.',
    },
    {
      question: 'Thủ tục sang tên đổi chủ xe điện có phức tạp không?',
      answer: 'Không. Lướt Auto làm trọn thủ tục sang tên, gồm rút hồ sơ gốc và đăng ký biển mới, mất khoảng 3-5 ngày làm việc.',
    },
    {
      question: 'Tôi ở tỉnh, mua xe VinFast cũ tại TP.HCM được không?',
      answer: 'Được. Bạn xem xe và lái thử tại TP.HCM. Lướt Auto thuộc GCM ở Cần Thơ nên quen làm hồ sơ sang tên về các tỉnh miền Tây.',
    },
    {
      question: 'Tôi ở TP.HCM, muốn bán xe VinFast cũ thì làm sao?',
      answer: 'Đăng tin miễn phí ở trang Đăng bán xe, chọn TP.HCM và ghi phường xe đang đậu. Lướt Auto gọi xác minh, kiểm tra xe rồi đưa lên trang. Chỉ thu phí môi giới khi xe bán được.',
    },
  ];
}

/* ---------- Nội dung riêng sau danh sách xe ---------- */

const GUIDE_SLUGS = [
  'pin-mua-va-pin-thue-chenh-gia-bao-nhieu',
  'cach-kiem-tra-soh-pin-xe-vinfast-cu',
  'xe-vinfast-cu-con-hop-dong-thue-pin',
  'tra-cuu-bao-hanh-pin-vinfast-xe-cu',
  'checklist-20-diem-kiem-tra-xe-vinfast-cu',
  'thu-tuc-sang-ten-xe-o-to-dien-cu',
  'le-phi-truoc-ba-xe-dien-cu-2-phan-tram',
  'xe-dien-vinfast-mat-gia-bao-nhieu-sau-1-2-3-nam',
];

const WHY = [
  {
    t: 'Xem xe ở phường nơi xe đang đậu',
    d: 'Mỗi tin ghi phường. Lướt Auto hẹn giờ, bạn đến xem tận nơi và lái thử trước khi đặt cọc.',
  },
  {
    t: 'Biết trước mua pin hay thuê pin',
    d: 'Tin rao vặt hay bỏ sót điều này. Xe thuê pin, người mua trả thêm phí thuê hằng tháng, nên phải tính vào giá xe khi so.',
  },
  {
    t: 'Ghi rõ loại biển số và hạn sạc miễn phí',
    d: 'Tin ghi biển tỉnh hay biển thành phố, biển trắng hay vàng, và xe còn chương trình sạc miễn phí tới khi nào.',
  },
  {
    t: 'Kiểm tra trước khi lên trang',
    d: 'Xe được xem khung, thân vỏ, dấu hiệu ngập nước và đối chiếu odo với giấy tờ. Xe không đạt, Lướt Auto không đăng.',
  },
];

function LocalContent({ cars }: { cars: UsedCarListing[] }) {
  const rows = modelRows(cars);
  const { month, day } = todayLabels();
  const guides = GUIDE_SLUGS
    .map((slug) => BLOG_POSTS.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <>
      {rows.length > 0 && (
        <section id="bang-gia" className="gcm-section scroll-mt-20 pt-0">
          <div className="gcm-container">
            <div className="mb-6 flex flex-col gap-3">
              <h2 className="gcm-h2">Giá xe VinFast cũ tại TP.HCM tháng {month}</h2>
              <p className="gcm-lead">
                Bảng lấy từ {cars.length} xe Lướt Auto đang bán ở TP.HCM, không phải giá ước lượng. Giá đã gồm pin với xe mua pin; xe thuê pin trả thêm phí thuê hằng tháng cho hãng.
              </p>
            </div>
            <div className="overflow-x-auto rounded-panel border border-line bg-surface">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="bg-tint text-left text-ink-mute">
                    <th className="px-4 py-3 font-medium">Dòng xe</th>
                    <th className="px-4 py-3 font-medium">Số xe</th>
                    <th className="px-4 py-3 font-medium">Đời</th>
                    <th className="px-4 py-3 font-medium">Pin</th>
                    <th className="px-4 py-3 font-medium">Odo</th>
                    <th className="px-4 py-3 text-right font-medium">Giá bán</th>
                  </tr>
                </thead>
                <tbody className="tabular text-ink">
                  {rows.map((r) => (
                    <tr key={r.model} className="border-t border-line">
                      <td className="px-4 py-3 font-medium text-navy">VinFast {r.model} cũ</td>
                      <td className="px-4 py-3">{r.count}</td>
                      <td className="px-4 py-3">{r.years}</td>
                      <td className="px-4 py-3">{r.battery}</td>
                      <td className="px-4 py-3">{r.odo}</td>
                      <td className="px-4 py-3 text-right font-semibold text-ocean">{r.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[0.8125rem] text-ink-mute">
              Cập nhật ngày {day}. Giá bán ghi trên tin, chưa gồm lệ phí trước bạ và phí sang tên. Xe bán rồi được gỡ khỏi bảng.
            </p>
          </div>
        </section>
      )}

      <section className="gcm-section pt-0">
        <div className="gcm-container">
          <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
            <div>
              <span className="gcm-label">Mua xe ở TP.HCM</span>
              <h2 className="gcm-h2 mt-2">Mua xe VinFast cũ ở TP.HCM qua Lướt Auto</h2>
              <p className="mt-2 text-ink-soft">
                Rao vặt ở TP.HCM có hàng nghìn tin VinFast, nhưng ít tin ghi pin và biển số. Lướt Auto chỉ nhận xe VinFast và ghi đủ những thứ ảnh hưởng tới giá.
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {WHY.map((i) => (
                <li key={i.t} className="rounded-card border border-line bg-surface p-5">
                  <h3 className="text-base font-semibold text-navy">{i.t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{i.d}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {guides.length > 0 && (
        <section className="gcm-section pt-0">
          <div className="gcm-container">
            <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
              <div>
                <span className="gcm-label">Kinh nghiệm</span>
                <h2 className="gcm-h2 mt-2">Cần biết trước khi mua xe VinFast cũ</h2>
                <p className="mt-2 text-ink-soft">Pin, bảo hành, giấy tờ và chi phí sang tên: những phần hay làm người mua xe điện cũ tốn tiền ngoài dự tính.</p>
                <Link href="/tin-tuc?category=xe-vinfast-cu" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ocean hover:text-ocean-deep">
                  Tất cả bài về xe VinFast cũ <ArrowRight size={16} />
                </Link>
              </div>
              <ul className="divide-y divide-line rounded-card border border-line bg-surface">
                {guides.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/tin-tuc/${p.slug}`} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm font-medium text-navy transition-colors hover:text-ocean">
                      {p.title}
                      <ArrowRight size={16} className="shrink-0 text-ink-mute" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

export default async function XeVinfastCuPage() {
  const cars = await getAvailableUsedCars({}, { strict: true });
  const faqData = buildFaq(cars);

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: 'Trang chủ', url: '/' },
          { name: 'Xe VinFast cũ', url: PATH },
        ]}
      />

      {cars.length > 0 && (
        <ItemListSchema
          name="Xe VinFast cũ đang bán tại TP.HCM, Lướt Auto"
          items={cars.map((car) => ({
            name: `${car.brand} ${car.model} ${car.trim || ''} ${car.modelYear}`.replace(/\s+/g, ' ').trim(),
            url: `${baseUrl}/xe-vinfast-cu/xe/${car.slug}`,
          }))}
        />
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqData.map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: { '@type': 'Answer', text: item.answer },
            })),
          }).replace(/</g, '\\u003c'),
        }}
      />

      <XeVinfastCuClient
        cars={cars}
        faq={faqData}
        listTitle="Xe VinFast cũ đang bán tại TP.HCM"
        faqTitle="Hỏi đáp mua xe VinFast cũ ở TP.HCM"
        localSection={<LocalContent cars={cars} />}
      />
    </>
  );
}
