import { useLang } from '../context/LangContext';
import { api, waLink } from '../api/client';
import useApi, { useDocumentTitle } from '../hooks/useApi';
import { Loading, ErrorBox } from '../components/ui/States';
import { WhatsAppIcon } from '../components/ui/Icons';

// 201055789537 -> 01055789537 (Egyptian local format)
const localFormat = (n) => (n.startsWith('20') ? `0${n.slice(2)}` : `+${n}`);

export default function Contact() {
  const { t } = useLang();
  useDocumentTitle(t('titles.contact'));
  const cfg = useApi(() => api.config(), 'config');
  const number = cfg.data?.contactWhatsappNumber || cfg.data?.whatsappNumber;

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold text-olive-deep">{t('contact.title')}</h1>
      <p className="mt-4 text-lg leading-relaxed">{t('contact.lead')}</p>
      <div className="rule mt-8 pt-6">
        {cfg.loading && <Loading />}
        {cfg.error && <ErrorBox onRetry={cfg.reload} />}
        {cfg.data && !number && <p>{t('contact.unavailable')}</p>}
        {number && (
          <>
            <p className="text-sm font-semibold text-olive-deep">{t('contact.numberLabel')}</p>
            <p className="mt-1 text-2xl font-bold" dir="ltr" style={{ unicodeBidi: 'isolate' }}>{localFormat(number)}</p>
            <a href={waLink(number, t('contact.waMsg'))} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5">
              <WhatsAppIcon /> {t('contact.wa')}
            </a>
          </>
        )}
        <p className="mt-6 text-sm text-ink/80">{t('contact.note')}</p>
      </div>
    </div>
  );
}
