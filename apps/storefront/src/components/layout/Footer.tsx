import { Link } from 'react-router';

const COLUMNS = [
  { title: 'Shop', links: ['Dresses', 'Footwear', 'Electronics', 'Jewellery'] },
  { title: 'Help', links: ['Track order', 'Shipping', 'Returns', 'Contact us'] },
  { title: 'Avenzo', links: ['Our story', 'Journal', 'Careers', 'Privacy'] },
];

export function Footer() {
  return (
    <footer className="mt-24 bg-ink text-canvas">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[1.5fr_repeat(3,1fr)] md:px-8">
        <div className="max-w-xs">
          <p className="font-display text-3xl">Avenzo</p>
          <p className="mt-3 text-sm text-canvas/60">
            Considered pieces for everyday life. Free shipping on orders above ₹1,999.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <p className="text-xs font-semibold uppercase tracking-widest text-canvas/50">
              {col.title}
            </p>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((label) => (
                <li key={label}>
                  <Link
                    to="#"
                    className="text-sm text-canvas/80 transition-colors hover:text-canvas"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-canvas/10 py-6 text-center text-xs text-canvas/50">
        © {new Date().getFullYear()} Avenzo. All rights reserved.
      </div>
    </footer>
  );
}
