'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, MessageCircle, ArrowDown, MapPin } from 'lucide-react';
import { UsedCarListing } from '../types';
import { batteryLabel, freeChargingLabel, plateAreaLabel, formatPrice, usedCarPlace, usedCarTitle } from '../lib/usedCarLabels';

const ZALO_URL = 'https://zalo.me/0916513720';
const FALLBACK_IMAGE = '/images/home/dau-noi.webp';

interface Props {
  car: UsedCarListing;
}

/** Thông tin in dưới từng thẻ ảnh, lặp vòng theo số ảnh. */
function cardCaptions(car: UsedCarListing): { k: string; v: string }[] {
  const out: { k: string; v: string }[] = [];
  out.push({ k: 'Odo', v: `${car.odoKm.toLocaleString('vi-VN')} km` });
  const pin = batteryLabel(car);
  if (pin) out.push({ k: 'Pin', v: pin });
  const plate = plateAreaLabel(car);
  if (plate) out.push({ k: 'Biển số', v: plate });
  const free = freeChargingLabel(car);
  if (free) out.push({ k: 'Ưu đãi', v: free });
  out.push({ k: 'Đời xe', v: String(car.modelYear) });
  if (car.color) out.push({ k: 'Màu xe', v: car.color });
  (car.equipment ?? []).slice(0, 4).forEach((e) => out.push({ k: 'Trang bị', v: e }));
  return out;
}

/** Hai câu đầu của mô tả, để phần đầu trang gọn. */
function shortIntro(car: UsedCarListing): string {
  const src = (car.description || '').replace(/\s+/g, ' ').trim();
  if (src) {
    // Chỉ coi là hết câu khi sau dấu chấm là khoảng trắng hoặc hết chuỗi (giữ nguyên số như 24.700 km)
    const sentences = src.split(/(?<=[.!?])\s+/);
    const two = sentences.slice(0, 2).join(' ').trim();
    return two.length > 220 ? `${two.slice(0, 217).trimEnd()}…` : two;
  }
  return `Xe đang ở ${usedCarPlace(car)}. Hẹn xem xe, lái thử tại chỗ, hỗ trợ trả góp ngân hàng và sang tên.`;
}

const pad = (n: number) => String(n).padStart(2, '0');

const UsedCarShowcase: React.FC<Props> = ({ car }) => {
  const images = car.images && car.images.length > 0 ? car.images : [{ url: FALLBACK_IMAGE, alt: usedCarTitle(car) }];
  const n = images.length;
  const [active, setActive] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const captions = cardCaptions(car);
  const title = usedCarTitle(car);

  const go = useCallback(
    (to: number) => {
      const next = ((to % n) + n) % n;
      if (next === active) return;
      setPrev(active);
      setActive(next);
    },
    [active, n],
  );

  // Sau khi ảnh mới hiện xong thì bỏ lớp ảnh cũ
  useEffect(() => {
    if (prev === null) return;
    const t = setTimeout(() => setPrev(null), 700);
    return () => clearTimeout(t);
  }, [prev, active]);

  // Tải trước ảnh kế tiếp để bấm sang không bị trống
  useEffect(() => {
    if (n < 2) return;
    const img = new window.Image();
    img.src = images[(active + 1) % n].url;
  }, [active, n, images]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(active + 1);
    if (e.key === 'ArrowLeft') go(active - 1);
  };

  // Dải thẻ: nối danh sách hai lần để lúc nào cũng có thẻ "kế tiếp" phía sau
  const strip = n > 1 ? [...images, ...images] : [];
  const tags = [batteryLabel(car), plateAreaLabel(car) ? `Biển ${plateAreaLabel(car)!.toLowerCase()}` : null, freeChargingLabel(car)].filter(Boolean) as string[];

  const controls = n > 1 && (
    <div className="flex items-center gap-4 sm:gap-5">
      <div className="flex gap-2.5">
        <button type="button" onClick={() => go(active - 1)} aria-label="Ảnh trước" className="flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-surface text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white">
          <ChevronLeft size={20} />
        </button>
        <button type="button" onClick={() => go(active + 1)} aria-label="Ảnh sau" className="flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-surface text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white">
          <ChevronRight size={20} />
        </button>
      </div>
      <div className="relative h-px flex-1 bg-line-strong" aria-hidden="true">
        <span
          className="absolute inset-y-[-1px] left-0 bg-navy transition-[width] duration-700 motion-reduce:transition-none"
          style={{ width: `${((active + 1) / n) * 100}%` }}
        />
      </div>
      <p className="tabular text-navy" aria-live="polite">
        <span className="text-4xl font-semibold">{pad(active + 1)}</span>
        <span className="ml-1 text-sm text-ink-mute">/ {pad(n)}</span>
      </p>
    </div>
  );

  return (
    <section
      aria-roledescription="carousel"
      aria-label={`Ảnh xe ${title}`}
      onKeyDown={onKey}
      className="bg-surface pt-16 text-navy [--card-gap:0.75rem] [--card-w:8.25rem] sm:[--card-w:10rem] xl:[--card-w:11rem]"
    >
      <div className="gcm-container pb-10 pt-6 lg:pb-14 lg:pt-8">
        <nav aria-label="Đường dẫn" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-ink-mute">
          <Link href="/" className="transition-colors hover:text-navy">Trang chủ</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link href="/xe-vinfast-cu" className="transition-colors hover:text-navy">Lướt Auto</Link>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
          {/* Chữ bên trái */}
          <div className="flex flex-col">
            <span className="mb-4 block h-[3px] w-8 rounded-full bg-navy" aria-hidden="true" />
            <p className="flex items-center gap-1.5 text-sm text-ink-soft">
              <MapPin size={16} aria-hidden="true" /> {usedCarPlace(car)}
            </p>
            <h1 className="mt-3 font-semibold leading-[0.95] tracking-[-0.03em] text-navy">
              <span className="block text-lg font-medium text-ink-soft">{car.brand}</span>
              <span className="block" style={{ fontSize: 'clamp(3rem, 7vw, 5.5rem)' }}>
                {car.model}{car.trim ? ` ${car.trim}` : ''}
              </span>
              <span className="mt-2 block text-xl font-medium text-ink md:text-2xl">
                {car.modelYear}{car.color ? ` · màu ${car.color}` : ''}
              </span>
            </h1>

            {tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {tags.map((t) => (
                  <span key={t} className="gcm-badge">{t}</span>
                ))}
              </div>
            )}

            <p className="mt-5 max-w-[46ch] leading-relaxed text-ink-soft">{shortIntro(car)}</p>

            <div className="mt-6">
              <p className="text-xs text-ink-mute">{car.status === 'sold' ? 'Đã bán' : 'Giá bán'}</p>
              <p className={`text-3xl font-semibold tabular ${car.status === 'sold' ? 'text-ink-mute line-through' : 'text-ocean'}`}>{formatPrice(car.price)}</p>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <a href={ZALO_URL} target="_blank" rel="noopener noreferrer" className="gcm-btn gcm-btn-lg">
                <MessageCircle size={18} /> {car.status === 'sold' ? 'Nhờ tìm xe qua Zalo' : 'Hỏi qua Zalo'}
              </a>
              <a href="#mo-ta" className="gcm-btn-ghost gcm-btn-lg">
                Xem mô tả <ArrowDown size={16} />
              </a>
            </div>

            {car.status !== 'available' && (
              <span className="mt-5 inline-flex self-start rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                {car.status === 'sold' ? 'Xe này đã bán' : 'Xe đã có người đặt cọc'}
              </span>
            )}

            {controls && <div className="mt-auto hidden pt-8 lg:block">{controls}</div>}
          </div>

          {/* Ảnh lớn + dải thẻ trượt bên phải; trên điện thoại ảnh nằm trên cùng */}
          <div
            className="order-first min-w-0 lg:order-none"
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1));
              touchX.current = null;
            }}
          >
            <div className="gcm-photo aspect-[4/3] bg-tint">
              {prev !== null && (
                <Image key={`m-${prev}`} src={images[prev].url} alt="" fill sizes="(max-width: 1024px) 100vw, 640px" className="object-cover" />
              )}
              <Image
                key={`m-${active}`}
                src={images[active].url}
                alt={images[active].alt || `${title}, ảnh ${active + 1}`}
                fill
                priority={active === 0}
                sizes="(max-width: 1024px) 100vw, 640px"
                className={`object-cover ${prev !== null ? 'animate-showcase-in motion-reduce:animate-none' : ''}`}
              />
              {car.status === 'sold' && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/60">
                  <span className="rounded-full bg-navy px-4 py-1.5 text-lg font-semibold text-white">Đã bán</span>
                </div>
              )}
            </div>

            {n > 1 && (
              <div className="mt-4 overflow-hidden [mask-image:linear-gradient(90deg,#000_88%,transparent)]">
                <ol
                  className="flex gap-[var(--card-gap)] transition-transform duration-700 ease-[cubic-bezier(.22,.8,.24,1)] motion-reduce:transition-none"
                  style={{ transform: `translateX(calc(-${active + 1} * (var(--card-w) + var(--card-gap))))` }}
                >
                  {strip.map((img, i) => {
                    const idx = i % n;
                    const cap = captions[idx % captions.length];
                    const upcoming = i > active && i <= active + 4;
                    return (
                      <li key={i} className="shrink-0" style={{ width: 'var(--card-w)' }} aria-hidden={!upcoming}>
                        <button
                          type="button"
                          tabIndex={upcoming ? 0 : -1}
                          onClick={() => go(idx)}
                          aria-label={`Xem ảnh ${idx + 1} trên ${n}`}
                          className="group block w-full text-left"
                        >
                          <span className="relative block aspect-[4/3] overflow-hidden rounded-[14px] bg-tint ring-1 ring-line transition-all duration-300 group-hover:-translate-y-1 group-hover:ring-navy/40">
                            <Image
                              src={img.url}
                              alt=""
                              fill
                              sizes="180px"
                              className="object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </span>
                          <span className="mt-2 block text-[0.6875rem] text-ink-mute">Ảnh {pad(idx + 1)} · {cap.k}</span>
                          <span className="truncate text-sm font-semibold leading-snug text-navy" style={{ display: 'block' }}>{cap.v}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            {controls && <div className="mt-5 lg:hidden">{controls}</div>}
          </div>
        </div>
      </div>
    </section>
  );
};

export default UsedCarShowcase;
