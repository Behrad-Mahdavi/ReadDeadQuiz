export function CampTeaserCard() {
  return (
    <section className="border border-dashed border-ink-border bg-paper-card p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-ink">پویایی کمپ — به‌زودی</h2>
        <span className="border border-ink-border bg-paper px-2 py-0.5 text-[10px] font-medium text-ink-muted">
          فاز ۳
        </span>
      </div>
      <p className="mt-2 text-xs leading-6 text-ink-muted">
        به‌زودی می‌توانی با ۳ تا ۷ دوستت یک کمپ بسازی، نقش‌های مکمل و نقاط اصطکاک تیم را روی
        ماتریس شخصیت ببینی و چالش‌های گروهی دفترچه را با هم پیش ببری.
      </p>
    </section>
  );
}
