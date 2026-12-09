import { count } from 'drizzle-orm';
import { db } from './index.ts';
import { caseStudies, services } from './schema.ts';

let seededCatalog = false;
let seedPromise: Promise<void> | null = null;

const INITIAL_PRODUCTS = [
  {
    slug: 'royal-crimson-zari-rajputi-poshak',
    title: 'Royal Crimson Zari Rajputi Poshak',
    category: 'Rajputi Traditional',
    summary:
      'Bridal and festive crimson pure silk Rajputi Poshak hand-embroidered with antique gold zari and badla motifs.',
    description:
      'Crafted by Jaipur master karigars, this complete traditional four-piece Rajputi Poshak includes a flared kalidar lehenga, kurti, kanchali, and pure georgette odhani finished with dense antique zari borders.',
    priceCents: 1850000,
    billingCycle: 'set',
    deliveryTimeline: 'In Stock · Ships 2 days',
    deliverables: [
      'Pure Mulberry Upada Silk Lehenga, Kurti & Kanchali',
      'Sheer Embroidered Pure Georgette Odhani (2.5m)',
      'Handworked antique gold kasab, zari & kundan border',
      'Available Unstitched or Custom Jaipur Showroom Tailoring',
    ],
    imageUrl: '/src/assets/images/rajputi_zari_poshak_1796842695692.jpg',
    featured: true,
    published: true,
  },
  {
    slug: 'saffron-gota-patti-rajputi-poshak',
    title: 'Saffron Gota Patti Tissue Rajputi Poshak',
    category: 'Rajputi Traditional',
    summary:
      'Lustrous saffron-ochre tissue silk Rajputi Poshak adorned with traditional Jaipur floral gota patti handwork.',
    description:
      'Designed for ceremonies, teejs, and wedding rituals, our signature saffron tissue poshak pairs lightweight shimmer with delicate hand-stitched gota flowers and pearl edging along the odhani.',
    priceCents: 1250000,
    billingCycle: 'set',
    deliveryTimeline: 'In Stock · Ships 3 days',
    deliverables: [
      'Handwoven Tissue Silk Base with Cotton Aster Lining',
      'Traditional Jaipuri Gota Patti & Resham Hand Embroidery',
      'Includes 12-kali Lehenga, Kurti-Kanchali & Odhani',
      'Custom size stitching available on order',
    ],
    imageUrl: '/src/assets/images/rajputi_gota_patti_poshak_1796842697351.jpg',
    featured: true,
    published: true,
  },
  {
    slug: 'ivory-rajputi-achkan-leheriya-safa-set',
    title: 'Ivory Silk Rajputi Achkan & Safa Set',
    category: 'Rajputi Traditional',
    summary:
      'Regal raw silk Rajputi Achkan jacket with antique brass buttons paired with a crimson Leheriya Safa turban.',
    description:
      'Tailored in our Jaipur atelier for grooms and royal family occasions, this ensemble pairs structured raw silk tailoring and subtle collar embroidery with a traditional hand-dyed Pachrangi crimson Leheriya Safa.',
    priceCents: 980000,
    billingCycle: 'set',
    deliveryTimeline: 'Made to Order · 5 days',
    deliverables: [
      '100% Pure Tussar Raw Silk Achkan with Brass Buttons',
      'Hand-Dyed Crimson Gold Zari Border Rajputi Safa (9m)',
      'Available Sizes: 38, 40, 42, 44 & Custom Fit',
      'Includes tailored cream Jodhpuri trousers or churidar',
    ],
    imageUrl: '/src/assets/images/rajputi_achkan_safa_set_1796842698760.jpg',
    featured: true,
    published: true,
  },
  {
    slug: 'peacock-indigo-bandhej-cotton-jod',
    title: 'Peacock Indigo Bandhej Cotton Rajputi Jod',
    category: 'Rajputi Traditional',
    summary:
      'Breathable pure Bikaneri handloom cotton Rajputi Jod & Odhani hand-tied in traditional Bandhej motifs.',
    description:
      'An everyday Rajasthani classic crafted from soft 100% pure cotton. Tied by hand in peacock blue and marigold tones and finished with delicate kinari gota lace on the odhani border.',
    priceCents: 320000,
    billingCycle: 'set',
    deliveryTimeline: 'In Stock · Ships 2 days',
    deliverables: [
      '100% Pure Combed Rajasthani Cotton Jod (4m) + Odhani (2.5m)',
      'Authentic Hand-Tied Bandhani Pattern with Gota Lace',
      'Pre-washed colorfast dye suitable for warm Jaipur summers',
      'Available in single sets and boutique wholesale bundles',
    ],
    imageUrl: '/src/assets/images/rajputi_bandhej_cotton_jod_1796842697778.jpg',
    featured: false,
    published: true,
  },
  {
    slug: 'indigo-handloom-linen-shirt',
    title: 'Indigo Handloom Linen Shirt',
    category: 'Menswear',
    summary:
      'Tailored deep indigo button-down crafted from breathable European flax and handloom-dyed yarns.',
    description:
      'Cut in a clean modern block from pre-washed handloom linen, this everyday shirt softens with every wear while keeping a structured collar line. Ideal for warm-weather wear, boutique displays, and custom tailoring.',
    priceCents: 245000,
    billingCycle: 'piece',
    deliveryTimeline: 'In Stock · Ships 2 days',
    deliverables: [
      '100% Pure European Flax & Vat-Dyed Indigo',
      'Available Sizes: S, M, L, XL, XXL',
      'Mother-of-pearl buttons with single-needle French seams',
      'Pre-shrunk enzyme wash for effortless drape',
    ],
    imageUrl: '/src/assets/images/product_mens_linen_shirt_1796841799742.jpg',
    featured: false,
    published: true,
  },
  {
    slug: 'royal-indigo-mulberry-silk-saree',
    title: 'Royal Indigo Mulberry Silk Saree',
    category: 'Ethnic Wear',
    summary:
      'Handwoven Katan mulberry silk drape finished with an intricate antique gold zari pallu and temple border.',
    description:
      'Woven by master artisans on traditional pit looms, our signature royal indigo silk saree pairs rich yarn luster with crisp pleating hold. Each drape ships complete with a matching unstitched silk blouse piece.',
    priceCents: 1450000,
    billingCycle: 'piece',
    deliveryTimeline: 'In Stock · Ships 2 days',
    deliverables: [
      '100% Silk Mark Certified Katan Mulberry Silk',
      'Length: 5.5m Saree + 0.9m Unstitched Blouse Piece',
      'Handwoven tested antique gold zari motifs',
      'Complimentary cotton muslin storage bag included',
    ],
    imageUrl: '/src/assets/images/product_womens_silk_saree_1796841799821.jpg',
    featured: false,
    published: true,
  },
  {
    slug: 'charcoal-khadi-bandhgala-kurta-set',
    title: 'Charcoal Khadi Bandhgala & Kurta Set',
    category: 'Menswear',
    summary:
      'Structured handspun charcoal bandhgala jacket layered over an undyed natural ecru cotton kurta.',
    description:
      'Designed for weddings, festive evenings, and formal receptions, this two-piece ensemble balances crisp tailored shoulders with the breathable comfort of handspun 60s-count khadi fabric.',
    priceCents: 680000,
    billingCycle: 'set',
    deliveryTimeline: 'Made to Order · 5 days',
    deliverables: [
      'Handspun Khadi Wool-Cotton Jacket + Ecru Kurta',
      'Available Sizes: 38, 40, 42, 44 & Custom Measurements',
      'Carved matte horn buttons & breathable Bemberg lining',
      'Tailored Mandarin collar with concealed placket kurta',
    ],
    imageUrl: '/src/assets/images/product_kurta_tailored_set_1796841800548.jpg',
    featured: false,
    published: true,
  },
  {
    slug: 'ivory-raw-silk-tunic-trouser-set',
    title: 'Ivory Raw Silk Tunic & Trouser Set',
    category: 'Womenswear',
    summary:
      'Minimalist undyed matka silk tunic paired with wide-leg tailored trousers in soft ivory.',
    description:
      'Crafted from textured hand-reeled matka silk lined with ultra-fine cotton mulmul, this relaxed two-piece set transitions seamlessly from daytime gallery events to evening gatherings.',
    priceCents: 540000,
    billingCycle: 'set',
    deliveryTimeline: 'In Stock · Ships 3 days',
    deliverables: [
      '100% Hand-Reeled Matka Raw Silk with Cotton Lining',
      'Available Sizes: XS, S, M, L, XL',
      'Deep side pockets and elastic-back tailored waist',
      'Natural undyed ivory finish with tonal topstitching',
    ],
    imageUrl: '/src/assets/images/hero_mohit_textile_atelier_1796841798464.jpg',
    featured: false,
    published: true,
  },
  {
    slug: 'artisan-indigo-poplin-resort-shirt',
    title: 'Artisan Indigo Poplin Resort Shirt',
    category: 'Menswear',
    summary:
      'Lightweight combed 80s organic cotton poplin shirt in deep natural indigo for warm-climate dressing.',
    description:
      'Finished with a clean flat-felled yoke and breathable side vents, this crisp cotton poplin shirt is stocked year-round for individual buyers and seasonal boutique assortments.',
    priceCents: 185000,
    billingCycle: 'piece',
    deliveryTimeline: 'In Stock · Ships 2 days',
    deliverables: [
      '100% Combed 80s Organic Cotton Poplin (135 GSM)',
      'Available Sizes: S, M, L, XL',
      'Relaxed tailored fit with chest patch pocket',
      'Colorfast natural indigo wash',
    ],
    imageUrl: '/src/assets/images/product_mens_linen_shirt_1796841799742.jpg',
    featured: false,
    published: true,
  },
  {
    slug: 'fine-linen-cotton-fabric-bolt',
    title: 'Fine Linen-Cotton Shirting & Suiting Fabric',
    category: 'Fabrics & Loom',
    summary:
      '58-inch wide mill-woven linen-cotton yardage in Indigo, Ecru, Sage, and Slate Charcoal.',
    description:
      'Supplied directly from the Mohit Textile loom floor to independent clothing labels, bespoke tailors, and boutique studios. Available by the meter or in full wholesale 25-meter bolts.',
    priceCents: 65000,
    billingCycle: 'meter',
    deliveryTimeline: 'Wholesale Ready · 2 days',
    deliverables: [
      '58-inch Loom Width · 165 GSM Balanced Plain Weave',
      'Colorways: Deep Indigo, Natural Ecru, Sage & Charcoal',
      'Minimum order: 2 meters cut / 25m wholesale bolt',
      'ISO Grade 4.5 wash & light colorfastness tested',
    ],
    imageUrl: '/src/assets/images/product_woven_fabric_bolts_1796841800517.jpg',
    featured: false,
    published: true,
  },
];

const INITIAL_COLLECTIONS = [
  {
    title: 'Royal Rajputi Poshak & Bandhej Edit',
    clientName: 'Jaipur Heritage Line',
    category: 'Rajputi Traditional',
    metricLabel: 'Handworked Zari, Gota Patti & Cotton Jod',
    summary:
      'Authentic Rajasthani Rajputi Poshaks, tissue silk wedding ensembles, daily Bandhej cotton jods, and traditional Achkan-Safa sets crafted in Jaipur.',
    published: true,
  },
  {
    title: 'Heritage Handloom Shirtings & Silk',
    clientName: 'Apparel & Occasion Line',
    category: 'Menswear',
    metricLabel: '165 GSM flax linen & Katan silk',
    summary:
      'Small-batch cotton and European flax yardage woven on shuttle looms alongside pure mulberry silk drapes crafted for weddings and everyday comfort.',
    published: true,
  },
  {
    title: 'Bespoke Boutique & Mill Yardage',
    clientName: 'Wholesale Fabric Program',
    category: 'Fabrics & Loom',
    metricLabel: 'MOQ 25 meters per colorway',
    summary:
      'Consistent dye-lot fabric bolts and custom woven textiles shipped directly from Pachywala, Jaipur to fashion ateliers, tailors, and apparel stockists.',
    published: true,
  },
];

export async function ensureInitialSeedData(): Promise<void> {
  if (seededCatalog) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const [{ value: productCount }] = await db.select({ value: count() }).from(services);
      if (productCount === 0) {
        await db.insert(services).values(INITIAL_PRODUCTS).onConflictDoNothing({
          target: services.slug,
        });
      }

      const [{ value: collectionCount }] = await db
        .select({ value: count() })
        .from(caseStudies);
      if (collectionCount === 0) {
        await db.insert(caseStudies).values(INITIAL_COLLECTIONS);
      }

      seededCatalog = true;
    } catch (error) {
      console.error('Lazy catalog seed check failed:', error);
    } finally {
      seedPromise = null;
    }
  })();

  return seedPromise;
}
