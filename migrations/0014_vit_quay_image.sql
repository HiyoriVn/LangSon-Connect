-- Migration 0014: Attach CC BY-SA 4.0 Vit Quay That Khe image (author: Hoangvanjidan, Wikimedia Commons)
-- Additive/non-destructive update only; migrations 0001-0013 remain untouched.

UPDATE cms_explore_items
SET
  image = '/assets/explore/food/vit-quay.jpg',
  gallery_json = '["/assets/explore/food/vit-quay.jpg"]',
  source = 'Ảnh: Hoangvanjidan / Wikimedia Commons (CC BY-SA 4.0: https://commons.wikimedia.org/wiki/File:V%E1%BB%8Bt_quay_th%E1%BA%A5t_kh%C3%AA.jpg) • Nội dung: https://nntm.langson.gov.vn/dn-thienphu/tin-tuc-nong-nghiep-thong-minh%2Fgioi-thieu-vit-quay-lang-son-250135.html',
  updated_at = datetime('now')
WHERE id = 'vit-quay';
