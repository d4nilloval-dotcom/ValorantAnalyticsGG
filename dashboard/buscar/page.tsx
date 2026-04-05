import { PageHeader } from '@/components/layouts/page-header';
import { SearchMatchesClient } from './_components/search-matches-client';

export default function BuscarPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Buscar Partidas"
        description="Introduce un Riot ID para buscar e importar partidas recientes"
      />
      <SearchMatchesClient />
    </div>
  );
}
