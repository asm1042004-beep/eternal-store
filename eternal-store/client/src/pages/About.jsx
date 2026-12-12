import { Link } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { useDocumentTitle } from '../hooks/useApi';
import { ArrowIcon } from '../components/ui/Icons';

export default function About() {
  const { t } = useLang();
  useDocumentTitle(t('titles.about'));
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold text-olive-deep">{t('about.title')}</h1>
      <p className="mt-4 text-lg leading-relaxed">{t('about.lead')}</p>
      {[1, 2, 3].map((n) => (
        <section key={n} className="rule mt-8 pt-5">
          <h2 className="text-xl font-bold text-olive-deep">{t(`about.s${n}t`)}</h2>
          <p className="mt-2 leading-relaxed text-ink/90">{t(`about.s${n}`)}</p>
        </section>
      ))}
      <Link to="/shop" className="btn-primary mt-8">{t('about.cta')} <ArrowIcon /></Link>
    </div>
  );
}
