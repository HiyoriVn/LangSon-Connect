-- Migration 0008: Attach 2-photo album (Mông Trắng & Mông Đen) to trang-phuc-mong
UPDATE cms_explore_items
SET gallery_json = '["/assets/explore/costumes/mong-trang.jpg","/assets/explore/costumes/mong-den.jpg"]',
    updated_at = datetime('now')
WHERE id = 'trang-phuc-mong';
