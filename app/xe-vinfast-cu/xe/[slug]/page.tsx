import type { Metadata } from 'next';
import { OG_BASE, OG_IMAGES } from '@/lib/seo';
import { notFound } from 'next/navigation';
import XeChiTietClient from './XeChiTietClient';
import { BreadcrumbSchema, CarSchema } from '../../../../components/SchemaMarkup';
import { getUsedCarBySlug, getSimilarUsedCars, isStaleSold, getAllUsedCarSlugsForSitemap } from '../../../../lib/usedCars';
import { usedCarSeoTitle, usedCarSeoDescription } from '../../../../lib/usedCarLabels';
import { modelPageOf } from '../../../../lib/usedCarModels';

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://greencm.vn';

// Ảnh mặc định khi xe chưa có ảnh thật: bản nén 1200x630
const DEFAULT_CAR_OG_IMAGE = OG_IMAGES.otoVinFast;

// Dựng sẵn và lưu đệm 5 phút; trang quản trị gọi revalidatePath khi sửa tin
export const revalidate = 300;

export async function generateStaticParams() {
  const cars = await getAllUsedCarSlugsForSitemap();
  return cars.map((c) => ({ slug: c.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

function buildCarTitle(car: NonNullable<Awaited<ReturnType<typeof getUsedCarBySlug>>>): string {
  return `${car.brand} ${car.model} ${car.trim || ''} ${car.modelYear}`.replace(/\s+/g, ' ').trim();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const car = await getUsedCarBySlug(slug, { strict: true });

  if (!car) {
    return { title: 'Không tìm thấy xe', robots: { index: false } };
  }

  const carTitle = buildCarTitle(car);
  const pageTitle = usedCarSeoTitle(car);
  const description = usedCarSeoDescription(car);
  const cover = car.images?.[0];
  const ogImage = cover
    ? { url: cover.url, width: cover.width || 1200, height: cover.height || 900 }
    : DEFAULT_CAR_OG_IMAGE;
  const url = `${baseUrl}/xe-vinfast-cu/xe/${slug}`;

  return {
    // absolute: tiêu đề đã có "| Lướt Auto", không gắn thêm hậu tố chung của web
    title: { absolute: pageTitle },
    description,
    alternates: { canonical: url },
    // Bán quá 60 ngày: vẫn mở cho người có link, nhưng Google gỡ dần khỏi kết quả
    robots: isStaleSold(car) ? { index: false, follow: true } : undefined,
    openGraph: {
      ...OG_BASE,
      title: pageTitle,
      description,
      url,
      images: [{ url: ogImage.url, width: ogImage.width, height: ogImage.height, alt: carTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description,
      images: [ogImage.url],
    },
  };
}

export default async function XeChiTietPage({ params }: PageProps) {
  const { slug } = await params;
  const car = await getUsedCarBySlug(slug, { strict: true });

  if (!car) {
    notFound();
  }

  const similarCars = car.status === 'sold' ? await getSimilarUsedCars(car.model, car.slug) : [];
  const carTitle = buildCarTitle(car);
  const url = `${baseUrl}/xe-vinfast-cu/xe/${slug}`;
  const modelPage = modelPageOf(car.model);
  const modelLink = modelPage ? { href: `/xe-vinfast-cu/${modelPage.slug}`, label: modelPage.label } : undefined;

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: 'Trang chủ', url: '/' },
          { name: 'Xe VinFast cũ', url: '/xe-vinfast-cu' },
          ...(modelLink ? [{ name: `VinFast ${modelLink.label} cũ`, url: modelLink.href }] : []),
          { name: carTitle, url: `/xe-vinfast-cu/xe/${slug}` },
        ]}
      />
      <CarSchema
        name={`${carTitle} cũ tại Lướt Auto, ${car.region}`}
        url={url}
        model={car.model}
        modelYear={car.modelYear}
        mileageKm={car.odoKm}
        color={car.color || undefined}
        previousOwnersCount={car.previousOwnersCount || undefined}
        image={car.images?.map(img => img.url)}
        price={car.price}
        availability={car.status === 'sold' ? 'OutOfStock' : 'InStock'}
      />
      <XeChiTietClient car={car} similarCars={similarCars} modelPage={modelLink} />
    </>
  );
}
