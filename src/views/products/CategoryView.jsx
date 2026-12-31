import { ArrowRight } from 'lucide-react';
import { LinkList, PageHero, PointColumns, Section } from '@/components/common/PageParts';
import { H2, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { products } from '@/data/hmv';
import { catalogueCopy, productCategories } from '@/data/productCategories';
import { productPhotos } from '@/data/productPhotos';
import { GuideLinks } from '@/features/articles/GuideLinks';
import { QuickRfqStrip } from '@/features/inquiries/QuickRfqStrip';
import { RfqButton } from '@/features/inquiries/RfqButton';
import Image from '@/lib/image';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { catalogueTrail } from './trails';

// /products/<category>: one product group of the HMV Global AgriTrade catalogue: its products with what a buyer specifies for each,
// the documents and market-access points that decide such an order, the guides, then the Quick RFQ. `published`: GuideLinks.
export function CategoryView({ lang, id, published }) {
  const c = catalogueCopy(lang);
  const categories = productCategories(lang);
  const category = categories.find(entry => entry.id === id);
  return (
    <div data-brand="agri-trade">
      <PageHero lang={lang} trail={catalogueTrail(lang, id)} title={category.title} lead={category.lead}>
        <RfqButton lang={lang} source="category_hero">{c.quote}</RfqButton>
      </PageHero>

      <Section id="products" title={c.specifications.title} text={c.specifications.text}>
        <ul className="flex flex-col gap-12 lg:gap-16">
          {category.products.map((productId, i) => {
            const product = products.find(entry => entry.id === productId);
            const photo = productPhotos[productId];
            return (
              <li key={productId} className="grid items-center gap-x-14 gap-y-5 md:grid-cols-2">
                <Image
                  src={photo.src}
                  alt={lang === 'vi' ? photo.altVi : photo.altEn}
                  width={photo.width}
                  height={photo.height}
                  sizes="(max-width: 767px) calc(100vw - 40px), 550px"
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className={cn('aspect-[3/2] w-full rounded-2xl object-cover', i % 2 === 1 && 'md:order-2')}
                />
                <div className="flex flex-col items-start gap-3">
                  <h3 className={cn(H2, 'text-[24px] sm:text-[26px]')}>{product[lang]}</h3>
                  <p className="text-[15px] font-medium text-(--tone-ink)">{lang === 'vi' ? product.subVi : product.subEn}</p>
                  <p className={cn(TEXT, 'text-[16px]')}>{category.specify[productId]}</p>
                  <Link to={`/products/${productId}`} className={TEXT_LINK}>
                    {c.viewProduct}
                    <span className="sr-only">: {product[lang]}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="documents" title={c.documents} band>
        <PointColumns items={category.documents} className="lg:grid-cols-4" />
      </Section>

      <GuideLinks lang={lang} ids={category.guides} published={published} title={c.guides} />

      <QuickRfqStrip lang={lang} source={`category_${id.replaceAll('-', '_')}`} />

      <Section id="other-groups" title={c.others}>
        <LinkList links={categories.filter(entry => entry.id !== id).map(entry => ({ to: `/products/${entry.id}`, label: entry.name }))} />
      </Section>
    </div>
  );
}
