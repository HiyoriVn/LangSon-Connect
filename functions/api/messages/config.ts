import { json } from '../../_lib/http';
import { isMessagingEnabled } from '../../_lib/social';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const enabled = isMessagingEnabled(context.env);
  return json({
    ok: true,
    enabled,
    notice: enabled
      ? 'Nhắn tin riêng chỉ áp dụng giữa các tài khoản đã kết bạn hai chiều (chỉ hỗ trợ văn bản, có báo cáo vi phạm và chặn người dùng).'
      : 'Tính năng nhắn tin riêng đang được tắt theo mặc định để bảo vệ học sinh và người dùng nhỏ tuổi cho đến khi nhóm xác nhận đầy đủ quy trình an toàn.',
  });
};
