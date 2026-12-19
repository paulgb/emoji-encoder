"use client"

import { LanguageSwitch, useLang } from "./i18n"

export function Header() {
  const { t } = useLang()
  return (
    <header>
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-[32px] font-normal tracking-[0.01em] sm:text-[38px]">Emoji Encoder</h1>
        <div className="mt-1.5">
          <LanguageSwitch />
        </div>
      </div>
      <p className="mt-6 text-[24px] leading-snug text-[#8a8a8a] sm:text-[28px]">
        {t.tagline1}
        <br />
        {t.tagline2}
      </p>
    </header>
  )
}

export function Footer() {
  const { t } = useLang()
  return (
    <footer className="mt-20 text-sm">
      <a
        href="https://github.com/infinc/emoji-encoder"
        target="_blank"
        rel="noopener noreferrer"
        className="text-[#8a8a8a] underline-offset-4 transition-colors hover:text-[#f2f2f2] hover:underline"
      >
        {t.github}
      </a>
    </footer>
  )
}
