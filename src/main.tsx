import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { matches, readRoute, route, sections } from './content';
import type { Page } from './content';
import { ContentProvider, useContent } from './contentStore';
import { AdminDashboardPage } from './admin';
import { AccountPage, AuthProvider, UserAvatar, useAuth } from './auth';
import { CommunityForumPage } from './community';
import { Digital, Explore, Library, Games } from './pages';
import { FriendsPage, MessagesPage } from './social';
import './style.css';

const navigation: Page[] = ['home', 'digital', 'explore', 'library', 'games', 'community'];

function Home() {
  const { explore, source } = useContent();
  return <>
    <section className="hero">
      <div>
        <p className="hero-label">Nền tảng học tập suốt đời · Xứ Lạng</p>
        <h1>Lạng Sơn<br/>Học tập suốt đời</h1>
        <p className="hero-tagline">Khơi nguồn sáng kiến · Kiến tạo tương lai</p>
        <p>Học kỹ năng số, khám phá Lạng Sơn và làm quen với ngôn ngữ dân tộc.</p>
        <div className="actions">
          <a className="button primary" href={route('digital')}>Bắt đầu học ngay <span aria-hidden="true">→</span></a>
          <a className="button glass" href={route('explore')}>Khám phá Lạng Sơn</a>
        </div>
      </div>
    </section>
    <section className="home-section" aria-labelledby="sections-title">
      <h2 id="sections-title">Các chuyên mục chính</h2>
      <div className="tiles">
        {navigation.slice(1).map(page => {
          const section = sections[page];
          return <a className={'tile tile-' + page} key={page} href={route(page)}>
            <span className="tile-icon" aria-hidden="true">{section.icon}</span>
            <h3>{section.label}</h3>
            {'description' in section && <p>{section.description}</p>}
            <span className="tile-arrow" aria-hidden="true">→</span>
          </a>;
        })}
      </div>
    </section>
    <section className="home-section" aria-labelledby="places-title">
      <div className="section-heading"><h2 id="places-title">Gợi ý khám phá</h2><a href={route('explore')}>Xem các địa điểm →</a></div>
      <div className="cards">
        {source === 'loading' ? (
          <p role="status">Đang tải gợi ý khám phá…</p>
        ) : explore.places.length === 0 ? (
          <p className="empty" role="status">Chưa có địa điểm nào được công bố.</p>
        ) : (
          explore.places.slice(0, 3).map(item => <article key={item.id} className="feature-card">
            {item.image && <img src={item.image} alt={item.title} loading="lazy" />}
            <div className="body"><a href={route('explore', { category: 'places', item: item.id })}>{item.title} →</a></div>
          </article>)
        )}
      </div>
    </section>
  </>;
}

function SearchResults({ query }: { query: string }) {
  const { searchIndex, source } = useContent();
  const results = query ? searchIndex.filter(result => matches(query, result.title, result.description, result.label, result.keywords)) : [];
  return <>
    <h1>Kết quả tìm kiếm</h1>
    <p role="status">{source === 'loading' ? 'Đang tải dữ liệu tìm kiếm…' : query ? `${results.length} kết quả cho “${query}”` : 'Nhập từ khóa để tìm bài học, địa danh hoặc từ vựng.'}</p>
    <div className="result-list">
      {results.map(result => <article key={result.url} className="body">
        <small>{result.label}</small><h2><a href={result.url}>{result.title}</a></h2><p>{result.description}</p>
      </article>)}
    </div>
  </>;
}

function App() {
  const { status, user } = useAuth();
  const { source } = useContent();
  const [{ page, params }, setRoute] = useState(readRoute);
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadDm, setUnreadDm] = useState(0);

  useEffect(() => {
    if (status !== 'authenticated') {
      setUnreadDm(0);
      return;
    }
    let active = true;
    const poll = () => {
      if (document.hidden) return;
      fetch('/api/messages/unread', { credentials: 'same-origin' })
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (active && data?.ok) setUnreadDm(Number(data.unreadCount ?? 0));
        })
        .catch(() => {});
    };
    poll();
    const id = window.setInterval(poll, 15000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [status]);

  useEffect(() => {
    function onNavigate() {
      const next = readRoute();
      setRoute(next);
      setSearch(next.params.get('q') ?? '');
      setMenuOpen(false);
      window.scrollTo(0, 0);
      document.getElementById('main')?.focus({ preventScroll: true });
    }
    window.addEventListener('hashchange', onNavigate);
    return () => window.removeEventListener('hashchange', onNavigate);
  }, []);

  useEffect(() => {
    document.title = page === 'home' ? 'LANGSON CONNECT' : sections[page].label + ' | LANGSON CONNECT';
  }, [page]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (search.trim()) window.location.hash = route('search', { q: search.trim() });
  }

  return <>
    <a className="skip-link" href="#main">Chuyển nhanh tới nội dung chính</a>
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href={route('home')}><img src="/assets/langson-connect-logo.jpg" width="49" height="49" alt="" /><span><strong>LANGSON <em>CONNECT</em></strong><small>Học để tự tin · Lan tỏa quê hương</small></span></a>
        <button className="menu-toggle" aria-expanded={menuOpen} aria-controls="main-nav" onClick={() => setMenuOpen(!menuOpen)}>☰ Menu</button>
        <nav id="main-nav" aria-label="Điều hướng chính" className={menuOpen ? 'open' : ''}>
          {navigation.map(id => <a key={id} href={route(id)} aria-current={page === id ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{sections[id].label}</a>)}
        </nav>
        <form className="site-search" role="search" onSubmit={submitSearch}>
          <input type="search" aria-label="Tìm kiếm toàn trang" placeholder="Tìm trên LANGSON CONNECT" value={search} onChange={event => setSearch(event.target.value)} required maxLength={120} />
          <button type="submit">Tìm</button>
        </form>
        <div className="header-actions">
          {status === 'authenticated' && user && (
            <>
              <a className="button account-link" href={route('friends')} aria-current={page === 'friends' ? 'page' : undefined}>
                Bạn bè
              </a>
              <a className="button account-link" href={route('messages')} aria-current={page === 'messages' ? 'page' : undefined}>
                Tin nhắn{unreadDm > 0 ? <span className="unread-badge">{unreadDm}</span> : null}
              </a>
            </>
          )}
          <a className="button account-link" href={route('account')} aria-current={page === 'account' ? 'page' : undefined}>
            {status === 'authenticated' && user ? (
              <>
                <UserAvatar user={user} size="sm" />
                <span>@{user.username}</span>
              </>
            ) : (
              <span>Đăng nhập</span>
            )}
          </a>
        </div>
      </div>
    </header>
    <main id="main" tabIndex={-1}>
      <aside className="preview-note">
        {source === 'fallback'
          ? 'Không kết nối được máy chủ dữ liệu · Đang hiển thị bản dữ liệu tĩnh dự phòng.'
          : 'Bản dùng thử nội bộ · Nội dung địa phương và từ vựng đang được nhóm rà soát.'}
      </aside>
      {page === 'home' && <Home />}
      {page === 'digital' && <Digital key={params.toString()} params={params} />}
      {page === 'explore' && <Explore key={params.toString()} params={params} />}
      {page === 'library' && <Library key={params.toString()} params={params} />}
      {page === 'games' && <Games />}
      {page === 'search' && <SearchResults query={params.get('q')?.trim() ?? ''} />}
      {page === 'community' && <CommunityForumPage />}
      {page === 'friends' && <FriendsPage />}
      {page === 'messages' && <MessagesPage params={params} />}
      {page === 'account' && <AccountPage />}
      {page === 'admin' && <AdminDashboardPage />}
    </main>
    <footer>
      LANGSON CONNECT · Lạng Sơn Học tập suốt đời ·{' '}
      <a href={route('community')}>Quy tắc cộng đồng & Quyền riêng tư</a>
    </footer>
  </>;
}

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <ContentProvider>
      <App />
    </ContentProvider>
  </AuthProvider>,
);


