import { createFileRoute } from '@tanstack/react-router';
import { HistoryPage } from '@/modules/jornada-misteriosa/history';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/_authenticated/nossa-historia')({ head: () => pageHead('Nossa História', 'A linha do tempo e o álbum de memórias do casal.'), component: HistoryPage });
