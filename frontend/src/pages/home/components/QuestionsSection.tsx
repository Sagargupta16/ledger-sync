import { Plus } from 'lucide-react'

import { HOME_MEASURE, HOME_SECTION, HOME_TITLE } from './homeButton'

const QUESTIONS = [
  {
    question: 'Is it really free?',
    answer:
      'Yes. There is no paid plan and the code is open. The AI assistant is the one extra: it runs on an API key you bring from a supported provider, and that provider bills you for its use.',
  },
  {
    question: 'Which files can I bring?',
    answer:
      'Excel (.xlsx, .xls), CSV, or a Money Manager backup (.mmbak), with amounts in rupees. Bring your complete history each time: the newest import replaces the ledger, and you review it first.',
  },
  {
    question: 'Does it connect to my bank?',
    answer: 'No. Nothing is fetched from your bank and no bank password is ever asked for.',
  },
  {
    question: 'Can I trust the tax numbers?',
    answer:
      'They follow the slabs, deductions and cess of the tax year you pick, and the page states its assumptions. They are estimates to plan with, not tax advice. Check before you file.',
  },
  {
    question: 'Does it work on my phone?',
    answer: 'Yes. Every page is built for a phone screen, and you can add it to your home screen like an app.',
  },
]

export function QuestionsSection() {
  return (
    <section id="questions" className={HOME_SECTION}>
      <div className={`${HOME_MEASURE} grid gap-8 py-14 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16`}>
        <h2 className={HOME_TITLE}>Before you try it</h2>
        <div className="space-y-3">
          {QUESTIONS.map((item, i) => (
            <details key={item.question} name="home-questions" open={i === 0} className="ledger-panel group">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-[var(--radius-lg)] py-3 pl-6 pr-4 text-base font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
                {item.question}
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--overlay-3)] transition-transform duration-300 group-open:rotate-45">
                  <Plus className="size-4" aria-hidden="true" />
                </span>
              </summary>
              <p className="max-w-2xl text-pretty px-6 pb-6 text-base leading-7 text-muted-foreground">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
