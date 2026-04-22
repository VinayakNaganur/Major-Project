import { Link } from 'react-router-dom';

const Footer = () => (
  <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-auto">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Brand */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-gradient-to-br from-sky-500 to-teal-500 rounded-lg flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2v-4m-12 4H5a2 2 0 01-2-2v-4m14 4V9m0 0H5" />
              </svg>
            </div>
            <span className="font-bold text-lg gradient-text">Instadex</span>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
            AI-powered medical scan analysis. Get instant insights from CT, MRI, and X-Ray images in simple language.
          </p>
        </div>

        {/* Links */}
        <div>
          <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-3 text-sm uppercase tracking-wider">Quick Links</h4>
          <ul className="space-y-2">
            {[
              { to: '/', label: 'Home' },
              { to: '/dashboard', label: 'Dashboard' },
              { to: '/reports', label: 'My Reports' },
              { to: '/profile', label: 'Profile' },
            ].map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="text-slate-500 dark:text-slate-400 hover:text-sky-500 dark:hover:text-sky-400 text-sm transition-colors duration-200"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Disclaimer */}
        <div>
          <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-3 text-sm uppercase tracking-wider">Medical Disclaimer</h4>
          <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
            Instadex is an AI-assisted tool and should not replace professional medical advice. Always consult a qualified healthcare professional.
          </p>
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4">
        <p className="text-slate-400 dark:text-slate-500 text-xs">
          © {new Date().getFullYear()} Instadex. All rights reserved.
        </p>
        <p className="text-slate-400 dark:text-slate-500 text-xs flex items-center gap-1">
          Built with
          <svg className="w-3 h-3 text-red-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
          </svg>
          for healthcare
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
