-- X-LEARN V1.1.2: Restore all 16 original livelihood image paths in D1
-- following project owner confirmation of usage rights (13/12/2026).
-- Does not modify migration history (0018 remains intact).

UPDATE cms_livelihood SET image = '/assets/livelihood/livestock-overview.jpg', updated_at = datetime('now') WHERE id = 'livestock-overview';
UPDATE cms_livelihood SET image = '/assets/livelihood/livestock-goat.jpg', updated_at = datetime('now') WHERE id = 'livestock-goat';
UPDATE cms_livelihood SET image = '/assets/livelihood/livestock-pig.jpg', updated_at = datetime('now') WHERE id = 'livestock-pig';
UPDATE cms_livelihood SET image = '/assets/livelihood/livestock-rabbit.jpg', updated_at = datetime('now') WHERE id = 'livestock-rabbit';

UPDATE cms_livelihood SET image = '/assets/livelihood/crops-overview.jpg', updated_at = datetime('now') WHERE id = 'crops-overview';
UPDATE cms_livelihood SET image = '/assets/livelihood/crops-persimmon.jpg', updated_at = datetime('now') WHERE id = 'crops-persimmon';
UPDATE cms_livelihood SET image = '/assets/livelihood/crops-tangerine.jpg', updated_at = datetime('now') WHERE id = 'crops-tangerine';
UPDATE cms_livelihood SET image = '/assets/livelihood/crops-custard-apple.jpg', updated_at = datetime('now') WHERE id = 'crops-custard-apple';

UPDATE cms_livelihood SET image = '/assets/livelihood/forestry-overview.jpg', updated_at = datetime('now') WHERE id = 'forestry-overview';
UPDATE cms_livelihood SET image = '/assets/livelihood/forestry-star-anise.jpg', updated_at = datetime('now') WHERE id = 'forestry-star-anise';
UPDATE cms_livelihood SET image = '/assets/livelihood/forestry-pine.jpg', updated_at = datetime('now') WHERE id = 'forestry-pine';
UPDATE cms_livelihood SET image = '/assets/livelihood/forestry-cinnamon.jpg', updated_at = datetime('now') WHERE id = 'forestry-cinnamon';

UPDATE cms_livelihood SET image = '/assets/livelihood/aquaculture-overview.jpg', updated_at = datetime('now') WHERE id = 'aquaculture-overview';
UPDATE cms_livelihood SET image = '/assets/livelihood/aquaculture-carp.jpg', updated_at = datetime('now') WHERE id = 'aquaculture-carp';
UPDATE cms_livelihood SET image = '/assets/livelihood/aquaculture-grass-carp.jpg', updated_at = datetime('now') WHERE id = 'aquaculture-grass-carp';
UPDATE cms_livelihood SET image = '/assets/livelihood/aquaculture-babylon-snail.jpg', updated_at = datetime('now') WHERE id = 'aquaculture-babylon-snail';
