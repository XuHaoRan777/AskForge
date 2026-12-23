import ComponentRender from '@/components/ComponentRender';
import { getReleaseData } from '@/api/antdLowCodeSubmitApi';

export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const data = await getReleaseData(id);
    return <ComponentRender key={data.id} data={data} />;
  } catch (failure) {
    return (
      <main className="mx-auto max-w-xl p-8">
        <h1 className="text-xl">问卷不可用</h1>
        <p>{failure instanceof Error ? failure.message : '暂时无法加载问卷，请稍后重试。'}</p>
      </main>
    );
  }
}
