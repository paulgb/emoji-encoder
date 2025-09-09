"use client"

import { Button } from "@/components/ui/button"

interface EmojiSelectorProps {
  onEmojiSelect: (emoji: string) => void
  disabled: boolean
  selectedEmoji: string
  emojiList: string[]
}

export function EmojiSelector({ onEmojiSelect, disabled, selectedEmoji, emojiList }: EmojiSelectorProps) {
  return (
    <div
      className="h-[150px] overflow-y-auto p-1 rounded-md border"
    >
      <div className="flex flex-wrap gap-4 justify-center items-center mt-2">
        {emojiList.map((emoji) => (
          <Button
            key={emoji}
            variant="ghost"
            className={`w-10 h-10 p-0 text-2xl transition-all duration-200 ease-in-out disabled:opacity-50 ${
              emoji === selectedEmoji
                ? "transform scale-125 ring-2 ring-primary ring-offset-background ring-offset-2 rounded-lg"
                : "scale-100"
            }`}
            onClick={() => onEmojiSelect(emoji)}
            disabled={disabled}
          >
            {emoji}
          </Button>
        ))}
      </div>
    </div>
  )
}
