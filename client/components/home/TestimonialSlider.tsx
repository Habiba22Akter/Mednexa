"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

const demoTestimonials = [
  {
    quote: "The sample booking journey was clear and easy to follow.",
    author: "Demo patient 01",
  },
  {
    quote: "The specialist information was simple to compare.",
    author: "Demo patient 02",
  },
  {
    quote: "A useful example of how digital care discovery could work.",
    author: "Demo patient 03",
  },
];

export default function TestimonialSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const testimonial = demoTestimonials[activeIndex];

  function move(direction: -1 | 1) {
    setActiveIndex((index) => (index + direction + demoTestimonials.length) % demoTestimonials.length);
  }

  return (
    <section className="rounded-3xl border border-teal-100 bg-white p-7 shadow-sm sm:p-9" aria-labelledby="demo-feedback-heading">
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">Sample feedback</p>
      <h2 id="demo-feedback-heading" className="mt-2 text-2xl font-bold text-slate-950">
        Patient feedback slider
      </h2>
      <p className="mt-2 text-xs font-medium text-amber-800">
        Fictional demo content — not real patient testimonials.
      </p>
      <div className="mt-6 min-h-32" aria-live="polite">
        <div className="flex gap-1 text-amber-500" aria-label="Example rating: 5 out of 5">
          {Array.from({ length: 5 }, (_, index) => (
            <Star key={index} aria-hidden="true" size={16} className="fill-current" />
          ))}
        </div>
        <blockquote className="mt-4 text-lg leading-7 text-slate-700">“{testimonial.quote}”</blockquote>
        <p className="mt-3 text-sm font-semibold text-slate-900">{testimonial.author}</p>
      </div>
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          aria-label="Previous sample feedback"
          onClick={() => move(-1)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50"
        >
          <ChevronLeft aria-hidden="true" size={18} />
        </button>
        <button
          type="button"
          aria-label="Next sample feedback"
          onClick={() => move(1)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50"
        >
          <ChevronRight aria-hidden="true" size={18} />
        </button>
      </div>
    </section>
  );
}
