import { createFileRoute } from '@tanstack/react-router';
import { Wardrobe } from '@/components/wardrobe';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/guarda-roupa')({ head: () => pageHead('Guarda-Roupa', 'Personalize o visual do seu avatar.'), component: Wardrobe });
