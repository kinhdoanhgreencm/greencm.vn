'use client';

import React from 'react';
import { Car, MessageCircle } from 'lucide-react';

const ZALO_URL = 'https://zalo.me/0916513720';

interface UsedCarEmptyStateProps {
  hasActiveFilters?: boolean;
}

const UsedCarEmptyState: React.FC<UsedCarEmptyStateProps> = ({ hasActiveFilters = false }) => {
  return (
    <div className="gcm-card mx-auto max-w-3xl p-6 text-center md:p-10">
      <div className="gcm-icon-box mx-auto mb-5">
        <Car size={20} />
      </div>
      <h2 className="gcm-h2 mb-3">
        {hasActiveFilters ? 'Chưa có xe khớp với tìm kiếm của bạn' : 'Xe sắp về'}
      </h2>
      <p className="mx-auto mb-6 max-w-xl leading-relaxed text-ink-soft">
        {hasActiveFilters
          ? 'Hiện chưa có xe nào khớp với bộ lọc bạn chọn. Nhắn Zalo dòng xe, màu và tầm giá bạn cần, Lướt Auto báo ngay khi có xe phù hợp về.'
          : 'Lướt Auto đang chuẩn bị đợt xe VinFast cũ mới. Nhắn Zalo dòng xe, màu và tầm giá bạn cần, Lướt Auto báo ngay khi có xe phù hợp về.'}
      </p>
      <a href={ZALO_URL} target="_blank" rel="noopener noreferrer" className="gcm-btn gcm-btn-lg">
        <MessageCircle size={18} /> Nhắn Zalo tìm xe
      </a>
    </div>
  );
};

export default UsedCarEmptyState;
