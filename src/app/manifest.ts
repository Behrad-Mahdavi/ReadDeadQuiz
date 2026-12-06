import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'دفترچه رستگاری | Redemption Journal',
    short_name: 'رستگاری',
    description:
      'آزمون روان‌سنجی تطبیقی شخصیت و دفترچه عادت‌های روزانه در سبک جوهر سیاه‌وسفید.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F5F1E8',
    theme_color: '#F5F1E8',
    dir: 'rtl',
    lang: 'fa',
  };
}
