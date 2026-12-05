/**
 * Catalog building blocks shared by the API, admin and storefront.
 *
 * A category "template" tells the admin which variant option and which
 * product details make sense: a dress has sizes and fabric, a phone has
 * storage options and a warranty. Categories inherit the template of their
 * top-level parent.
 */

export const CATEGORY_TEMPLATES = [
  'apparel',
  'footwear',
  'electronics',
  'jewellery',
  'general',
] as const;
export type CategoryTemplate = (typeof CATEGORY_TEMPLATES)[number];

export interface AttributeField {
  key: string;
  label: string;
  placeholder?: string;
  /** Offer these as quick picks; the admin can still type anything. */
  suggestions?: string[];
}

export interface TemplateConfig {
  label: string;
  /** What the variant "option" means for this kind of product. */
  optionLabel: string;
  optionSuggestions: string[];
  usesColour: boolean;
  attributes: AttributeField[];
}

export const TEMPLATE_CONFIG: Record<CategoryTemplate, TemplateConfig> = {
  apparel: {
    label: 'Clothing',
    optionLabel: 'Size',
    optionSuggestions: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    usesColour: true,
    attributes: [
      {
        key: 'fabric',
        label: 'Fabric',
        suggestions: ['Cotton', 'Rayon', 'Georgette', 'Crepe', 'Linen', 'Silk blend'],
      },
      {
        key: 'fit',
        label: 'Fit',
        suggestions: ['Regular', 'Relaxed', 'Slim', 'A-line', 'Bodycon', 'Flared'],
      },
      { key: 'length', label: 'Length', suggestions: ['Mini', 'Knee length', 'Midi', 'Maxi'] },
      {
        key: 'occasion',
        label: 'Occasion',
        suggestions: ['Casual', 'Party', 'Festive', 'Work', 'Wedding'],
      },
      { key: 'care', label: 'Care', placeholder: 'Machine wash cold' },
    ],
  },
  footwear: {
    label: 'Footwear',
    optionLabel: 'Size (UK)',
    optionSuggestions: ['3', '4', '5', '6', '7', '8', '9', '10', '11'],
    usesColour: true,
    attributes: [
      {
        key: 'upper',
        label: 'Upper material',
        suggestions: ['Leather', 'Suede', 'Mesh', 'Canvas', 'Synthetic'],
      },
      { key: 'sole', label: 'Sole', suggestions: ['Rubber', 'EVA', 'TPR', 'Leather'] },
      { key: 'closure', label: 'Closure', suggestions: ['Lace-up', 'Slip-on', 'Buckle', 'Velcro'] },
      { key: 'heel', label: 'Heel height', placeholder: '5 cm' },
    ],
  },
  electronics: {
    label: 'Electronics',
    optionLabel: 'Configuration',
    optionSuggestions: [
      '4 GB · 64 GB',
      '6 GB · 128 GB',
      '8 GB · 128 GB',
      '8 GB · 256 GB',
      '12 GB · 256 GB',
      'Standard',
    ],
    usesColour: true,
    attributes: [
      { key: 'model', label: 'Model number', placeholder: 'AVZ-X12' },
      { key: 'warranty', label: 'Warranty', suggestions: ['6 months', '1 year', '2 years'] },
      { key: 'battery', label: 'Battery', placeholder: '5000 mAh' },
      {
        key: 'connectivity',
        label: 'Connectivity',
        suggestions: ['5G', 'Bluetooth 5.3', 'Wi-Fi 6', 'USB-C'],
      },
      { key: 'inTheBox', label: 'In the box', placeholder: 'Handset, USB-C cable, SIM tool' },
    ],
  },
  jewellery: {
    label: 'Jewellery',
    optionLabel: 'Size',
    optionSuggestions: ['Free size', '6', '8', '10', '12', '2.4', '2.6', '2.8'],
    usesColour: false,
    attributes: [
      {
        key: 'metal',
        label: 'Metal',
        suggestions: ['925 Silver', 'Brass', 'Gold plated', 'Rose gold plated', '18K Gold'],
      },
      {
        key: 'stone',
        label: 'Stone',
        suggestions: ['None', 'Cubic zirconia', 'Kundan', 'Pearl', 'Emerald (lab)'],
      },
      { key: 'weight', label: 'Weight', placeholder: '6.2 g' },
      { key: 'finish', label: 'Finish', suggestions: ['Polished', 'Oxidised', 'Matte'] },
    ],
  },
  general: {
    label: 'General',
    optionLabel: 'Option',
    optionSuggestions: ['Standard'],
    usesColour: true,
    attributes: [{ key: 'material', label: 'Material' }],
  },
};

/** "Women's Party Dresses!" -> "womens-party-dresses" */
export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export type StockLevel = 'in' | 'low' | 'out';

export function stockLevel(available: number, lowThreshold: number): StockLevel {
  if (available <= 0) return 'out';
  if (available <= lowThreshold) return 'low';
  return 'in';
}

/** Percent saved, rounded down so we never over-promise ("17% off"). */
export function discountPercent(
  pricePaise: number,
  compareAtPaise: number | null | undefined,
): number {
  if (!compareAtPaise || compareAtPaise <= pricePaise) return 0;
  return Math.floor(((compareAtPaise - pricePaise) / compareAtPaise) * 100);
}
