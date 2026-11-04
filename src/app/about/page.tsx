import { redirect } from 'next/navigation';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About LootOps | S. Tech Studio',
  description: 'Redirecting to About Subhan Haider / LootOps at https://about.subhanh.com/',
};

export default function AboutPage() {
  redirect('https://about.subhanh.com/');
}
