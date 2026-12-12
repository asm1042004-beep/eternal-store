import { Link } from 'react-router-dom';
import { useLang } from '../../context/LangContext';
import { api, waLink } from '../../api/client';
import useApi from '../../hooks/useApi';
import Wordmark from '../ui/Wordmark';
import { WhatsAppIcon } from '../ui/Icons';

export default function Footer() {
  const { t } = useLang();
  const { data } = useApi(() => api.config(), 'config');
  const number = data?.contactWhatsappNumber || data?.whatsappNumber;
  return (
    <footer className="mt-20 border-t border-gold/70 bg-olive-deep text-cream">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <Wordmark height={32} />
          <p className="mt-3 text-cream/90">{t('tagline')}</p>
        </div>
        <nav aria-label={t('footer.links')}>
          <ul className="space-y-1.5">
            {[['/shop', 'nav.shop'], ['/about', 'nav.about'], ['/contact', 'nav.contact']].map(([to, k]) => (
              <li key={to}><Link to={to} className="hover:underline">{t(k)}</Link></li>
            ))}
          </ul>
        </nav>
        <div>
          {number && (
            <a href={waLink(number, t('contact.waMsg'))} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 border border-cream px-4 py-2.5 font-semibold hover:bg-cream hover:text-olive-deep">
              <WhatsAppIcon /> {t('contact.wa')}
            </a>
          )}
        </div>
      </div>
      <p className="border-t border-cream/30 py-4 text-center text-sm text-cream/90">
        © <bdi>Eternal</bdi> — {t('footer.rights')}
      </p>
    </footer>
  );
}
