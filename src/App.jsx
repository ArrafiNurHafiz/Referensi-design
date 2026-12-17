import { useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import references from './data/references.json';

const filters = ['Semua', ...new Set(references.map((item) => item.category))];
const urlFor = (route, file) => `/${route}/${file.split('/').map(encodeURIComponent).join('/')}`;
const formatSize = (bytes) =>
  bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
const previewUrl = (item) => (item.file ? urlFor('__reference__', item.file) : item.previewUrl);

function Icon({ name, size = 18 }) {
  const paths = {
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 4 4" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </>
    ),
    external: (
      <>
        <path d="M13 5h6v6M19 5l-9 9" />
        <path d="M19 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-4-4 4 4 4-4" />
        <path d="M5 17v2h14v-2" />
      </>
    ),
    close: <path d="M6 6l12 12M18 6 6 18" />,
    grid: (
      <>
        <rect x="4" y="4" width="6" height="6" rx="1" />
        <rect x="14" y="4" width="6" height="6" rx="1" />
        <rect x="4" y="14" width="6" height="6" rx="1" />
        <rect x="14" y="14" width="6" height="6" rx="1" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function PreviewFrame({ item, compact = false, onReady }) {
  const frame = useRef(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    function ready(event) {
      if (event.source !== frame.current?.contentWindow) return;
      if (event.data !== 'reference:ready' && event.data !== 'reference:unavailable') return;
      const visible = event.data === 'reference:ready';
      setLoaded(visible);
      onReady?.(visible);
    }
    window.addEventListener('message', ready);
    return () => window.removeEventListener('message', ready);
  }, [onReady]);
  useEffect(() => {
    if (!compact) return;
    const element = frame.current;
    const observer = new ResizeObserver(([entry]) => {
      element.style.transform = `scale(${entry.contentRect.width / 1280})`;
    });
    observer.observe(element.parentElement);
    return () => observer.disconnect();
  }, [compact]);
  return (
    <iframe
      ref={frame}
      className={compact ? 'card-preview' : undefined}
      title={`${compact ? 'Tampilan' : 'Preview'} ${item.name}`}
      src={previewUrl(item)}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      data-loaded={loaded}
    />
  );
}

function ReferenceCard({ item, onOpen, paused }) {
  const card = useRef(null);
  const [active, setActive] = useState(false);
  const [missing, setMissing] = useState(!item.thumbnail);
  const autoPreview = missing || matchMedia('(pointer: coarse)').matches;

  useEffect(() => {
    if (!item.file || !autoPreview) return;
    // Limit live documents to visible cards on touch screens.
    const observer = new IntersectionObserver(
      ([entry]) => {
        setActive(entry.intersectionRatio >= 0.6);
      },
      { threshold: 0.6 },
    );
    observer.observe(card.current);
    return () => observer.disconnect();
  }, [item.file, autoPreview]);

  return (
    <article
      className="reference-card"
      ref={card}
      onPointerEnter={(event) => {
        if (!autoPreview && event.pointerType === 'mouse') setActive(true);
      }}
      onPointerLeave={(event) => {
        if (!autoPreview && event.pointerType === 'mouse') setActive(false);
      }}
    >
      <div className="card-art">
        {!missing && (
          <img
            className="card-thumbnail"
            src={item.thumbnail}
            alt={`Desain ${item.name}`}
            loading="lazy"
            onError={() => setMissing(true)}
          />
        )}
        {active && !paused && item.file && <PreviewFrame item={item} compact />}
        <button className="expand" onClick={() => onOpen(item)} aria-label={`Perbesar ${item.name}`}>
          <Icon name="external" size={18} />
        </button>
      </div>
      <button className="card-info" onClick={() => onOpen(item)} aria-label={`Lihat ${item.name}`}>
        <span>
          <strong>{item.name}</strong>
          <small>
            {item.category} · {item.file ? 'HTML tersedia' : 'Gambar dan situs asli'}
          </small>
        </span>
        <span className="card-action">
          Preview <Icon name="arrow" size={16} />
        </span>
      </button>
    </article>
  );
}

export default function App() {
  const root = useRef(null);
  const searchRef = useRef(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Semua');
  const [selected, setSelected] = useState(null);
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const dialog = useRef(null);

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        gsap.from('.intro-copy, .toolbar', {
          y: 12,
          opacity: 0,
          duration: 0.5,
          stagger: 0.025,
          ease: 'power2.out',
          clearProps: 'all',
        });
      },
      root,
    );
    return () => media.revert();
  }, []);

  const visible = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('id');
    return references.filter(
      (item) =>
        (filter === 'Semua' || item.category === filter) &&
        (!term ||
          `${item.name} ${item.category}`.toLocaleLowerCase('id').includes(term) ||
          item.file?.slice(item.file.indexOf('/') + 1, -5).includes(term)),
    );
  }, [query, filter]);

  useEffect(() => {
    if (!selected) return undefined;
    const controller = new AbortController();
    dialog.current.showModal();
    if (selected.file) {
      fetch(urlFor('__reference__', selected.file), { method: 'HEAD', signal: controller.signal })
        .then((response) => {
          if (!response.ok) setPreviewError(true);
        })
        .catch((error) => {
          if (error.name !== 'AbortError') setPreviewError(true);
        });
    }
    return () => controller.abort();
  }, [selected]);

  function openPreview(item) {
    setPreviewLoaded(false);
    setPreviewError(false);
    setSelected(item);
  }

  const designs = visible.filter((item) => item.file || item.thumbnail);
  const links = visible.filter((item) => !item.file && !item.thumbnail);

  return (
    <div className="app" ref={root}>
      <header className="topbar">
        <a className="brand" href="#awal" aria-label="Referensi, ke halaman utama">
          <span className="brand-mark">
            <Icon name="grid" size={16} />
          </span>
          <span>
            referensi<span className="brand-dot">.</span>
          </span>
        </a>
        <div className="topbar-right">
          <span className="topbar-note">Koleksi desain web</span>
          <a href="#koleksi" className="topbar-link">
            Jelajahi koleksi <Icon name="arrow" size={16} />
          </a>
        </div>
      </header>

      <main id="awal">
        <section className="intro">
          <div className="intro-copy">
            <div className="intro-label">
              <span /> PERPUSTAKAAN DESAIN DIGITAL
            </div>
            <h1>
              Temukan ide.
              <br />
              <span>Mulai berkarya.</span>
            </h1>
            <p>Kumpulan referensi website pilihan untuk membantu menemukan inspirasi berikutnya.</p>
            <a className="intro-action" href="#koleksi">
              Lihat koleksi <Icon name="arrow" size={17} />
            </a>
          </div>
          <div className="intro-aside">
            <span>
              Inspirasi yang
              <br />
              siap dijelajahi.
            </span>
            <div className="aside-rule" />
            <p>Preview desain, pelajari detailnya, dan simpan HTML untuk referensi.</p>
            <div className="aside-count">
              <strong>
                {String(references.filter((item) => item.available).length).padStart(2, '0')}
              </strong>
              <span>
                file HTML
                <br />
                dalam koleksi
              </span>
            </div>
          </div>
        </section>

        <section id="koleksi" className="collection">
          <div className="section-heading">
            <div>
              <p className="section-overline">THE COLLECTION</p>
              <h2>
                Jelajahi referensi<span>.</span>
              </h2>
              <p>Gunakan judul atau ikon perbesar untuk melihat detail dan mengunduh HTML.</p>
            </div>
            <span className="total-count">{references.length} referensi</span>
          </div>
          <div className="toolbar">
            <div className="filters" aria-label="Filter kategori">
              {filters.map((name) => (
                <button
                  key={name}
                  className={filter === name ? 'active' : ''}
                  onClick={() => setFilter(name)}
                  aria-pressed={filter === name}
                >
                  {name}
                  {name === 'Semua' && <span>{references.length}</span>}
                </button>
              ))}
            </div>
            <label className="search">
              <Icon name="search" size={18} />
              <span className="sr-only">Cari referensi</span>
              <input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari referensi..."
              />
            </label>
          </div>
          <div className="results-bar">
            <span role="status">
              {designs.length} desain{links.length > 0 && ` · ${links.length} tautan`}
            </span>
            <span>Arahkan kursor untuk berinteraksi</span>
          </div>
          {designs.length > 0 && (
            <div className="reference-grid">
              {designs.map((item) => (
                <ReferenceCard
                  key={item.id}
                  item={item}
                  onOpen={openPreview}
                  paused={Boolean(selected)}
                />
              ))}
            </div>
          )}
          {links.length > 0 && (
            <section className="source-links">
              <h3>Tautan tanpa arsip HTML</h3>
              {links.map((item) => (
                <a key={item.id} href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {item.name} <Icon name="external" size={16} />
                </a>
              ))}
            </section>
          )}
          {!visible.length && (
            <div className="empty-state">
              <h3>Tidak ada referensi ditemukan.</h3>
              <p>Coba kata kunci lain atau pilih kategori yang berbeda.</p>
              <button
                onClick={() => {
                  setQuery('');
                  setFilter('Semua');
                  searchRef.current?.focus();
                }}
              >
                Reset pencarian
              </button>
            </div>
          )}
        </section>
      </main>
      <footer className="footer">
        <a className="brand" href="#awal">
          <span className="brand-mark">
            <Icon name="grid" size={16} />
          </span>
          <span>
            referensi<span className="brand-dot">.</span>
          </span>
        </a>
        <p>Ide bagus dimulai dari rasa ingin tahu.</p>
        <span>Koleksi desain web</span>
      </footer>

      {selected && (
        <dialog
          className="preview-dialog"
          ref={dialog}
          aria-label={`Preview ${selected.name}`}
          onClose={() => setSelected(null)}
          onClick={(event) => {
            if (event.target === event.currentTarget) dialog.current.close();
          }}
        >
          <div className="dialog-header">
            <div>
              <span className="dialog-category">{selected.category}</span>
              <h2>{selected.name}</h2>
            </div>
            <button
              className="close-button"
              onClick={() => dialog.current.close()}
              aria-label="Tutup preview"
            >
              <Icon name="close" size={22} />
            </button>
          </div>
          <div className="dialog-toolbar">
            <div className="file-details">
              <span className="status-dot" />
              {selected.file
                ? `HTML · ${formatSize(selected.size)}`
                : 'Gambar · tanpa HTML lokal'}
            </div>
            <div className="dialog-actions">
              {selected.thumbnail && (
                <a
                  className="secondary-action"
                  href={selected.thumbnail}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Gambar
                </a>
              )}
              {selected.sourceUrl && (
                <a
                  className="secondary-action"
                  href={selected.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Situs asli <Icon name="external" size={16} />
                </a>
              )}
              {selected.file && !previewError && (
                <a
                  className="primary-action"
                  href={urlFor('__reference-download__', selected.file)}
                  download
                >
                  Unduh HTML <Icon name="download" size={16} />
                </a>
              )}
            </div>
          </div>
          <div className="preview-area">
            {!previewLoaded && selected.thumbnail && (
              <img src={selected.thumbnail} alt={`Desain ${selected.name}`} />
            )}
            {previewError ? (
              <div className="preview-message">
                HTML tidak ditemukan. Periksa folder sumber atau arsip ZIP.
              </div>
            ) : selected.file && (
              <PreviewFrame item={selected} onReady={setPreviewLoaded} />
            )}
          </div>
          <p className="preview-note">
            {!selected.file
              ? 'Buka situs asli untuk berinteraksi. Referensi ini tidak menyertakan HTML.'
              : !previewLoaded && !previewError
                ? 'Gambar ditampilkan sampai halaman siap. Beberapa situs memerlukan internet atau akselerasi grafis.'
                : 'Beberapa desain memerlukan internet atau akselerasi grafis. Jangan masukkan data pribadi.'}
          </p>
        </dialog>
      )}
    </div>
  );
}
