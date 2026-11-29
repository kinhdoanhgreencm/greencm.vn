'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, MessageCircle, ArrowUpRight, PlayCircle } from 'lucide-react';
import { usedCarTitle, batteryLabel, freeChargingLabel, plateAreaLabel, formatPrice, COMMITMENTS, usedCarPlace, usedCarSummary } from '../lib/usedCarLabels';
import { UsedCarListing } from '../types';
import UsedCarShowcase from './UsedCarShowcase';

interface UsedCarDetailViewProps {
  car: UsedCarListing;
  similarCars: UsedCarListing[];
  /** Trang dòng xe tương ứng, ví dụ { href: '/xe-vinfast-cu/vf3', label: 'VF3' } */
  modelPage?: { href: string; label: string };
}

const ZALO_URL = 'https://zalo.me/0916513720';
const FALLBACK_IMAGE = '/images/home/dau-noi.webp';

const UsedCarDetailView: React.FC<UsedCarDetailViewProps> = ({ car, similarCars, modelPage }) => {
  const plate = plateAreaLabel(car);
  const equipment = car.equipment ?? [];

  const specs: { k: string; v: string }[] = [
    { k: 'Đời xe', v: String(car.modelYear) },
    ...(car.registrationYear && car.registrationYear !== car.modelYear ? [{ k: 'Đăng ký', v: String(car.registrationYear) }] : []),
    { k: 'Odo', v: `${car.odoKm.toLocaleString('vi-VN')} km` },
    ...(batteryLabel(car) ? [{ k: 'Pin', v: batteryLabel(car)! }] : []),
    ...(plate ? [{ k: 'Biển số', v: plate }] : []),
    ...(car.color ? [{ k: 'Màu xe', v: car.color }] : []),
    ...(freeChargingLabel(car) ? [{ k: 'Free sạc', v: car.freeChargingUntil! }] : []),
    { k: 'Xe đang ở', v: usedCarPlace(car) },
  ];

  return (
    <div className="min-h-screen bg-page">
      <UsedCarShowcase car={car} />

      <div id="mo-ta" className="gcm-container scroll-mt-20 pt-12 pb-16 md:pt-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 lg:gap-10">
          <div className="lg:col-span-2">
            <p className="gcm-label">Mô tả xe</p>
            <h2 className="gcm-h2 mt-2 mb-5">{usedCarTitle(car)}</h2>

            <dl className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {specs.map((s) => (
                <div key={s.k} className="rounded-panel border border-line bg-surface px-4 py-3">
                  <dt className="text-xs text-ink-mute">{s.k}</dt>
                  <dd className="mt-0.5 font-semibold tabular text-navy">{s.v}</dd>
                </div>
              ))}
            </dl>

            <div className="space-y-3 leading-relaxed text-ink-soft">
              {car.description && <p className="whitespace-pre-line text-ink">{car.description}</p>}
              <p>{usedCarSummary(car)}</p>
            </div>

            {equipment.length > 0 && (
              <div className="mt-8">
                <h3 className="gcm-h3 mb-3">Xe được trang bị</h3>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {equipment.map((e) => (
                    <li key={e} className="flex gap-2 text-ink">
                      <Check size={18} className="mt-0.5 shrink-0 text-ocean" /> {e}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 rounded-panel border border-line bg-tint p-5">
              <p className="font-semibold text-navy">Cam kết của Lướt Auto</p>
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {COMMITMENTS.map((c) => (
                  <li key={c} className="flex gap-2 text-ink">
                    <Check size={18} className="mt-0.5 shrink-0 text-ocean" /> {c}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-ink-soft">Hỗ trợ trả góp ngân hàng, lái thử xe.</p>
            </div>

            {modelPage && (
              <Link href={modelPage.href} className="gcm-link mt-8">
                Xem tất cả VinFast {modelPage.label} cũ đang bán tại TP.HCM <ArrowUpRight size={16} />
              </Link>
            )}

            {car.videoUrl && (
              <a href={car.videoUrl} target="_blank" rel="noopener noreferrer" className="gcm-link mt-8">
                <PlayCircle size={18} /> Xem video xe thật trên kênh của Lướt Auto
              </a>
            )}
          </div>

          {/* Giá + Zalo */}
          <div className="lg:col-span-1">
            <div className="gcm-card sticky top-24 p-6">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-ink-soft">Giá bán</span>
                <span className="text-3xl font-semibold tabular text-ocean">{formatPrice(car.price)}</span>
              </div>

              {car.status === 'sold' && (
                <div className="mt-5 rounded-panel border border-line bg-tint p-4 text-center text-ink-soft">
                  Xe này đã được bán. Xem các xe tương tự bên dưới hoặc nhắn Zalo để nhờ tìm xe.
                </div>
              )}

              <a href={ZALO_URL} target="_blank" rel="noopener noreferrer" className="gcm-btn gcm-btn-lg mt-5 w-full">
                <MessageCircle size={18} /> {car.status === 'sold' ? 'Nhờ tìm xe qua Zalo' : 'Hỏi qua Zalo'}
              </a>
            </div>
          </div>
        </div>

        {similarCars.length > 0 && (
          <div className="mt-16">
            <h2 className="gcm-h2 mb-6">Xe tương tự đang có</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {similarCars.map((similar) => (
                <Link
                  key={similar.id}
                  href={`/xe-vinfast-cu/xe/${similar.slug}`}
                  className="group gcm-card gcm-card-hover relative overflow-hidden"
                >
                  <div className="gcm-photo aspect-[16/9] rounded-none">
                    <Image
                      src={similar.images?.[0]?.url || FALLBACK_IMAGE}
                      alt={`${similar.brand} ${similar.model} ${similar.modelYear}`}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                  </div>
                  <div className="flex items-start justify-between gap-4 p-4">
                    <div>
                      <h3 className="gcm-h3 mb-1">{usedCarTitle(similar)}</h3>
                      <div className="font-semibold tabular text-ocean">Giá bán {formatPrice(similar.price)}</div>
                    </div>
                    <span className="gcm-arrow-box">
                      <ArrowUpRight size={16} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UsedCarDetailView;
