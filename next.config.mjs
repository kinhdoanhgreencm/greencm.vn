/** @type {import('next').NextConfig} */
const nextConfig = {
  // Tối ưu hóa CSS để giảm render-blocking và cải thiện LCP/FCP
  experimental: {
    optimizeCss: true, // Bật tính năng tối ưu CSS - tự động minify và optimize
  },

  // Compress output để giảm kích thước file
  compress: true,

  async redirects() {
    return [
      {
        source: '/xe-sieu-luot',
        destination: '/xe-vinfast-cu',
        permanent: true,
      },
      // Toàn bộ xe đang ở TP.HCM nên /xe-vinfast-cu là trang TP.HCM; tách lại khi có xe ở vùng khác
      {
        source: '/xe-vinfast-cu/tp-hcm',
        destination: '/xe-vinfast-cu',
        permanent: true,
      },
      // Đã ngừng dịch vụ cho thuê xe
      {
        source: '/thue-xe',
        destination: '/oto-vinfast',
        permanent: true,
      },
      // Đã ngừng ký gửi và thu mua xe cũ; chỉ còn đăng bán
      {
        source: '/ban-xe-cu',
        destination: '/xe-vinfast-cu',
        permanent: true,
      },
      {
        source: '/tin-tuc/thue-thu-vinfast-3-ngay-truoc-khi-mua-xe-cu',
        destination: '/xe-vinfast-cu',
        permanent: true,
      },
    ];
  },
  images: {
    // Cho phép Next.js tối ưu ảnh từ các domain này
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'greencm.vn', // Domain chính của bạn
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'drive.google.com', // Nếu dùng ảnh từ Drive
        pathname: '/**',
      },
      // --- CẤU HÌNH SUPABASE ---
      {
        protocol: 'https',
        hostname: 'zeiyxfdkehwgfbpvgenb.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'via.placeholder.com',
        pathname: '/**',
      },
    ],
    // Tự động chuyển đổi định dạng ảnh sang WebP/AVIF
    formats: ['image/avif', 'image/webp'],
    // Thời gian cache ảnh tối ưu: 31 ngày
    minimumCacheTTL: 2678400,
  },
};

export default nextConfig;