import { PageHeader } from '@/components/layouts/page-header';
import { CompareClient } from './_components/compare-client';

export default function CompararPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Comparar Partidas"
        description="Compara dos partidas lado a lado para identificar diferencias de rendimiento"
      />
      <CompareClient />
    </div>
  );
}
