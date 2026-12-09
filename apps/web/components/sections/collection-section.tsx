import { getActiveCollections } from "@/actions/collection-action";
import { getImageUrl } from "@/lib/utils";
import CollectionSlider from "@/components/sections/collection-slider";

/**
 * Collections showcase: full-bleed image tiles in the same style as the
 * category tiles. A tile's image is the collection's banner when one is
 * set, otherwise the primary photo of its first product. Only collections
 * that actually have products get a tile; more than three tiles switch to
 * a slider (see CollectionSlider).
 */
export default async function CollectionSection() {
  const collections = (await getActiveCollections()).filter(
    (collection) => (collection.productsCount ?? 0) > 0
  );

  if (collections.length === 0) return null;

  const tiles = collections.map((collection) => ({
    id: collection.id,
    name: collection.name,
    slug: collection.slug,
    coverUrl: collection.coverImageKey
      ? getImageUrl(collection.coverImageKey)
      : null,
  }));

  return (
    <section>
      <CollectionSlider collections={tiles} />
    </section>
  );
}
