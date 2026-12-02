import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { SITE_NAME } from './config';
import {
  BUSINESSES,
  businessDistanceKm,
  matchesSearchQuery,
  type BusinessListing,
  type CategoryId,
  type CityFilter,
} from './data/businesses';
import { CATEGORY_LABELS, CITY_LABELS, type Language } from './i18n';
import { BusinessMiniSite } from './components/BusinessMiniSite';
import { ListBusinessModal } from './components/ListBusinessModal';
import { PostCommunityModal } from './components/PostCommunityModal';
import { Footer, Loader, PillNav, TopBar, TransitionVeil, usePreload, useView } from './fiber/Shell';
import { useStackCards } from './fiber/StackHome';
import { Tunnel } from './fiber/Tunnel';
import { BunaScene } from './fiber/Buna';
import { CategoryList, JobsTeaser, Manifesto, Marquee } from './fiber/HomeSections';
import { Plans } from './fiber/Plans';
import { Silk } from './fiber/Silk';
import { GlitchDefs } from './fiber/fx';
// admin and posters are only for you, so phones don't download them
const AdminPage = lazy(() => import('./fiber/Admin').then((m) => ({ default: m.AdminPage })));
const LoungePage = lazy(() => import('./fiber/Lounge').then((m) => ({ default: m.LoungePage })));
const PosterPage = lazy(() => import('./fiber/Poster').then((m) => ({ default: m.PosterPage })));
import Lenis from 'lenis';
import { AboutPage, BIZ_CATEGORIES, CategoriesPage, JobsPage, WorksPage, type NearState } from './fiber/Pages';

const DEFAULT_PAGE_TITLE =
  'Habesha UAE Hub | Ethiopian & Eritrean Restaurants, Salons, Cargo & Jobs in Sharjah & Dubai';

function getBusinessIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const id =
    new URLSearchParams(window.location.search).get('business') ??
    window.location.pathname.match(/\/b\/([^/]+)\/?$/)?.[1] ??
    null;
  return id && BUSINESSES.some((b) => b.id === id) ? id : null;
}

function getInitialSearchQuery(): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get('q') ?? '';
}

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem('habesha_uae_lang');
  return saved === 'am' ? 'am' : 'en';
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => getInitialLanguage());
  const [searchQuery, setSearchQuery] = useState(() => getInitialSearchQuery());
  const [selectedCity, setSelectedCity] = useState<CityFilter>('All UAE');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('All');
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(() =>
    getBusinessIdFromUrl()
  );
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [listModalCategory, setListModalCategory] = useState<
    Exclude<CategoryId, 'All'>
  >('Restaurants & Cafes');
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);

  const openListModal = (category?: CategoryId) => {
    setListModalCategory(
      category && category !== 'All' ? category : 'Restaurants & Cafes'
    );
    setIsListModalOpen(true);
  };

  useEffect(() => {
    document.documentElement.lang = lang === 'am' ? 'am' : 'en';
    try {
      window.localStorage.setItem('habesha_uae_lang', lang);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [lang]);

  useEffect(() => {
    const handlePopState = () => {
      setActiveBusinessId(getBusinessIdFromUrl());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const activeBusiness = useMemo(
    () => BUSINESSES.find((b) => b.id === activeBusinessId) ?? null,
    [activeBusinessId]
  );

  useEffect(() => {
    if (activeBusiness) {
      const displayName =
        lang === 'am' && activeBusiness.nameAm
          ? activeBusiness.nameAm
          : activeBusiness.name;
      document.title = `${displayName} | ${SITE_NAME}`;
    } else {
      document.title = DEFAULT_PAGE_TITLE;
    }
  }, [activeBusiness, lang]);

  const handleOpenBusiness = (business: BusinessListing) => {
    setActiveBusinessId(business.id);
    const url = new URL(window.location.href);
    url.searchParams.set('business', business.id);
    window.history.pushState({ businessId: business.id }, '', url.toString());
  };

  const handleBackToDirectory = () => {
    setActiveBusinessId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('business');
    // coming from a /b/<id>/ page: go back to the home page
    if (/\/b\/[^/]+\/?$/.test(url.pathname)) url.pathname = url.pathname.replace(/b\/[^/]+\/?$/, '');
    window.history.pushState({}, '', url.toString());
  };

  // "Closest to me": the person's position, asked only when they press the button
  const [near, setNear] = useState<NearState>('off');
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const toggleNear = () => {
    if (near === 'on') {
      setNear('off');
      return;
    }
    if (!('geolocation' in navigator)) {
      setNear('denied');
      return;
    }
    setNear('asking');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMe({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setNear('on');
      },
      () => setNear('denied'),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 }
    );
  };
  const distances = useMemo(() => {
    const out: Record<string, number> = {};
    if (near !== 'on' || !me) return out;
    for (const b of BUSINESSES) {
      const d = businessDistanceKm(b, me);
      if (d !== null) out[b.id] = d;
    }
    return out;
  }, [near, me]);

  const filteredBusinesses = useMemo(() => {
    const query = searchQuery.trim();

    const matched = BUSINESSES.filter((biz) => {
      const cityKeyword =
        selectedCity === 'Sharjah (Al Qasimiah)'
          ? 'sharjah'
          : selectedCity === 'Dubai (Deira)'
          ? 'dubai'
          : selectedCity === 'Abu Dhabi'
          ? 'abu dhabi'
          : '';
      const matchesBranchCity =
        Boolean(cityKeyword) &&
        Boolean(
          biz.branches?.some((branch) =>
            branch.area.toLowerCase().includes(cityKeyword)
          )
        );
      const matchesCity =
        selectedCity === 'All UAE' ||
        biz.cityFilter === selectedCity ||
        matchesBranchCity;
      const matchesCategory =
        selectedCategory === 'All' || biz.category === selectedCategory;

      if (!matchesCity || !matchesCategory) return false;
      if (!query) return true;

      const haystack = [
        biz.name,
        biz.nameAm ?? '',
        biz.category,
        CATEGORY_LABELS.en[biz.category],
        CATEGORY_LABELS.am[biz.category],
        biz.area,
        biz.areaAm ?? '',
        biz.exactLocation,
        biz.exactLocationAm ?? '',
        biz.cityFilter,
        CITY_LABELS.en[biz.cityFilter],
        CITY_LABELS.am[biz.cityFilter],
        biz.description,
        biz.descriptionAm ?? '',
        ...(biz.branches ?? []).map((branch) =>
          [
            branch.name,
            branch.nameAm ?? '',
            branch.area,
            branch.areaAm ?? '',
          ].join(' ')
        ),
        ...biz.keywords,
        ...biz.menuItems.map((item) =>
          [
            item.name,
            item.nameAm ?? '',
            item.description,
            item.descriptionAm ?? '',
            item.section,
            item.sectionAm ?? '',
          ].join(' ')
        ),
      ].join(' ');

      return matchesSearchQuery(haystack, query);
    });
    const list = [...matched];
    const hasDist = Object.keys(distances).length > 0;
    // Pinned businesses go first, but only where it makes sense:
    // - with "Closest to me" on: pinned ones within 12 km of the person, nearest first, then everyone by distance
    // - otherwise: pinned first, then featured, then the rest
    const PIN_RADIUS_KM = 12;
    const rank = (b: BusinessListing) => {
      const d = distances[b.id];
      if (hasDist) return b.pinned && d !== undefined && d <= PIN_RADIUS_KM ? 0 : 1;
      return b.pinned ? 0 : b.isFeatured ? 1 : 2;
    };
    list.sort((a, b) => {
      const r = rank(a) - rank(b);
      if (r) return r;
      if (hasDist) return (distances[a.id] ?? 1e9) - (distances[b.id] ?? 1e9);
      return 0;
    });
    return list;
  }, [searchQuery, selectedCity, selectedCategory, distances]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCity('All UAE');
    setSelectedCategory('All');
  };

  const { view, go, covering } = useView();
  const [posterId] = useState(() => new URLSearchParams(window.location.search).get('poster'));
  const [isAdmin, setIsAdmin] = useState(() => window.location.hash === '#admin');
  useEffect(() => {
    const onHash = () => setIsAdmin(window.location.hash === '#admin');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const cards = useStackCards();
  const progress = usePreload(useMemo(() => ['/src/assets/images/menu_jebena_coffee_1795987154140.jpg', ...cards.slice(0, 8).map((c) => c.url)], [cards]));
  const [loaded, setLoaded] = useState(
    () => typeof window !== 'undefined' && (Boolean(getBusinessIdFromUrl()) || window.location.hash.length > 1)
  );

  // smooth, weighted scrolling on mouse and trackpad (phones keep native touch scrolling)
  useEffect(() => {
    if (activeBusiness || isAdmin || posterId || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({
      lerp: 0.11,
      prevent: (node: HTMLElement) => Boolean(node.closest?.('[role="dialog"], [data-lenis-prevent], .overflow-y-auto')),
    });
    let raf = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, [activeBusiness, isAdmin, posterId]);

  if (posterId) return <Suspense fallback={null}><PosterPage id={posterId} /></Suspense>;
  if (isAdmin) return <Suspense fallback={null}><AdminPage /></Suspense>;

  if (activeBusiness) {
    return (
      <BusinessMiniSite
        business={activeBusiness}
        lang={lang}
        onChangeLang={setLang}
        onBack={handleBackToDirectory}
        onOpenBusiness={handleOpenBusiness}
      />
    );
  }

  const openList = () => openListModal(selectedCategory);
  const openBusinessById = (id: string) => {
    const b = BUSINESSES.find((x) => x.id === id);
    if (b) handleOpenBusiness(b);
  };

  return (
    <div className="fx min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <GlitchDefs />
      {!loaded && <Loader progress={progress} onDone={() => setLoaded(true)} />}
      <TransitionVeil covering={covering} />
      <TopBar lang={lang} onChangeLang={setLang} go={go} onList={openList} visible={loaded} />
      <PillNav lang={lang} view={view} go={go} visible={loaded} />

      {view === 'home' && (
        <main key="home">
          <BunaScene
            lang={lang}
            ready={loaded}
            count={BUSINESSES.length}
            catCount={BIZ_CATEGORIES.length}
            onSearch={(q) => {
              setSearchQuery(q);
              setSelectedCity('All UAE');
              setSelectedCategory('All');
              go('works');
            }}
            onFindCafes={() => {
              setSelectedCategory('Restaurants & Cafes');
              setSearchQuery('');
              setSelectedCity('All UAE');
              go('works');
            }}
          />
          <Tunnel lang={lang} onOpenBusinessId={openBusinessById} />
          <Manifesto lang={lang} />
          <Marquee lang={lang} />
          <CategoryList
            lang={lang}
            onPick={(c) => {
              setSelectedCategory(c);
              setSearchQuery('');
              setSelectedCity('All UAE');
              go('works');
            }}
          />
          <Plans lang={lang} onList={openList} onSample={() => openBusinessById('abyssinia-star-restaurant')} />
          <JobsTeaser lang={lang} onAll={() => go('jobs')} />
          <Silk lang={lang} onList={openList} />
        </main>
      )}

      {view !== 'home' && (
        <main key={view}>
          {view === 'works' && (
            <WorksPage
              lang={lang}
              businesses={filteredBusinesses}
              searchQuery={searchQuery}
              onSearch={setSearchQuery}
              city={selectedCity}
              onCity={setSelectedCity}
              category={selectedCategory}
              onCategory={setSelectedCategory}
              onOpen={handleOpenBusiness}
              onReset={resetFilters}
              onList={openList}
              near={near}
              onNear={toggleNear}
              distances={distances}
            />
          )}
          {view === 'categories' && (
            <CategoriesPage
              lang={lang}
              onPick={(c) => {
                setSelectedCategory(c);
                setSearchQuery('');
                setSelectedCity('All UAE');
                go('works');
              }}
            />
          )}
          {view === 'jobs' && (
            <JobsPage lang={lang} city={selectedCity} onCity={setSelectedCity} onPost={() => setIsPostModalOpen(true)} />
          )}
          {view === 'lounge' && (
            <Suspense fallback={<div className="min-h-[100svh]" />}>
              <LoungePage lang={lang} />
            </Suspense>
          )}
          {view === 'about' && (
            <AboutPage
              lang={lang}
              onList={openList}
              onPickCity={(c) => {
                setSelectedCity(c);
                setSelectedCategory('All');
                go('works');
              }}
              onPickCategory={(c) => {
                setSelectedCategory(c);
                go('works');
              }}
            />
          )}
          {view !== 'lounge' && <Footer lang={lang} onList={openList} />}
        </main>
      )}

      <ListBusinessModal
        lang={lang}
        isOpen={isListModalOpen}
        initialCategory={listModalCategory}
        onClose={() => setIsListModalOpen(false)}
      />

      <PostCommunityModal
        lang={lang}
        isOpen={isPostModalOpen}
        onClose={() => setIsPostModalOpen(false)}
      />
    </div>
  );
}
