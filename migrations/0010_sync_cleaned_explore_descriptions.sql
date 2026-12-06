-- Migration 0010: Sync cleaned single-subject descriptions for banh-cuon-trung and na-chi-lang
-- Additive/non-destructive update only; migrations 0001-0009 remain untouched.

UPDATE cms_explore_items
SET
  summary = 'Bánh cuốn tráng mỏng đập thêm lòng đỏ trứng gà lòng đào béo ngậy, chan nước dùng xương ninh rắc thịt băm thơm lừng.',
  highlights_json = '["Nước chấm ninh từ xương ống ngọt thanh","Ăn kèm măng ớt ngâm quả mắc mật Lạng Sơn","Thưởng thức nóng hổi buổi sáng phố núi"]',
  updated_at = datetime('now')
WHERE id = 'banh-cuon-trung';

UPDATE cms_explore_items
SET
  summary = 'Những trái na mắt mở to, cùi dày ngọt lịm mọc trên các vách núi đá vôi huyện Chi Lăng, tỉnh Lạng Sơn.',
  highlights_json = '["Na Dai Chi Lăng có chỉ dẫn địa lý quốc gia","Vỏ mỏng, mắt nở đều, cùi dày thơm ngọt","Quà biếu ý nghĩa khi đến thăm Lạng Sơn"]',
  updated_at = datetime('now')
WHERE id = 'na-chi-lang';
