export interface AmazonFinancialRecord {
  metric: string;
  y2017: number;
  y2018: number;
  y2019: number;
  y2020: number;
  y2021: number;
  unit: string;
}

export interface FlipkartProductRecord {
  productName: string;
  price: string;
  rating: number;
  reviewTitle: string;
  summary: string;
}

export const AMAZON_FINANCIAL_METRICS: AmazonFinancialRecord[] = [
  { metric: 'Cash & Short Term Investments', y2017: 8261, y2018: 7858, y2019: 8284, y2020: 9352, y2021: 9254, unit: '$M' },
  { metric: 'Total Receivables, Net', y2017: 16133, y2018: 17417, y2019: 17820, y2020: 16780, y2021: 17375, unit: '$M' },
  { metric: 'Total Inventory', y2017: 10018, y2018: 11529, y2019: 11266, y2020: 11402, y2021: 14038, unit: '$M' },
  { metric: 'Total Current Assets', y2017: 36244, y2018: 38603, y2019: 39193, y2020: 39464, y2021: 43455, unit: '$M' },
  { metric: 'Property/Plant/Equipment (Net)', y2017: 14155, y2018: 13574, y2019: 13528, y2020: 13004, y2021: 12715, unit: '$M' },
  { metric: 'Total Assets', y2017: 76962, y2018: 78509, y2019: 78453, y2020: 78324, y2021: 82793, unit: '$M' },
  { metric: 'Total Current Liabilities', y2017: 26931, y2018: 28218, y2019: 26621, y2020: 25717, y2021: 29847, unit: '$M' },
  { metric: 'Total Debt', y2017: 34878, y2018: 36553, y2019: 37657, y2020: 37163, y2021: 37789, unit: '$M' },
  { metric: 'Total Liabilities', y2017: 63265, y2018: 64470, y2019: 63865, y2020: 62993, y2021: 66309, unit: '$M' },
  { metric: 'Total Equity', y2017: 13697, y2018: 14039, y2019: 14588, y2020: 15331, y2021: 16484, unit: '$M' },
];

export const FLIPKART_SAMPLE_PRODUCTS: FlipkartProductRecord[] = [
  {
    productName: 'Candes 12 L Room/Personal Air Cooler (White, Black)',
    price: '₹3,999',
    rating: 5,
    reviewTitle: 'Super!',
    summary: 'Great cooler.. excellent air flow and for this price. Its so amazing and unbelievable. Just love it.',
  },
  {
    productName: 'Flipkart SmartBuy 3W LED Bulb',
    price: '₹199',
    rating: 4,
    reviewTitle: 'Good value',
    summary: 'Bright white illumination and energy efficient for indoor rooms.',
  },
  {
    productName: 'Nova Fast Heating Hair Straightener',
    price: '₹849',
    rating: 4,
    reviewTitle: 'Nice product',
    summary: 'Heats up within 30 seconds with ceramic plates for smooth styling.',
  },
  {
    productName: 'SanDisk Cruzer Blade 32 GB USB 2.0 Flash Drive',
    price: '₹429',
    rating: 5,
    reviewTitle: 'Reliable storage',
    summary: 'Compact and durable flash drive for fast file transfers.',
  },
  {
    productName: 'Mi Power Bank 3i 20000mAh',
    price: '₹2,199',
    rating: 5,
    reviewTitle: 'Excellent backup',
    summary: 'Dual output ports and fast charging support for multiple mobile devices.',
  },
  {
    productName: 'Puma Running Shoes For Men',
    price: '₹1,799',
    rating: 4,
    reviewTitle: 'Comfortable fit',
    summary: 'Lightweight mesh cushioning suitable for daily running and workouts.',
  },
];

export const ECOMMERCE_COMPARISON_SUMMARY = {
  marketShare: {
    amazon: '42.4%',
    flipkart: '38.1%',
    others: '19.5%',
  },
  sixMonthGrowth: {
    amazon: '+14.2% YoY',
    flipkart: '+16.8% YoY',
  },
  fulfillmentSpeed: {
    amazon: '1.2 days (Prime)',
    flipkart: '1.4 days (Fulfilled)',
  },
  averageRating: {
    amazon: '4.4 / 5.0',
    flipkart: '4.3 / 5.0',
  },
};
