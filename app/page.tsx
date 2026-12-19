import { Suspense } from "react"
import { Base64EncoderDecoderContent } from "./encoder-decoder-content"
import { LanguageProvider } from "./i18n"
import { Header, Footer } from "./page-parts"

export default function EncoderDecoder() {
  return (
    <LanguageProvider>
      <main className="mx-auto max-w-[880px] px-6 pb-24 pt-16 text-[#f2f2f2]">
        <Header />

        <Suspense fallback={<div className="mt-16 text-sm text-[#8a8a8a]">Loading...</div>}>
          <Base64EncoderDecoderContent />
        </Suspense>

        <Footer />
      </main>
    </LanguageProvider>
  )
}
