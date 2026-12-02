import type { UsedCarListing } from '../types';
import { formatPrice } from './usedCarLabels';

/**
 * Trang riêng từng dòng xe: /xe-vinfast-cu/vf3, /vf5, /vf8.
 * Trang luôn mở cho người có link, nhưng chỉ cho Google lập chỉ mục và đưa vào sitemap
 * khi dòng xe có từ MODEL_MIN_CARS_TO_INDEX xe đang bán hoặc đã cọc.
 */
export const MODEL_MIN_CARS_TO_INDEX = 2;

export interface UsedCarModelPage {
  /** Đoạn đường dẫn: /xe-vinfast-cu/{slug} */
  slug: string;
  /** Giá trị cột model trong bảng used_cars */
  model: string;
  /** Tên hiển thị: "VF3" */
  label: string;
  /** Ảnh đầu trang */
  image: string;
  /** Một câu cho phần đầu trang, nói dòng xe hợp với ai */
  pitch: string;
  /** Bài tin tức liên quan, xếp theo độ sát */
  guideSlugs: string[];
  keywords: string[];
}

export const USED_CAR_MODEL_PAGES: UsedCarModelPage[] = [
  {
    slug: 'vf3',
    model: 'VF3',
    label: 'VF3',
    image: '/images/xe/vf3.webp',
    pitch: 'Xe điện cỡ nhỏ 4 chỗ, dễ đậu trong hẻm và chung cư, hợp đi lại trong thành phố.',
    guideSlugs: [
      'vf3-cu-mua-pin-hay-thue-pin',
      'pin-mua-va-pin-thue-chenh-gia-bao-nhieu',
      'xe-vinfast-cu-con-hop-dong-thue-pin',
      'cach-kiem-tra-soh-pin-xe-vinfast-cu',
      'checklist-20-diem-kiem-tra-xe-vinfast-cu',
      'thu-tuc-sang-ten-xe-o-to-dien-cu',
    ],
    keywords: ['vf3 cũ tphcm', 'vinfast vf3 cũ', 'vf3 cũ mua pin', 'giá vf3 cũ', 'vf3 cũ thuê pin'],
  },
  {
    slug: 'vf5',
    model: 'VF5',
    label: 'VF5',
    image: '/images/xe/vf5.webp',
    pitch: 'SUV cỡ A 5 chỗ, nhiều người mua để đi gia đình hoặc chạy dịch vụ.',
    guideSlugs: [
      'mua-xe-vinfast-cu-chay-dich-vu-dieu-kien-len-app',
      'pin-mua-va-pin-thue-chenh-gia-bao-nhieu',
      'cach-kiem-tra-soh-pin-xe-vinfast-cu',
      'xe-dien-vinfast-mat-gia-bao-nhieu-sau-1-2-3-nam',
      'checklist-20-diem-kiem-tra-xe-vinfast-cu',
    ],
    keywords: ['vf5 cũ tphcm', 'vinfast vf5 plus cũ', 'vf5 cũ mua pin', 'giá vf5 cũ', 'vf5 cũ chạy dịch vụ'],
  },
  {
    slug: 'vf8',
    model: 'VF8',
    label: 'VF8',
    image: '/images/xe/vf8.webp',
    pitch: 'SUV cỡ D 5 chỗ, rộng và đi đường dài tốt, xe cũ rẻ hơn xe mới nhiều.',
    guideSlugs: [
      'vf8-eco-cu-hay-vf6-moi-ngan-sach-800-trieu',
      'xe-dien-vinfast-mat-gia-bao-nhieu-sau-1-2-3-nam',
      'tra-cuu-bao-hanh-pin-vinfast-xe-cu',
      'cach-kiem-tra-soh-pin-xe-vinfast-cu',
      'le-phi-truoc-ba-xe-dien-cu-2-phan-tram',
    ],
    keywords: ['vf8 cũ tphcm', 'vinfast vf8 cũ', 'vf8 plus cũ', 'giá vf8 cũ', 'vf8 lướt'],
  },
];

export function findModelPage(slug: string): UsedCarModelPage | undefined {
  return USED_CAR_MODEL_PAGES.find((p) => p.slug === slug);
}

export function modelPageOf(model: string): UsedCarModelPage | undefined {
  const key = model.trim().toLowerCase();
  return USED_CAR_MODEL_PAGES.find((p) => p.model.toLowerCase() === key);
}

export function carsOfModel(cars: UsedCarListing[], model: string): UsedCarListing[] {
  const key = model.trim().toLowerCase();
  return cars.filter((c) => c.model.trim().toLowerCase() === key);
}

/* ---------- Số liệu rút từ kho, dùng chung cho trang chính và trang dòng xe ---------- */

export const uniq = <T,>(list: T[]) => Array.from(new Set(list));

const km = (n: number) => n.toLocaleString('vi-VN');

export function priceRange(cars: UsedCarListing[]): string {
  const prices = cars.map((c) => c.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? formatPrice(min) : `${formatPrice(min)} đến ${formatPrice(max)}`;
}

export function odoRange(cars: UsedCarListing[]): string {
  const odos = cars.map((c) => c.odoKm);
  const min = Math.min(...odos);
  const max = Math.max(...odos);
  return min === max ? `${km(min)} km` : `${km(min)} đến ${km(max)} km`;
}

export function wardsOf(cars: UsedCarListing[]): string[] {
  return uniq(cars.map((c) => (c.ward || '').replace(/^(P\.|Phường)\s*/i, '').trim()).filter(Boolean));
}

export function batteryText(car: UsedCarListing): string {
  return car.batteryOwnership === 'purchased' ? 'Mua pin' : car.batteryOwnership === 'leased' ? 'Thuê pin' : '';
}

export interface StockRow {
  label: string;
  count: number;
  years: string;
  battery: string;
  odo: string;
  price: string;
  minPrice: number;
}

/** Gom xe theo khoá (dòng xe, hoặc bản + đời), mỗi nhóm một hàng bảng giá, xếp theo giá thấp nhất. */
export function stockRows(cars: UsedCarListing[], keyOf: (c: UsedCarListing) => string): StockRow[] {
  const groups = new Map<string, UsedCarListing[]>();
  cars.forEach((c) => {
    const key = keyOf(c);
    groups.set(key, [...(groups.get(key) || []), c]);
  });
  return Array.from(groups.entries())
    .map(([label, list]) => {
      const years = uniq(list.map((c) => c.modelYear)).sort();
      return {
        label,
        count: list.length,
        years: years.length > 1 ? `${years[0]} đến ${years[years.length - 1]}` : String(years[0]),
        battery: uniq(list.map(batteryText).filter(Boolean)).join(', ') || 'Xem trong tin',
        odo: odoRange(list),
        price: priceRange(list),
        minPrice: Math.min(...list.map((c) => c.price)),
      };
    })
    .sort((a, b) => a.minPrice - b.minPrice);
}

/** "11/2026" và "29/11/2026" theo giờ Việt Nam */
export function todayLabels() {
  const parts = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
  return { month: `${get('month')}/${get('year')}`, day: `${get('day')}/${get('month')}/${get('year')}` };
}
