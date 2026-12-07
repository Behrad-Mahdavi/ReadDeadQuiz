export function CampTeaserCard() {
  return (
    <section className="relative border-2 border-dashed border-ink/50 bg-paper-deep/50 p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-2xl">پویایی کمپ — به‌زودی</h2>
        <span className="stamp text-xs">فاز ۳</span>
      </div>
      <p className="mt-3 text-sm font-medium leading-8 text-ink-muted">
        به‌زودی می‌توانی با ۳ تا ۷ دوستت یک کمپ بسازی، نقش‌های مکمل و نقاط اصطکاک تیم را روی ماتریس شخصیت
        ببینی و چالش‌های گروهی دفترچه را با هم پیش ببری.
      </p>
    </section>
  );
}
