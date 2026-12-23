/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

const kitchens = [
  { name: "Traditional Ethiopian", image: "/images/menu/traditional-ethiopian.jpg" },
  { name: "Breakfast & Omelettes", image: "/images/menu/special-omelette.jpg" },
  { name: "Fast Food & Pizza", image: "/images/menu/chicken-pizza.jpg" },
  { name: "Juices & Shakes", image: "/images/menu/avocado-juice.jpg" },
];

const favorites = [
  { name: "Shiro Tegabino", image: "/images/menu/shiro-tegabino.jpg", id: "f1000000-0000-4000-8000-000000000003", price: 280 },
  { name: "Tibs Firfir", image: "/images/menu/tibs-firfir.jpg", id: "f1000000-0000-4000-8000-000000000004", price: 380 },
  { name: "Kitfo", image: "/images/menu/kitfo.jpg", id: "f1000000-0000-4000-8000-000000000001", price: 520 },
];

function WovenRule() {
  return (
    <svg className="woven-rule" viewBox="0 0 320 24" preserveAspectRatio="xMinYMid slice" aria-hidden="true">
      <defs>
        <pattern id="woven" width="32" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 12 16 2 32 12 16 22Z M8 12 16 7 24 12 16 17Z" fill="none" stroke="currentColor" strokeWidth="1" />
          <path d="M0 2 6 6 M26 18 32 22 M0 22 6 18 M26 6 32 2" stroke="currentColor" strokeWidth="1" />
        </pattern>
      </defs>
      <path fill="url(#woven)" d="M0 0h320v24H0z" />
    </svg>
  );
}

function Arrow() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="arrow-icon" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function HomePage() {
  return (
    <>
      <section className="home-hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <WovenRule />
            <h1>A table in <em>Addis.</em></h1>
            <p>From clay-pot shiro to breakfast and fresh juices, find your next favorite at Ella Kitchen Café.</p>
            <div className="hero-actions">
              <Link href="/menu" className="hero-button">Browse the menu <Arrow /></Link>
              <Link href="/contact" className="hero-link">Visit the café <Arrow /></Link>
            </div>
            <div className="hero-location"><span className="location-mark" aria-hidden="true" /> Bole Road, Addis Ababa</div>
          </div>
          <figure className="hero-photo">
            <img src="/images/menu/shiro.jpg" alt="Clay pot of shiro served with injera" loading="eager" />
            <figcaption><span>From the kitchen</span><strong>Shiro</strong></figcaption>
          </figure>
        </div>
      </section>

      <section className="home-section">
        <div className="section-heading">
          <div><p className="section-kicker">The menu</p><h2>Explore the kitchens</h2></div>
          <Link href="/menu" className="text-link">Full menu <Arrow /></Link>
        </div>
        <div className="kitchen-grid">
          {kitchens.map((kitchen) => (
            <Link key={kitchen.name} href={`/menu?category=${encodeURIComponent(kitchen.name)}`} className="kitchen-item">
              <div className="kitchen-image"><img src={kitchen.image} alt="" loading="lazy" /></div>
              <div className="kitchen-label"><h3>{kitchen.name}</h3><Arrow /></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="favorites-section">
        <div className="home-section">
          <div className="section-heading">
            <div><p className="section-kicker">From the menu</p><h2>House favorites</h2></div>
          </div>
          <div className="favorite-list">
            {favorites.map((dish) => (
              <Link key={dish.id} href={`/menu/${dish.id}`} className="favorite-row">
                <img src={dish.image} alt="" loading="lazy" />
                <h3>{dish.name}</h3>
                <span className="favorite-price">{dish.price} ETB</span>
                <Arrow />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="home-visit">
        <div><p className="section-kicker">Find us</p><h2>Bole Road, near Edna Mall.</h2></div>
        <Link href="/contact" className="text-link">Café details <Arrow /></Link>
      </section>
    </>
  );
}
