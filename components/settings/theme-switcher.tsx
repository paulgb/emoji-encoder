"use client"

import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"

export function ThemeSwitcher() {
  const { setTheme } = useTheme()

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => setTheme("light")}>Light</Button>
      <Button variant="outline" onClick={() => setTheme("dark")}>Dark</Button>
      <Button variant="outline" onClick={() => setTheme("theme-rose")}>Rose</Button>
      <Button variant="outline" onClick={() => setTheme("theme-blue")}>Blue</Button>
      <Button variant="outline" onClick={() => setTheme("theme-green")}>Green</Button>
    </div>
  )
}
