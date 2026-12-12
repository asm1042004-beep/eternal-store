import { Link } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { EmptyBox } from '../components/ui/States';

export default function NotFound() {
  const { t } = useLang();
  return <EmptyBox title={t('notFound.title')} body={t('notFound.body')} action={<Link to="/" className="btn-primary">{t('notFound.home')}</Link>} />;
}
