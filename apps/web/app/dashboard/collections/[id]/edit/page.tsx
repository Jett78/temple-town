import { getCollectionById } from "@/actions/collection-action";
import CollectionForm from "@/components/dashboard/collection-form";
import NoData from "@/components/no-data";

export const metadata = {
  title: "Edit Collection | Dashboard",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCollectionPage({ params }: PageProps) {
  const { id } = await params;
  const collection = await getCollectionById(id);

  return (
    <div className="space-y-6">
      {collection ? (
        <CollectionForm collection={collection} />
      ) : (
        <NoData title="Collection" />
      )}
    </div>
  );
}
