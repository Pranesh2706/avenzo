/**
 * Demo catalog: dresses, footwear, electronics and jewellery.
 * Brands and products are fictional. Safe to run again: rows are matched by slug and SKU.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { CategoryTemplate } from '@avenzo/shared';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { productArt } from './seed-art.js';

interface Item {
  name: string;
  brand: string;
  price: number; // rupees
  mrp?: number;
  options?: string[];
  colors?: [string, string][];
  attrs: Record<string, string>;
  blurb: string;
  featured?: boolean;
}
interface Sub {
  name: string;
  slug: string;
  art: string;
  items: Item[];
}
interface Top {
  name: string;
  slug: string;
  template: CategoryTemplate;
  description: string;
  subs: Sub[];
}

const S = ['XS', 'S', 'M', 'L', 'XL'];
const UK = ['5', '6', '7', '8', '9'];
const UKM = ['7', '8', '9', '10', '11'];

export const CATALOG: Top[] = [
  {
    name: 'Dresses',
    slug: 'dresses',
    template: 'apparel',
    description: 'Everyday, ethnic and party dresses.',
    subs: [
      {
        name: 'Everyday dresses',
        slug: 'everyday-dresses',
        art: 'dress',
        items: [
          {
            name: 'Linen Blend Shirt Dress',
            brand: 'Saanjh',
            price: 1899,
            mrp: 2499,
            options: S,
            colors: [
              ['Sage', '#9cb59f'],
              ['Sand', '#d8c3a5'],
            ],
            attrs: { fabric: 'Linen blend', fit: 'Relaxed', length: 'Midi', occasion: 'Casual' },
            blurb: 'A breezy shirt dress with a tie waist and deep pockets.',
            featured: true,
          },
          {
            name: 'Tiered Cotton Midi',
            brand: 'Kaira',
            price: 1499,
            options: S,
            colors: [
              ['Indigo', '#3b4a7a'],
              ['Rust', '#b5583a'],
            ],
            attrs: { fabric: 'Cotton', fit: 'Flared', length: 'Midi', occasion: 'Casual' },
            blurb: 'Soft cotton tiers that move with you all day.',
          },
          {
            name: 'Ribbed Knit Bodycon',
            brand: 'Mira & Co',
            price: 1299,
            mrp: 1699,
            options: S,
            colors: [
              ['Black', '#1b1622'],
              ['Mocha', '#7a5a48'],
            ],
            attrs: {
              fabric: 'Viscose rib',
              fit: 'Bodycon',
              length: 'Knee length',
              occasion: 'Casual',
            },
            blurb: 'Stretchy rib knit that holds its shape.',
          },
          {
            name: 'Floral Wrap Dress',
            brand: 'Saanjh',
            price: 1799,
            options: S,
            colors: [['Plum floral', '#6a3a93']],
            attrs: { fabric: 'Rayon', fit: 'Regular', length: 'Midi', occasion: 'Work' },
            blurb: 'A flattering wrap with a printed floral story.',
          },
          {
            name: 'Denim Pinafore Dress',
            brand: 'Loom Story',
            price: 2199,
            options: S,
            colors: [['Mid blue', '#5a7aa8']],
            attrs: {
              fabric: 'Cotton denim',
              fit: 'A-line',
              length: 'Knee length',
              occasion: 'Casual',
            },
            blurb: 'Washed denim with brass buttons and a square neck.',
          },
        ],
      },
      {
        name: 'Ethnic dresses',
        slug: 'ethnic-dresses',
        art: 'kurta',
        items: [
          {
            name: 'Chanderi Anarkali Dress',
            brand: 'Zari House',
            price: 3499,
            mrp: 4299,
            options: S,
            colors: [
              ['Marigold', '#f0a03a'],
              ['Teal', '#2e7c7c'],
            ],
            attrs: { fabric: 'Chanderi silk', fit: 'Flared', length: 'Maxi', occasion: 'Festive' },
            blurb: 'Gota-trimmed anarkali with a full, swirling hem.',
            featured: true,
          },
          {
            name: 'Block Print Kurta Dress',
            brand: 'Loom Story',
            price: 1599,
            options: S,
            colors: [['Indigo', '#33416e']],
            attrs: { fabric: 'Cotton', fit: 'A-line', length: 'Midi', occasion: 'Casual' },
            blurb: 'Hand block-printed in Sanganer with natural dyes.',
          },
          {
            name: 'Bandhani Tiered Dress',
            brand: 'Zari House',
            price: 2799,
            options: S,
            colors: [
              ['Red', '#b8323a'],
              ['Magenta', '#a8306e'],
            ],
            attrs: { fabric: 'Modal silk', fit: 'Flared', length: 'Maxi', occasion: 'Festive' },
            blurb: 'Tie-dye bandhani dots on soft, fluid modal.',
          },
          {
            name: 'Embroidered Yoke Kaftan',
            brand: 'Kaira',
            price: 2299,
            options: ['Free size'],
            colors: [['Ivory', '#efe7da']],
            attrs: { fabric: 'Georgette', fit: 'Relaxed', length: 'Maxi', occasion: 'Festive' },
            blurb: 'Thread-work yoke on an easy, flowing kaftan.',
          },
        ],
      },
      {
        name: 'Party dresses',
        slug: 'party-dresses',
        art: 'gown',
        items: [
          {
            name: 'Satin Slip Gown',
            brand: 'Mira & Co',
            price: 3299,
            mrp: 3999,
            options: S,
            colors: [
              ['Champagne', '#e3cfa8'],
              ['Aubergine', '#4a2a63'],
            ],
            attrs: { fabric: 'Satin', fit: 'Bodycon', length: 'Maxi', occasion: 'Party' },
            blurb: 'Bias-cut satin that catches the light.',
            featured: true,
          },
          {
            name: 'Sequin Mini Dress',
            brand: 'Noir Club',
            price: 2899,
            options: S,
            colors: [
              ['Silver', '#c9ccd3'],
              ['Black', '#1b1622'],
            ],
            attrs: { fabric: 'Sequinned mesh', fit: 'Slim', length: 'Mini', occasion: 'Party' },
            blurb: 'All-over sequins with a soft jersey lining.',
          },
          {
            name: 'One-shoulder Ruffle Dress',
            brand: 'Noir Club',
            price: 2499,
            options: S,
            colors: [['Emerald', '#1f6b55']],
            attrs: { fabric: 'Crepe', fit: 'Regular', length: 'Midi', occasion: 'Party' },
            blurb: 'A dramatic ruffle over one shoulder.',
          },
          {
            name: 'Velvet Wrap Midi',
            brand: 'Mira & Co',
            price: 3599,
            mrp: 4499,
            options: S,
            colors: [['Wine', '#6b1f33']],
            attrs: { fabric: 'Velvet', fit: 'Regular', length: 'Midi', occasion: 'Party' },
            blurb: 'Plush velvet for winter evenings.',
          },
        ],
      },
    ],
  },
  {
    name: 'Footwear',
    slug: 'footwear',
    template: 'footwear',
    description: 'Sneakers, heels, sandals and formal shoes.',
    subs: [
      {
        name: 'Sneakers',
        slug: 'sneakers',
        art: 'sneaker',
        items: [
          {
            name: 'Cloudstep Running Shoes',
            brand: 'Stride',
            price: 3499,
            mrp: 4999,
            options: UKM,
            colors: [
              ['White', '#f2f2f2'],
              ['Navy', '#22335a'],
            ],
            attrs: { upper: 'Mesh', sole: 'EVA', closure: 'Lace-up' },
            blurb: 'Responsive foam and a breathable knit upper.',
            featured: true,
          },
          {
            name: 'Court Classic Sneakers',
            brand: 'Kadam',
            price: 2299,
            options: UKM,
            colors: [['White', '#f2f2f2']],
            attrs: { upper: 'Leather', sole: 'Rubber', closure: 'Lace-up' },
            blurb: 'Clean leather low-tops that go with everything.',
          },
          {
            name: 'Chunky Retro Trainers',
            brand: 'Stride',
            price: 2999,
            options: UK,
            colors: [
              ['Lilac', '#b9a3d6'],
              ['Grey', '#9a9aa2'],
            ],
            attrs: { upper: 'Suede', sole: 'Rubber', closure: 'Lace-up' },
            blurb: 'A thick sole and suede overlays with a 90s mood.',
          },
          {
            name: 'Knit Slip-on Sneakers',
            brand: 'Pedal & Co',
            price: 1799,
            options: UK,
            colors: [['Black', '#1b1622']],
            attrs: { upper: 'Knit', sole: 'TPR', closure: 'Slip-on' },
            blurb: 'Sock-like fit, zero laces, all-day comfort.',
          },
        ],
      },
      {
        name: 'Heels',
        slug: 'heels',
        art: 'heel',
        items: [
          {
            name: 'Pointed Block Heels',
            brand: 'Velour',
            price: 2199,
            options: UK,
            colors: [
              ['Nude', '#d9b8a0'],
              ['Black', '#1b1622'],
            ],
            attrs: { upper: 'Synthetic', sole: 'TPR', closure: 'Slip-on', heel: '6 cm' },
            blurb: 'A steady block heel with a sleek pointed toe.',
          },
          {
            name: 'Strappy Stilettos',
            brand: 'Velour',
            price: 2799,
            mrp: 3499,
            options: UK,
            colors: [['Gold', '#c9a24d']],
            attrs: { upper: 'Metallic', sole: 'Leather', closure: 'Buckle', heel: '9 cm' },
            blurb: 'Barely-there straps for party nights.',
            featured: true,
          },
          {
            name: 'Embellished Kitten Heels',
            brand: 'Zari House',
            price: 1899,
            options: UK,
            colors: [['Rose gold', '#d8a291']],
            attrs: { upper: 'Satin', sole: 'TPR', closure: 'Slip-on', heel: '4 cm' },
            blurb: 'Crystal-studded kitten heels for weddings.',
          },
          {
            name: 'Platform Mules',
            brand: 'Pedal & Co',
            price: 1699,
            options: UK,
            colors: [['Tan', '#a87650']],
            attrs: { upper: 'Faux leather', sole: 'TPR', closure: 'Slip-on', heel: '7 cm' },
            blurb: 'Lifted platform mules with a square toe.',
          },
        ],
      },
      {
        name: 'Sandals & flats',
        slug: 'sandals-flats',
        art: 'sandal',
        items: [
          {
            name: 'Leather Kolhapuris',
            brand: 'Kadam',
            price: 1299,
            options: UK,
            colors: [['Tan', '#a87650']],
            attrs: { upper: 'Leather', sole: 'Leather', closure: 'Slip-on' },
            blurb: 'Hand-stitched by artisans in Kolhapur.',
          },
          {
            name: 'Cushioned Slides',
            brand: 'Pedal & Co',
            price: 799,
            mrp: 999,
            options: UKM,
            colors: [
              ['Black', '#1b1622'],
              ['Lavender', '#b7a6d8'],
            ],
            attrs: { upper: 'EVA', sole: 'EVA', closure: 'Slip-on' },
            blurb: 'Cloud-soft slides for home and errands.',
          },
          {
            name: 'Embroidered Juttis',
            brand: 'Zari House',
            price: 1499,
            options: UK,
            colors: [['Maroon', '#7a2335']],
            attrs: { upper: 'Velvet', sole: 'Leather', closure: 'Slip-on' },
            blurb: 'Classic Punjabi juttis with zari embroidery.',
          },
          {
            name: 'Ankle Strap Flats',
            brand: 'Velour',
            price: 1199,
            options: UK,
            colors: [['White', '#f2f2f2']],
            attrs: { upper: 'Synthetic', sole: 'TPR', closure: 'Buckle' },
            blurb: 'Light, padded flats with a buckle strap.',
          },
        ],
      },
      {
        name: 'Formal shoes',
        slug: 'formal-shoes',
        art: 'oxford',
        items: [
          {
            name: 'Classic Oxford Shoes',
            brand: 'Brogue & Co',
            price: 3299,
            mrp: 3999,
            options: UKM,
            colors: [
              ['Brown', '#6b4630'],
              ['Black', '#1b1622'],
            ],
            attrs: { upper: 'Leather', sole: 'TPR', closure: 'Lace-up' },
            blurb: 'Full-grain leather Oxfords for the office.',
          },
          {
            name: 'Suede Loafers',
            brand: 'Brogue & Co',
            price: 2899,
            options: UKM,
            colors: [['Tan', '#a87650']],
            attrs: { upper: 'Suede', sole: 'Rubber', closure: 'Slip-on' },
            blurb: 'Unstructured suede loafers, smart or casual.',
          },
          {
            name: 'Derby Brogues',
            brand: 'Kadam',
            price: 2499,
            options: UKM,
            colors: [['Oxblood', '#5e1f24']],
            attrs: { upper: 'Leather', sole: 'TPR', closure: 'Lace-up' },
            blurb: 'Perforated detailing on a comfortable derby.',
          },
          {
            name: 'Chelsea Boots',
            brand: 'Brogue & Co',
            price: 3999,
            options: UKM,
            colors: [['Dark brown', '#4a3021']],
            attrs: { upper: 'Leather', sole: 'Rubber', closure: 'Slip-on' },
            blurb: 'Elastic-sided boots with a grippy sole.',
            featured: true,
          },
        ],
      },
    ],
  },
  {
    name: 'Electronics',
    slug: 'electronics',
    template: 'electronics',
    description: 'Phones, audio, wearables and laptops.',
    subs: [
      {
        name: 'Smartphones',
        slug: 'smartphones',
        art: 'phone',
        items: [
          {
            name: 'Novix 12 Pro 5G',
            brand: 'Novix',
            price: 34999,
            mrp: 39999,
            options: ['8 GB · 128 GB', '8 GB · 256 GB', '12 GB · 256 GB'],
            colors: [
              ['Midnight', '#1e1a2b'],
              ['Lilac', '#c6b3e0'],
            ],
            attrs: {
              model: 'NX-12P',
              warranty: '1 year',
              battery: '5000 mAh',
              connectivity: '5G',
              inTheBox: 'Handset, 67W charger, USB-C cable',
            },
            blurb: '6.7" AMOLED at 120 Hz with a 50 MP OIS camera.',
            featured: true,
          },
          {
            name: 'Novix 10 Lite',
            brand: 'Novix',
            price: 14999,
            options: ['4 GB · 64 GB', '6 GB · 128 GB'],
            colors: [
              ['Ocean', '#2c5f8a'],
              ['Graphite', '#3a3a40'],
            ],
            attrs: { model: 'NX-10L', warranty: '1 year', battery: '6000 mAh', connectivity: '5G' },
            blurb: 'Two-day battery in a slim, light body.',
          },
          {
            name: 'Vertex Fold Mini',
            brand: 'Vertex',
            price: 79999,
            mrp: 89999,
            options: ['12 GB · 256 GB'],
            colors: [['Cream', '#efe6d2']],
            attrs: { model: 'VX-FM1', warranty: '1 year', battery: '4300 mAh', connectivity: '5G' },
            blurb: 'A pocketable flip with a 3.4" cover screen.',
          },
          {
            name: 'Pulse Note 9',
            brand: 'Pulse',
            price: 21999,
            options: ['8 GB · 128 GB', '8 GB · 256 GB'],
            colors: [['Aurora green', '#2e8a72']],
            attrs: { model: 'PL-N9', warranty: '1 year', battery: '5500 mAh', connectivity: '5G' },
            blurb: 'Big screen, big battery and stereo speakers.',
          },
        ],
      },
      {
        name: 'Headphones & earbuds',
        slug: 'audio',
        art: 'headphones',
        items: [
          {
            name: 'Aurel ANC 700 Headphones',
            brand: 'Aurel Audio',
            price: 12999,
            mrp: 16999,
            options: ['Standard'],
            colors: [
              ['Black', '#1b1622'],
              ['Sand', '#d8c3a5'],
            ],
            attrs: {
              model: 'AU-700',
              warranty: '1 year',
              battery: '40 hours',
              connectivity: 'Bluetooth 5.3',
            },
            blurb: 'Adaptive noise cancelling with 40-hour battery.',
            featured: true,
          },
          {
            name: 'Aurel Buds Air',
            brand: 'Aurel Audio',
            price: 3999,
            options: ['Standard'],
            colors: [
              ['White', '#f2f2f2'],
              ['Purple', '#6a3a93'],
            ],
            attrs: {
              model: 'AU-BA2',
              warranty: '1 year',
              battery: '30 hours with case',
              connectivity: 'Bluetooth 5.3',
            },
            blurb: 'Feather-light buds with crisp calls.',
          },
          {
            name: 'Pulse Bass Neckband',
            brand: 'Pulse',
            price: 1499,
            mrp: 1999,
            options: ['Standard'],
            colors: [['Black', '#1b1622']],
            attrs: {
              model: 'PL-NB3',
              warranty: '6 months',
              battery: '25 hours',
              connectivity: 'Bluetooth 5.2',
            },
            blurb: 'Deep bass and magnetic earbuds.',
          },
          {
            name: 'Studio Monitor Headphones',
            brand: 'Aurel Audio',
            price: 7499,
            options: ['Standard'],
            colors: [['Black', '#1b1622']],
            attrs: { model: 'AU-SM1', warranty: '2 years', connectivity: '3.5 mm wired' },
            blurb: 'Flat, honest sound for creators.',
          },
        ],
      },
      {
        name: 'Smartwatches',
        slug: 'smartwatches',
        art: 'watch',
        items: [
          {
            name: 'Pulse Fit 3 Smartwatch',
            brand: 'Pulse',
            price: 4999,
            mrp: 6999,
            options: ['41 mm', '45 mm'],
            colors: [
              ['Black', '#1b1622'],
              ['Rose', '#d8a291'],
            ],
            attrs: {
              model: 'PL-F3',
              warranty: '1 year',
              battery: '10 days',
              connectivity: 'Bluetooth 5.3',
            },
            blurb: 'AMOLED, SpO2, sleep tracking and 100+ sports modes.',
            featured: true,
          },
          {
            name: 'Vertex Watch GT',
            brand: 'Vertex',
            price: 18999,
            options: ['46 mm'],
            colors: [['Titanium', '#8a8c93']],
            attrs: {
              model: 'VX-WGT',
              warranty: '1 year',
              battery: '14 days',
              connectivity: 'Bluetooth, GPS',
            },
            blurb: 'Titanium build with dual-band GPS.',
          },
          {
            name: 'Novix Band 5',
            brand: 'Novix',
            price: 2299,
            options: ['Standard'],
            colors: [
              ['Lavender', '#b7a6d8'],
              ['Black', '#1b1622'],
            ],
            attrs: { model: 'NX-B5', warranty: '1 year', battery: '14 days' },
            blurb: 'A slim fitness band with a bright display.',
          },
          {
            name: 'Kids GPS Watch',
            brand: 'Pulse',
            price: 3499,
            options: ['Standard'],
            colors: [['Blue', '#3c6ab0']],
            attrs: { model: 'PL-K1', warranty: '1 year', connectivity: '4G, GPS' },
            blurb: 'Live location and SOS calls for peace of mind.',
          },
        ],
      },
      {
        name: 'Laptops',
        slug: 'laptops',
        art: 'laptop',
        items: [
          {
            name: 'Vertex Air 14',
            brand: 'Vertex',
            price: 64999,
            mrp: 72999,
            options: ['16 GB · 512 GB', '16 GB · 1 TB'],
            colors: [
              ['Silver', '#c9ccd3'],
              ['Space grey', '#5a5c63'],
            ],
            attrs: {
              model: 'VX-A14',
              warranty: '1 year',
              battery: '18 hours',
              connectivity: 'Wi-Fi 6E, 2× USB-C',
            },
            blurb: '1.2 kg aluminium ultrabook with an OLED display.',
            featured: true,
          },
          {
            name: 'Novix Book 15',
            brand: 'Novix',
            price: 42999,
            options: ['8 GB · 512 GB', '16 GB · 512 GB'],
            colors: [['Grey', '#6b6d74']],
            attrs: {
              model: 'NX-B15',
              warranty: '1 year',
              battery: '10 hours',
              connectivity: 'Wi-Fi 6',
            },
            blurb: 'A dependable 15.6" laptop for work and study.',
          },
          {
            name: 'Vertex Creator 16',
            brand: 'Vertex',
            price: 124999,
            options: ['32 GB · 1 TB'],
            colors: [['Black', '#1b1622']],
            attrs: {
              model: 'VX-C16',
              warranty: '2 years',
              battery: '9 hours',
              connectivity: 'Wi-Fi 7, Thunderbolt',
            },
            blurb: 'RTX graphics and a 3K 165 Hz screen.',
          },
          {
            name: 'Pulse Chromebook 11',
            brand: 'Pulse',
            price: 19999,
            mrp: 23999,
            options: ['4 GB · 64 GB'],
            colors: [['Blue', '#3c6ab0']],
            attrs: { model: 'PL-CB11', warranty: '1 year', battery: '12 hours' },
            blurb: 'Light, rugged and perfect for school.',
          },
        ],
      },
    ],
  },
  {
    name: 'Jewellery',
    slug: 'jewellery',
    template: 'jewellery',
    description: 'Earrings, necklaces, rings and bangles.',
    subs: [
      {
        name: 'Earrings',
        slug: 'earrings',
        art: 'earring',
        items: [
          {
            name: 'Kundan Drop Earrings',
            brand: 'Zevar',
            price: 1499,
            mrp: 1999,
            options: ['Free size'],
            attrs: { metal: 'Gold plated', stone: 'Kundan', weight: '14 g', finish: 'Polished' },
            blurb: 'Kundan drops with pearl tassels.',
            featured: true,
          },
          {
            name: 'Oxidised Jhumkas',
            brand: 'Noor',
            price: 699,
            options: ['Free size'],
            attrs: { metal: 'Brass', stone: 'None', weight: '18 g', finish: 'Oxidised' },
            blurb: 'Classic temple-style jhumkas.',
          },
          {
            name: 'Sterling Huggie Hoops',
            brand: 'Tara',
            price: 1899,
            options: ['Free size'],
            attrs: {
              metal: '925 Silver',
              stone: 'Cubic zirconia',
              weight: '3.2 g',
              finish: 'Polished',
            },
            blurb: 'Tiny hoops lined with sparkling CZ.',
          },
          {
            name: 'Pearl Studs',
            brand: 'Tara',
            price: 999,
            options: ['Free size'],
            attrs: { metal: '925 Silver', stone: 'Pearl', weight: '2 g', finish: 'Polished' },
            blurb: 'Freshwater pearls on silver posts.',
          },
        ],
      },
      {
        name: 'Necklaces',
        slug: 'necklaces',
        art: 'necklace',
        items: [
          {
            name: 'Layered Coin Necklace',
            brand: 'Noor',
            price: 1299,
            options: ['Free size'],
            attrs: { metal: 'Gold plated', stone: 'None', weight: '22 g', finish: 'Matte' },
            blurb: 'Three layers of hammered coins.',
          },
          {
            name: 'Polki Choker Set',
            brand: 'Zevar',
            price: 4499,
            mrp: 5999,
            options: ['Free size'],
            attrs: { metal: 'Gold plated', stone: 'Kundan', weight: '68 g', finish: 'Polished' },
            blurb: 'A bridal-ready polki choker with matching earrings.',
            featured: true,
          },
          {
            name: 'Solitaire Pendant',
            brand: 'Tara',
            price: 2499,
            options: ['Free size'],
            attrs: {
              metal: '925 Silver',
              stone: 'Cubic zirconia',
              weight: '4 g',
              finish: 'Polished',
            },
            blurb: 'A single brilliant on a fine chain.',
          },
          {
            name: 'Temple Lakshmi Necklace',
            brand: 'Zevar',
            price: 3299,
            options: ['Free size'],
            attrs: { metal: 'Gold plated', stone: 'None', weight: '45 g', finish: 'Matte' },
            blurb: 'South Indian temple motifs in antique gold.',
          },
        ],
      },
      {
        name: 'Rings',
        slug: 'rings',
        art: 'ring',
        items: [
          {
            name: 'Stackable Band Set',
            brand: 'Tara',
            price: 1599,
            options: ['6', '8', '10', '12'],
            attrs: { metal: '925 Silver', stone: 'None', weight: '5 g', finish: 'Polished' },
            blurb: 'Three slim bands to wear together or apart.',
          },
          {
            name: 'Emerald Cocktail Ring',
            brand: 'Zevar',
            price: 2799,
            mrp: 3499,
            options: ['6', '8', '10', '12'],
            attrs: {
              metal: 'Gold plated',
              stone: 'Emerald (lab)',
              weight: '6 g',
              finish: 'Polished',
            },
            blurb: 'A statement lab emerald in a halo setting.',
            featured: true,
          },
          {
            name: 'Adjustable Toe Rings',
            brand: 'Noor',
            price: 499,
            options: ['Free size'],
            attrs: { metal: '925 Silver', stone: 'None', weight: '3 g', finish: 'Oxidised' },
            blurb: 'A pair of classic bichhiya.',
          },
          {
            name: 'Infinity Promise Ring',
            brand: 'Tara',
            price: 1299,
            options: ['6', '8', '10'],
            attrs: {
              metal: 'Rose gold plated',
              stone: 'Cubic zirconia',
              weight: '2.5 g',
              finish: 'Polished',
            },
            blurb: 'A delicate infinity loop with CZ accents.',
          },
        ],
      },
      {
        name: 'Bangles & bracelets',
        slug: 'bangles-bracelets',
        art: 'bangle',
        items: [
          {
            name: 'Meenakari Kada Pair',
            brand: 'Zevar',
            price: 1899,
            options: ['2.4', '2.6', '2.8'],
            attrs: { metal: 'Brass', stone: 'None', weight: '40 g', finish: 'Polished' },
            blurb: 'Hand-painted enamel kadas from Jaipur.',
          },
          {
            name: 'Tennis Bracelet',
            brand: 'Tara',
            price: 3499,
            mrp: 4299,
            options: ['Free size'],
            attrs: {
              metal: '925 Silver',
              stone: 'Cubic zirconia',
              weight: '9 g',
              finish: 'Polished',
            },
            blurb: 'A continuous line of brilliant CZ.',
          },
          {
            name: 'Glass Bangle Set of 12',
            brand: 'Noor',
            price: 399,
            options: ['2.4', '2.6', '2.8'],
            attrs: { metal: 'None', stone: 'None', finish: 'Polished' },
            blurb: 'Festive glass bangles in jewel tones.',
          },
          {
            name: 'Charm Link Bracelet',
            brand: 'Tara',
            price: 1699,
            options: ['Free size'],
            attrs: { metal: '925 Silver', stone: 'None', weight: '7 g', finish: 'Polished' },
            blurb: 'Add-a-charm links with a heart clasp.',
          },
        ],
      },
    ],
  },
];

/** Slugs from the Phase 0 demo data that the new catalog replaces. */
const OLD_DEMO_CATEGORIES = ['women', 'men', 'bags', 'home'];

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

async function writeArt(uploadDir: string) {
  const dir = path.join(uploadDir, 'seed');
  await mkdir(dir, { recursive: true });
  return async (file: string, svg: string) => {
    await writeFile(path.join(dir, file), svg);
    return `/api/v1/media/seed/${file}`;
  };
}

export async function seedCatalog(prisma: PrismaClient, uploadDir: string) {
  const random = rng(2026);
  const art = await writeArt(uploadDir);

  // Retire the Phase 0 demo catalog (only demo rows, identified by their seed description).
  const oldProducts = await prisma.product.findMany({
    where: {
      deletedAt: null,
      description: { contains: 'Demo data: replace with real product copy' },
    },
    include: { variants: true },
  });
  for (const p of oldProducts) {
    await prisma.product.update({
      where: { id: p.id },
      data: {
        deletedAt: new Date(),
        status: 'archived',
        slug: `${p.slug}~del~${p.id.slice(0, 8)}`,
      },
    });
    for (const v of p.variants.filter((x) => !x.deletedAt)) {
      await prisma.productVariant.update({
        where: { id: v.id },
        data: { deletedAt: new Date(), isActive: false, sku: `${v.sku}~del~${v.id.slice(0, 8)}` },
      });
    }
  }
  for (const slug of OLD_DEMO_CATEGORIES) {
    const c = await prisma.category.findUnique({ where: { slug } });
    if (c && !c.deletedAt) {
      const live = await prisma.product.count({ where: { categoryId: c.id, deletedAt: null } });
      if (!live)
        await prisma.category.update({
          where: { id: c.id },
          data: { deletedAt: new Date(), slug: `${slug}--deleted-${Date.now()}` },
        });
    }
  }

  let products = 0;
  let palette = 0;
  for (const [ti, top] of CATALOG.entries()) {
    const parent = await prisma.category.upsert({
      where: { slug: top.slug },
      update: {
        name: top.name,
        template: top.template,
        description: top.description,
        position: ti,
        parentId: null,
        deletedAt: null,
        isActive: true,
      },
      create: {
        name: top.name,
        slug: top.slug,
        template: top.template,
        description: top.description,
        position: ti,
      },
    });
    for (const [si, sub] of top.subs.entries()) {
      const category = await prisma.category.upsert({
        where: { slug: sub.slug },
        update: {
          name: sub.name,
          parentId: parent.id,
          position: si,
          deletedAt: null,
          isActive: true,
        },
        create: { name: sub.name, slug: sub.slug, parentId: parent.id, position: si },
      });
      for (const [pi, item] of sub.items.entries()) {
        const slug = slugify(item.name);
        const existing = await prisma.product.findUnique({ where: { slug } });
        if (existing) {
          products++;
          continue;
        }
        const images = [];
        for (let k = 0; k < 3; k++) {
          const file = `${slug}-${k + 1}.svg`;
          images.push({
            url: await art(
              file,
              productArt(sub.art, palette + k * 2, k === 0 ? 0 : k === 1 ? -8 : 8),
            ),
            alt: `${item.name}, view ${k + 1}`,
            width: 1200,
            height: 1500,
            position: k,
          });
        }
        palette++;
        const product = await prisma.product.create({
          data: {
            name: item.name,
            slug,
            categoryId: category.id,
            brand: item.brand,
            status: 'active',
            isFeatured: item.featured ?? false,
            shortDescription: item.blurb,
            description: `${item.blurb}\n\nThis is demo data. Edit the description, photos and prices in the admin panel.`,
            attributes: item.attrs,
            ratingAvg: Math.round((3.8 + random() * 1.15) * 10) / 10,
            ratingCount: Math.floor(random() * 900),
            soldCount: Math.floor(random() * 2500),
            createdAt: new Date(Date.now() - (products * 7 + pi) * 3_600_000),
            images: { create: images },
          },
        });
        const colours = item.colors ?? [[null, null] as unknown as [string, string]];
        const options = item.options ?? ['Standard'];
        let position = 0;
        for (const [color, hex] of colours) {
          for (const option of options) {
            const sku =
              `${top.slug.slice(0, 2)}${sub.slug.slice(0, 2)}-${String(products + 1).padStart(3, '0')}-${(color ?? 'NA').replace(/[^A-Za-z]/g, '').slice(0, 3)}-${option.replace(/[^A-Za-z0-9]/g, '').slice(0, 6)}`.toUpperCase();
            const roll = random();
            const stock =
              roll < 0.08
                ? 0
                : roll < 0.2
                  ? 1 + Math.floor(random() * 4)
                  : 6 + Math.floor(random() * 40);
            const priceBump =
              options.length > 1 ? options.indexOf(option) * Math.round(item.price * 0.12) : 0;
            const price = item.price + priceBump;
            const variant = await prisma.productVariant.create({
              data: {
                productId: product.id,
                sku,
                title: [option, color].filter(Boolean).join(' / ') || 'Default',
                option,
                color,
                colorHex: hex,
                pricePaise: price * 100,
                compareAtPaise: item.mrp ? (item.mrp + priceBump) * 100 : null,
                costPaise: Math.round(price * 0.55) * 100,
                stockQty: stock,
                position: position++,
              },
            });
            if (stock) {
              await prisma.stockMovement.create({
                data: {
                  variantId: variant.id,
                  type: 'restock',
                  qtyChange: stock,
                  qtyAfter: stock,
                  reason: 'Opening stock (seed)',
                },
              });
            }
          }
        }
        products++;
      }
    }
  }
  return {
    categories: CATALOG.length,
    subcategories: CATALOG.reduce((n, t) => n + t.subs.length, 0),
    products,
  };
}
