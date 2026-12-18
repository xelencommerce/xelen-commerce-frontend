import hero from '@/assets/images/products-store/headphones-main.webp';
import one from '@/assets/images/products-store/headphones-1.webp';
import two from '@/assets/images/products-store/headphones-2.webp';
import three from '@/assets/images/products-store/headphones-3.webp';
import four from '@/assets/images/products-store/headphones-4.webp';
import five from '@/assets/images/products-store/headphones-5.webp';
import six from '@/assets/images/products-store/headphones-6.webp';
import shop from '@/assets/images/products-store/shop.webp';
import popshop from '@/assets/images/products-store/popshop.webp';
import store from '@/assets/images/products-store/store.webp';
import shopping from '@/assets/images/products-store/shopping.webp';
import smart from '@/assets/images/products-store/smart.webp';
export const productGallery = [
  { thumbnail: one, image: hero, label: 'Front angle' },
  { thumbnail: two, image: two, label: 'Side angle' },
  { thumbnail: three, image: three, label: 'Folded headphones' },
  { thumbnail: four, image: four, label: 'Ear cushion detail' },
  { thumbnail: five, image: five, label: 'Case and accessories' },
  { thumbnail: six, image: six, label: 'Headphones on desk' },
];
export const storeLogos: Record<string, string> = {
  shop,
  popshop,
  store,
  shopping,
  smart,
};
