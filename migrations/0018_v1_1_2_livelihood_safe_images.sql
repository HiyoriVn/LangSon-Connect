-- X-LEARN V1.1.2: Link 9 livelihood articles to already-published team video posters
-- and verified Explore specialty photos, without restoring any of the 26 held V1.1.1 URLs.
-- Only updates rows still pointing to held /assets/livelihood/* paths to preserve manual CMS edits.

UPDATE cms_livelihood
SET image = '/assets/videos/livelihood/posters/goat.jpg', updated_at = datetime('now')
WHERE id = 'livestock-goat' AND image LIKE '/assets/livelihood/%';

UPDATE cms_livelihood
SET image = '/assets/videos/livelihood/posters/pig.jpg', updated_at = datetime('now')
WHERE id = 'livestock-pig' AND image LIKE '/assets/livelihood/%';

UPDATE cms_livelihood
SET image = '/assets/videos/livelihood/posters/rabbit.jpg', updated_at = datetime('now')
WHERE id = 'livestock-rabbit' AND image LIKE '/assets/livelihood/%';

UPDATE cms_livelihood
SET image = '/assets/videos/livelihood/posters/carp.jpg', updated_at = datetime('now')
WHERE id = 'aquaculture-carp' AND image LIKE '/assets/livelihood/%';

UPDATE cms_livelihood
SET image = '/assets/videos/livelihood/posters/grass-carp.jpg', updated_at = datetime('now')
WHERE id = 'aquaculture-grass-carp' AND image LIKE '/assets/livelihood/%';

UPDATE cms_livelihood
SET image = '/assets/explore/food/hong-bao-lam.jpg', updated_at = datetime('now')
WHERE id = 'crops-persimmon' AND image LIKE '/assets/livelihood/%';

UPDATE cms_livelihood
SET image = '/assets/explore/food/quyt-bac-son.jpg', updated_at = datetime('now')
WHERE id = 'crops-tangerine' AND image LIKE '/assets/livelihood/%';

UPDATE cms_livelihood
SET image = '/assets/na-chi-lang.jpg', updated_at = datetime('now')
WHERE id = 'crops-custard-apple' AND image LIKE '/assets/livelihood/%';

UPDATE cms_livelihood
SET image = '/assets/explore/food/hoa-hoi-lang-son.jpg', updated_at = datetime('now')
WHERE id = 'forestry-star-anise' AND image LIKE '/assets/livelihood/%';
