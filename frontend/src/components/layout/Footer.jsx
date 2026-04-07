import { Link } from 'react-router-dom';
import { FiFacebook, FiInstagram, FiYoutube } from 'react-icons/fi';
import BrandLogo from './BrandLogo.jsx';

export default function Footer() {
  return (
    <footer className="bg-accent-dark text-white mt-0">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1">
          <div className="mb-4 inline-flex items-center rounded-xl bg-white/95 px-3 py-2 shadow-sm">
            <BrandLogo size="footer" className="h-16 sm:h-20" />
          </div>
          <p className="text-gray-400 text-sm leading-relaxed mb-4">
            Nepal's trusted marketplace for everyday essentials, fashion, electronics, and more.
          </p>
          <div className="flex gap-3">
            {[[FiFacebook,'#'],[FiInstagram,'#'],[FiYoutube,'#']].map(([Icon, href], i) => (
              <a key={i} href={href} className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center hover:bg-danger transition-colors">
                <Icon size={15} />
              </a>
            ))}
          </div>
        </div>

        {[
          { title: 'Shop', links: [['Electronics', '/products?search=electronics'], ['Fashion', '/products?search=fashion'], ['Home', '/products?search=home'], ['Beauty', '/products?search=beauty']] },
          { title: 'Support', links: [['My Orders', '/account/orders'], ['About Us', '/#about-us'], ['Contact Us', '#'], ['Shipping Policy', '#'], ['Return Policy', '#']] },
          { title: 'Contact', isText: true, items: ['Kathmandu, Nepal', 'info@buygaram.com.np', '+977-9800000000', 'Sun-Fri: 9am - 6pm'] },
        ].map((col) => (
          <div key={col.title}>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-4">{col.title}</h4>
            <ul className="space-y-2">
              {col.isText
                ? col.items.map((t) => <li key={t} className="text-sm text-gray-400">{t}</li>)
                : col.links.map(([label, href]) => (
                    <li key={label}>
                      <Link to={href} className="text-sm text-gray-400 hover:text-white transition-colors">{label}</Link>
                    </li>
                  ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-gray-500">
        (c) {new Date().getFullYear()} Buy Garam Pvt. Ltd. All rights reserved.
      </div>
    </footer>
  );
}

