import { useNavigate, useSearchParams } from 'react-router-dom';
import { CreationStudio } from '@/components/create/CreationStudio';

export default function CreatePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const intent = params.get('intent') === 'story' ? 'story' : 'post';
  const mediaParam = params.get('media');
  const mediaHint = mediaParam === 'photo' || mediaParam === 'video' ? mediaParam : null;

  const close = () => {
    const index = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (index > 0) navigate(-1);
    else navigate('/');
  };

  return <CreationStudio intent={intent} mediaHint={mediaHint} onClose={close} />;
}
