import { useEffect, useMemo, useState } from 'react';
import { useListProducts } from '@workspace/api-client-react';
import { ArrowRight, Check, ChevronRight, Menu, Minus, Plus, RefreshCw, Search, ShoppingBag, Snowflake, Trash2, X } from 'lucide-react';
import AuthControl from './components/auth-control';
import WeatherSection from './components/weather-section';

type Category = 'Jackets' | 'Pants' | 'Gloves' | 'Goggles' | 'Helmets' | 'Boots' | 'Skis';
type Product = { id: string; name: string; category: Category; price: number; color: string; detail: string };
type CartLine = { id: string; quantity: number };

const categories = ['All', 'Jackets', 'Pants', 'Gloves', 'Goggles', 'Helmets', 'Boots', 'Skis'] as const;
type Filter = typeof categories[number];
const CART_KEY = 'snow-nest-gear-cart-v2';
function readCart(): CartLine[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((line): line is CartLine => typeof line?.id === 'string' && Number.isInteger(line?.quantity) && line.quantity > 0);
  } catch { return []; }
}
const formatKwd = (amount: number) => `KWD ${amount.toFixed(2)}`;

function ProductArt({ product }: { product: Product }) {
  const common = { fill: 'none', stroke: '#1B2A4A', strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return <svg className={`product-art art-${product.category.toLowerCase()}`} viewBox="0 0 300 220" role="img" aria-label={`${product.category} illustration`}>
    <ellipse cx="150" cy="186" rx="83" ry="10" fill="#1B2A4A" opacity=".08" />
    {product.category === 'Jackets' && <g {...common} fill={product.color}><path d="M116 54 91 67 70 115l25 12 13-24v67h84v-67l13 24 25-12-21-48-25-13-18-9h-30z" /><path d="m132 44 18 14 18-14M150 59v111" fill="none" /><path d="M115 125h20m50 0h-20" fill="none" /></g>}
    {product.category === 'Pants' && <g {...common} fill={product.color}><path d="M105 50h90l-5 57-9 70h-33l-4-59-4 59h-33l-8-70z" /><path d="M107 105h86M150 54v52" fill="none" /></g>}
    {product.category === 'Gloves' && <g {...common} fill={product.color}><path d="M99 154c-9-4-11-12-8-21l14-47c2-7 12-5 11 3l-5 23 12-47c2-8 13-6 11 3l-7 45 13-48c2-8 13-5 11 3l-9 47 13-36c3-8 14-4 11 4l-12 45 11-22c4-7 13-2 10 5l-14 38c-8 20-42 24-61 5z" /><path d="m100 146 26 9" fill="none" /></g>}
    {product.category === 'Goggles' && <g {...common}><path d="M62 102h29l8-19h102l8 19h29l-7 44c-2 14-12 23-28 23h-19c-17 0-28-11-32-28l-3-12-3 12c-4 17-15 28-32 28h-19c-16 0-26-9-28-23z" fill={product.color} /><path d="M62 105 42 92m196 13 20-13M108 118c0 18 8 29 23 29 14 0 22-11 22-29m17 0c0 18 8 29 23 29 15 0 23-11 23-29" fill="none" /></g>}
    {product.category === 'Helmets' && <g {...common} fill={product.color}><path d="M76 134c0-47 29-79 73-79s75 32 75 79v13H76z" /><path d="M67 147h166l-10 15H78z" /><path d="M125 65v25m50-25v25m-55 70v19m60-19v19" fill="none" /></g>}
    {product.category === 'Boots' && <g {...common} fill={product.color}><path d="M103 52h66v73l23 19 28 10c9 3 13 12 10 20l-2 7H88l-6-13c-4-10 2-21 12-26l9-5z" /><path d="M118 78h38m-38 17h38m-38 17h38m-34 16v24m-4-68 7 7m-7 10 7 7" fill="none" /></g>}
    {product.category === 'Skis' && <g {...common}><path d="M100 39 72 180m79-144-28 142" stroke={product.color} strokeWidth="18" /><path d="M99 39c-10 1-15 7-16 15m68-18c10 1 15 7 16 15M69 181c-8 5-9 12-2 15 6 2 12-3 15-12m37-1c-8 5-9 12-2 15 6 2 12-3 15-12" fill="none" /><path d="m91 97 38 8m-43 22 39 8" /></g>}
  </svg>;
}

function App() {
  const productQuery = useListProducts({ query: { staleTime: 60_000 } });
  const products = productQuery.data ?? [];
  const [cart, setCart] = useState<CartLine[]>(readCart);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addedId, setAddedId] = useState('');
  useEffect(() => { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }, [cart]);
  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setCartOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cartOpen]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => (filter === 'All' || product.category === filter) && `${product.name} ${product.category} ${product.detail}`.toLowerCase().includes(query));
  }, [filter, products, search]);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + (products.find((product) => product.id === item.id)?.price || 0) * item.quantity, 0);
  const cartTotal = productQuery.data && cart.every((item) => products.some((product) => product.id === item.id)) ? formatKwd(total) : '—';
  function addToCart(product: Product) {
    setCart((current) => {
      const existing = current.find((line) => line.id === product.id);
      return existing ? current.map((line) => line.id === product.id ? { ...line, quantity: line.quantity + 1 } : line) : [...current, { id: product.id, quantity: 1 }];
    });
    setAddedId(product.id);
    setCartOpen(true);
    window.setTimeout(() => setAddedId((id) => id === product.id ? '' : id), 1400);
  }
  function changeQuantity(id: string, change: number) {
    setCart((current) => current.map((line) => line.id === id ? { ...line, quantity: line.quantity + change } : line).filter((line) => line.quantity > 0));
  }
  function closeMenu() { setMenuOpen(false); }

  return <div>
    <header className="site-header">
      <a className="brand" href="#home" aria-label="Snow Nest home" data-testid="link-home-logo" onClick={closeMenu}><span className="brand-mark" aria-hidden="true">N<Snowflake className="brand-flake" /></span><span>snow nest</span></a>
      <nav className={`nav-links${menuOpen ? ' is-visible' : ''}`} aria-label="Main navigation" data-testid="navigation-main">
        <a href="#home" data-testid="link-home" onClick={closeMenu}>Home</a><a href="#weather" data-testid="link-weather" onClick={closeMenu}>Weather</a><a href="#shop" data-testid="link-shop" onClick={closeMenu}>Shop gear</a><a href="#about" data-testid="link-about" onClick={closeMenu}>Our approach</a><a href="#contact" data-testid="link-contact" onClick={closeMenu}>Contact</a>
      </nav>
      <div className="header-actions">
        <AuthControl />
        <button className="cart-trigger" type="button" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`} data-testid="button-open-cart"><ShoppingBag size={16} strokeWidth={1.8} /><span>Your bag</span><span className="cart-count" data-testid="text-cart-count">{cartCount}</span></button>
        <button className="mobile-menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} data-testid="button-mobile-menu">{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
      </div>
    </header>
    <main>
      <section className="hero" id="home" aria-label="Snow Nest ski gear">
        <img className="hero-image" src="https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1800&q=85" alt="Snowy Alpine peaks beneath a clear winter sky" onError={(event) => { event.currentTarget.style.display = 'none'; }} data-testid="img-hero-alps" />
        <div className="hero-content"><div className="eyebrow">A little closer to the mountains</div><h1>Your cozy start<br />to the slopes</h1><p>Thoughtful layers and mountain-ready essentials for the days you’ll remember long after the snow melts.</p><a className="primary-button" href="#shop" data-testid="button-shop-now">Shop now <ArrowRight size={16} /></a></div>
        <span className="hero-note">Good gear · Great mountain days</span>
      </section>
      <WeatherSection onProductClick={(productId) => {
        setFilter('All');
        window.setTimeout(() => {
          const product = document.getElementById(`product-${productId}`);
          if (product) {
            window.history.replaceState(null, '', `#product-${productId}`);
            product.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 0);
      }} />
      <section className="section-shell" id="shop">
        <div className="section-heading"><div><div className="section-kicker">Made for the mountain</div><h2>Gear up for<br />your kind of winter.</h2></div><p className="section-intro">The useful, lovely things that make a snow day feel like yours. Start with the essentials; stay for the fresh air.</p></div>
        <div className="search-row" id="gear">
          <label className="search-box"><Search size={17} aria-hidden="true" /><input type="search" placeholder="Search gear by name or type" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search ski gear by name or category" data-testid="input-product-search" /></label>
          <div className="sample-note" data-testid="text-sample-pricing-note">Catalog prices in KWD. No live inventory or sales.</div>
        </div>
        <div className="filter-row" role="group" aria-label="Filter products by category" data-testid="filters-products">
          {categories.map((category) => <button type="button" key={category} className={`filter-chip${filter === category ? ' is-active' : ''}`} aria-pressed={filter === category} onClick={() => setFilter(category)} data-testid={`button-filter-${category.toLowerCase()}`}>{category}</button>)}
        </div>
        {productQuery.isLoading ? <div className="catalog-state" role="status" data-testid="status-products-loading">Loading the Snow Nest catalog…</div>
          : productQuery.isError ? <div className="catalog-state" role="alert" data-testid="status-products-error"><h3>We couldn’t load the gear catalog.</h3><p>Confirm the Supabase product table is set up, then try again.</p><button className="catalog-retry" type="button" onClick={() => void productQuery.refetch()}><RefreshCw size={14} /> Try again</button></div>
          : products.length === 0 ? <div className="catalog-state" role="status" data-testid="status-products-empty"><h3>The catalog is empty.</h3><p>Add active products to the Snow Nest catalog in Supabase.</p></div>
          : <div className="ticket-grid" data-testid="grid-products">
            {filtered.map((product) => <article id={`product-${product.id}`} className="ticket-card" key={product.id} data-testid={`card-product-${product.id}`}>
              <div className="ticket-image-wrap product-image-wrap"><ProductArt product={product} /><span className="ticket-tag">{product.category}</span></div>
              <div className="ticket-body"><div className="ticket-location"><Snowflake size={12} />{product.detail}</div><h3 data-testid={`text-product-name-${product.id}`}>{product.name}</h3><div className="ticket-meta"><span className="day-count">{product.category}</span><span className="price" data-testid={`text-price-${product.id}`}>{formatKwd(product.price)}</span></div>
                <button className="add-button" type="button" onClick={() => addToCart(product)} aria-label={`Add ${product.name} to cart`} data-testid={`button-add-${product.id}`}>{addedId === product.id ? <><span>Added to your bag</span><Check size={16} /></> : <><span>Add to cart</span><Plus size={16} /></>}</button>
              </div>
            </article>)}
            {filtered.length === 0 && <div className="no-results" role="status" data-testid="status-no-results"><Search size={24} /><h3>No gear found just yet.</h3><p>Try another name or choose a different category.</p></div>}
          </div>}
      </section>
      <section className="experience-band" id="about"><div className="experience-inner"><div><div className="section-kicker">A softer landing in the Alps</div><h2>Good gear. More time<br />for the good part.</h2><p>Snow Nest is a small, thoughtful edit of ski-day essentials for Gulf travelers dreaming of winter. Browse curated gear and catalog prices, then make room for the part that matters: being out there together.</p></div><div className="experience-stamp" aria-label="Made for mountain days">Made for<br />mountain<br />days <Snowflake size={19} /></div></div></section>
      <section className="contact-section" id="contact"><div><div className="section-kicker">Need a hand choosing?</div><h2>We’re just a note away.</h2><p className="contact-note">Demo contact address — not a monitored shop inbox.</p></div><a className="contact-link" href="mailto:hello@snownest.example" data-testid="link-contact-email">hello@snownest.example <ArrowRight size={16} /></a></section>
    </main>
     <footer className="site-footer"><div className="footer-inner"><a className="brand footer-brand" href="#home" data-testid="link-footer-home"><span className="brand-mark" aria-hidden="true">N<Snowflake className="brand-flake" /></span><span>snow nest</span></a><div className="footer-copy">A cozy start to your next Alpine escape.<br /><a href="mailto:hello@snownest.example" data-testid="link-footer-email">hello@snownest.example</a> · Catalog prices in KWD; checkout is not available.</div></div></footer>
    <div className={`cart-overlay${cartOpen ? ' is-open' : ''}`} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }} data-testid="cart-overlay">
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Your cart" data-testid="panel-cart">
        <div className="cart-head"><h2>Your bag <span className="cart-count" data-testid="text-cart-count-drawer">{cartCount}</span></h2><button className="icon-button" type="button" aria-label="Close cart" onClick={() => setCartOpen(false)} data-testid="button-close-cart"><X size={18} /></button></div>
        {cart.length === 0 ? <div className="cart-empty" data-testid="status-cart-empty"><ShoppingBag size={34} strokeWidth={1.4} /><h3>Your mountain day starts here.</h3><p>Your bag is empty. Choose a gear essential and we’ll keep it here for you.</p><button type="button" className="primary-button" onClick={() => { setCartOpen(false); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }} data-testid="button-browse-gear">Browse gear <ChevronRight size={15} /></button></div> : <div className="cart-items" data-testid="list-cart-items">
            {cart.map((line) => { const product = products.find((item) => item.id === line.id); if (!product) return <div className="cart-item" key={line.id} data-testid={`item-cart-${line.id}`}><div className="cart-item-info"><h3>Product temporarily unavailable</h3><p>The live catalog hasn’t returned this item.</p></div><button className="icon-button" type="button" aria-label={`Remove unavailable product ${line.id}`} onClick={() => setCart((current) => current.filter((item) => item.id !== line.id))}><Trash2 size={15} /></button></div>; return <div className="cart-item" key={line.id} data-testid={`item-cart-${line.id}`}>
             <div className="cart-thumb"><ProductArt product={product} /></div><div className="cart-item-info"><h3>{product.name}</h3><p>{product.category} · catalog price</p><div className="cart-item-price">{formatKwd(product.price * line.quantity)}</div></div>
            <button className="icon-button" type="button" aria-label={`Remove ${product.name}`} onClick={() => setCart((current) => current.filter((item) => item.id !== line.id))} data-testid={`button-remove-${line.id}`}><Trash2 size={15} /></button>
            <div className="quantity-control"><button className="icon-button" type="button" aria-label={`Remove one ${product.name}`} onClick={() => changeQuantity(line.id, -1)} data-testid={`button-decrease-${line.id}`}><Minus size={13} /></button><span data-testid={`text-quantity-${line.id}`}>{line.quantity}</span><button className="icon-button" type="button" aria-label={`Add one ${product.name}`} onClick={() => changeQuantity(line.id, 1)} data-testid={`button-increase-${line.id}`}><Plus size={13} /></button></div>
          </div>; })}
        </div>}
         {cart.length > 0 && <div className="cart-foot"><div className="cart-total"><span>Subtotal</span><span data-testid="text-cart-total">{cartTotal}</span></div><button type="button" className="primary-button" disabled aria-label="Checkout is not available in this demo" data-testid="button-checkout-unavailable">Checkout unavailable in this demo</button><p className="cart-disclaimer">Catalog pricing only. No order or payment is taken.</p></div>}
      </aside>
    </div>
  </div>;
}
export default App;
