import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { OG_BASE } from '@/lib/seo';
import XeVinfastCuClient from '../XeVinfastCuClient';
import { BreadcrumbSchema, ItemListSchema } from '../../../components/SchemaMarkup';
import { getAvailableUsedCars } from '../../../lib/usedCars';
import {
  USED_CAR_MODEL_PAGES, MODEL_MIN_CARS_TO_INDEX, findModelPage, carsOfModel,
  priceRange, odoRange, stockRows, todayLabels, uniq, wardsOf, batteryText,
  type UsedCarModelPage,
} from '../../../lib/usedCarModels';
import { BLOG_POSTS } from '../../../constants';
import type { UsedCarListing, FaqItem } from '../../../types';

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://greencm.vn';

// Dựng sẵn, làm mới 5 phút như trang chính. Chỉ có các dòng xe trong USED_CAR_MODEL_PAGES.
export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return USED_CAR_MODEL_PAGES.map((p) => ({ dongXe: p.slug }));
}

interface PageProps {
  params: Promise<{ dongXe: string }>;
}

async function load(slug: string) {
  const page = findModelPage(slug);
  if (!page) return null;
  const all = await getAvailableUsedCars({}, { strict: true });
  return { page, cars: carsOfModel(all, page.model), all };
}

/** "VF3 Plus 2026", bỏ bản trống */
const versionOf = (c: UsedCarListing) => `${c.model} ${c.trim || ''} ${c.modelYear}`.replace(/\s+/g, ' ').trim();

/* ---------- Metadata ---------- */

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { dongXe } = await params;
  const data = await load(dongXe);
  if (!data) return { title: 'Không tìm thấy trang', robots: { index: false } };
  const { page, cars } = data;

  const path = `/xe-vinfast-cu/${page.slug}`;
  const title = `VinFast ${page.label} cũ TP.HCM: giá, mua pin hay thuê pin | Lướt Auto`;
  const pins = uniq(cars.map(batteryText).filter(Boolean)).join(', ').toLowerCase();
  const description = cars.length > 0
    ? `${cars.length} xe VinFast ${page.label} cũ đang bán tại TP.HCM, giá ${priceRange(cars)}${pins ? `, có xe ${pins}` : ''}. Mỗi tin ghi odo, biển số, hạn sạc miễn phí. Hẹn xem xe, lái thử, hỗ trợ trả góp.`
    : `Xe VinFast ${page.label} cũ tại TP.HCM, ghi rõ mua pin hay thuê pin, odo, biển số. Nhắn Zalo để Lướt Auto báo khi có xe.`;

  return {
    title: { absolute: title },
    description,
    keywords: page.keywords,
    alternates: { canonical: `${baseUrl}${path}` },
    // Dưới 2 xe thì trang mỏng: vẫn mở cho khách, nhưng không cho lập chỉ mục
    robots: cars.length < MODEL_MIN_CARS_TO_INDEX ? { index: false, follow: true } : undefined,
    openGraph: {
      ...OG_BASE,
      title: `VinFast ${page.label} cũ TP.HCM | Lướt Auto`,
      description,
      url: `${baseUrl}${path}`,
      images: [{ url: cars[0]?.images?.[0]?.url || page.image, alt: `VinFast ${page.label} cũ tại TP.HCM` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `VinFast ${page.label} cũ TP.HCM | Lướt Auto`,
      description,
      images: [cars[0]?.images?.[0]?.url || page.image],
    },
  };
}

/* ---------- Hỏi đáp: dựng từ chính các xe đang bán ---------- */

function buildFaq(page: UsedCarModelPage, cars: UsedCarListing[]): FaqItem[] {
  const name = `VinFast ${page.label}`;
  const faq: FaqItem[] = [];

  if (cars.length > 0) {
    const cheapest = [...cars].sort((a, b) => a.price - b.price)[0];
    faq.push({
      question: `${name} cũ ở TP.HCM giá bao nhiêu?`,
      answer: `Lướt Auto đang có ${cars.length} xe ${name} cũ, giá bán từ ${priceRange(cars)}. Xe rẻ nhất hiện là ${versionOf(cheapest)}, odo ${cheapest.odoKm.toLocaleString('vi-VN')} km${batteryText(cheapest) ? `, ${batteryText(cheapest).toLowerCase()}` : ''}. Giá chênh nhau chủ yếu do đời xe, bản, số km và pin mua hay thuê.`,
    });

    const bought = cars.filter((c) => c.batteryOwnership === 'purchased');
    const leased = cars.filter((c) => c.batteryOwnership === 'leased');
    const pinParts = [
      bought.length > 0 ? `${bought.length} xe mua pin (${priceRange(bought)})` : '',
      leased.length > 0 ? `${leased.length} xe thuê pin (${priceRange(leased)})` : '',
    ].filter(Boolean);
    faq.push({
      question: `${name} cũ có kèm pin không?`,
      answer: `${pinParts.length > 0 ? `Trong kho có ${pinParts.join(' và ')}. ` : ''}Xe mua pin thì giá bán đã gồm pin. Xe thuê pin rẻ hơn lúc mua nhưng người mua trả thêm phí thuê hằng tháng cho VinFast, nên khi so giá phải cộng khoản này. Tin nào cũng ghi rõ xe thuộc loại nào.`,
    });

    faq.push({
      question: `${name} cũ đang bán đi bao nhiêu km?`,
      answer: `Odo các xe ${name} trong kho từ ${odoRange(cars)}. Lướt Auto đối chiếu số km trên đồng hồ với lịch sử bảo dưỡng và giấy tờ trước khi đăng tin.`,
    });

    const wards = wardsOf(cars);
    faq.push({
      question: `Xem xe ${name} cũ ở đâu tại TP.HCM?`,
      answer: `${wards.length > 0 ? `Xe đang đậu tại P. ${wards.join(', P. ')}, TP.HCM. ` : 'Xe đang ở TP.HCM, mỗi tin ghi phường nơi xe đậu. '}Nhắn Zalo hoặc gọi 0916 513 720 để hẹn giờ xem và lái thử trước khi đặt cọc.`,
    });
  }

  faq.push(
    {
      question: `Mua ${name} cũ cần kiểm tra gì về pin?`,
      answer: 'Xem tình trạng pin (SOH) trên xe hoặc tại xưởng dịch vụ VinFast, hỏi thời hạn bảo hành pin còn lại, và với xe thuê pin thì xem hợp đồng thuê. Lướt Auto tra các mục này trước khi bạn đặt cọc.',
    },
    {
      question: `Mua ${name} cũ trả góp được không?`,
      answer: 'Được. Lướt Auto hỗ trợ làm hồ sơ vay ngân hàng. Mức vay và thời hạn tuỳ ngân hàng duyệt theo xe và hồ sơ của bạn.',
    },
  );
  return faq;
}

/* ---------- Nội dung riêng sau danh sách xe ---------- */

function ModelContent({ page, cars, all }: { page: UsedCarModelPage; cars: UsedCarListing[]; all: UsedCarListing[] }) {
  const rows = stockRows(cars, (c) => `${c.trim ? `${c.trim} ` : ''}${c.modelYear}${batteryText(c) ? `, ${batteryText(c).toLowerCase()}` : ''}`);
  const { month, day } = todayLabels();
  const guides = page.guideSlugs
    .map((slug) => BLOG_POSTS.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const others = USED_CAR_MODEL_PAGES
    .filter((p) => p.slug !== page.slug)
    .map((p) => ({ page: p, list: carsOfModel(all, p.model) }))
    .filter((m) => m.list.length >= MODEL_MIN_CARS_TO_INDEX);

  return (
    <>
      {rows.length > 0 && (
        <section id="bang-gia" className="gcm-section scroll-mt-20 pt-0">
          <div className="gcm-container">
            <div className="mb-6 flex flex-col gap-3">
              <h2 className="gcm-h2">Giá VinFast {page.label} cũ tại TP.HCM tháng {month}</h2>
              <p className="gcm-lead">
                Bảng lấy từ {cars.length} xe {page.label} Lướt Auto đang bán, chia theo bản, đời và loại pin. Giá đã gồm pin với xe mua pin; xe thuê pin trả thêm phí thuê hằng tháng cho hãng.
              </p>
            </div>
            <div className="overflow-x-auto rounded-panel border border-line bg-surface">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="bg-tint text-left text-ink-mute">
                    <th className="px-4 py-3 font-medium">Bản, đời, pin</th>
                    <th className="px-4 py-3 font-medium">Số xe</th>
                    <th className="px-4 py-3 font-medium">Odo</th>
                    <th className="px-4 py-3 text-right font-medium">Giá bán</th>
                  </tr>
                </thead>
                <tbody className="tabular text-ink">
                  {rows.map((r) => (
                    <tr key={r.label} className="border-t border-line">
                      <td className="px-4 py-3 font-medium text-navy">{page.label} {r.label}</td>
                      <td className="px-4 py-3">{r.count}</td>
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

      {guides.length > 0 && (
        <section className="gcm-section pt-0">
          <div className="gcm-container">
            <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
              <div>
                <span className="gcm-label">Kinh nghiệm</span>
                <h2 className="gcm-h2 mt-2">Trước khi mua {page.label} cũ</h2>
                <p className="mt-2 text-ink-soft">Pin, bảo hành, giấy tờ và chi phí sang tên là những phần hay làm người mua xe điện cũ tốn tiền ngoài dự tính.</p>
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

      <section className="gcm-section pt-0">
        <div className="gcm-container">
          <h2 className="gcm-h2 mb-6">Dòng xe VinFast cũ khác</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map(({ page: p, list }) => (
              <li key={p.slug}>
                <Link href={`/xe-vinfast-cu/${p.slug}`} className="gcm-card gcm-card-hover flex items-center justify-between gap-4 p-5">
                  <span>
                    <span className="block text-base font-semibold text-navy">VinFast {p.label} cũ TP.HCM</span>
                    <span className="mt-1 block text-sm text-ink-soft">{list.length} xe, {priceRange(list)}</span>
                  </span>
                  <ArrowRight size={18} className="shrink-0 text-ocean" />
                </Link>
              </li>
            ))}
            <li>
              <Link href="/xe-vinfast-cu" className="gcm-card gcm-card-hover flex items-center justify-between gap-4 p-5">
                <span>
                  <span className="block text-base font-semibold text-navy">Tất cả xe VinFast cũ TP.HCM</span>
                  <span className="mt-1 block text-sm text-ink-soft">{all.length} xe đang bán</span>
                </span>
                <ArrowRight size={18} className="shrink-0 text-ocean" />
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}

export default async function DongXePage({ params }: PageProps) {
  const { dongXe } = await params;
  const data = await load(dongXe);
  if (!data) notFound();
  const { page, cars, all } = data;
  const path = `/xe-vinfast-cu/${page.slug}`;
  const faqData = buildFaq(page, cars);

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: 'Trang chủ', url: '/' },
          { name: 'Xe VinFast cũ', url: '/xe-vinfast-cu' },
          { name: `VinFast ${page.label} cũ`, url: path },
        ]}
      />

      {cars.length > 0 && (
        <ItemListSchema
          name={`Xe VinFast ${page.label} cũ đang bán tại TP.HCM, Lướt Auto`}
          items={cars.map((car) => ({
            name: `${car.brand} ${versionOf(car)}`,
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
        basePath={path}
        hideModelFilter
        hero={{
          eyebrow: 'Lướt Auto · Xe VinFast cũ',
          title: (
            <>
              <span className="block">VinFast {page.label} cũ TP.HCM</span>
              <span className="gcm-accent mt-1 block text-[0.6em] leading-tight">
                {cars.length > 0 ? `${cars.length} xe, giá ${priceRange(cars)}` : 'Ghi rõ pin, odo và biển số'}
              </span>
            </>
          ),
          summary: `${page.pitch} Mỗi tin ghi rõ mua pin hay thuê pin, odo, biển số và hạn sạc miễn phí. Hẹn xem xe, lái thử tại TP.HCM, hỗ trợ trả góp và sang tên.`,
          image: page.image,
          crumbs: [
            { href: '/xe-vinfast-cu', label: 'Xe VinFast cũ' },
            { href: path, label: `${page.label} cũ` },
          ],
        }}
        listTitle={`VinFast ${page.label} cũ đang bán tại TP.HCM`}
        faqTitle={`Hỏi đáp mua VinFast ${page.label} cũ`}
        localSection={<ModelContent page={page} cars={cars} all={all} />}
      />
    </>
  );
}
