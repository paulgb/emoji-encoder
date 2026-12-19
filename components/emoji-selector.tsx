"use client"

interface EmojiSelectorProps {
  onEmojiSelect: (emoji: string) => void
  disabled: boolean
  selectedEmoji: string
  emojiList: string[]
}

export function EmojiSelector({ onEmojiSelect, disabled, selectedEmoji, emojiList }: EmojiSelectorProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {emojiList.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onEmojiSelect(emoji)}
          disabled={disabled}
          aria-pressed={emoji === selectedEmoji}
          className={`h-9 min-w-9 rounded-full border px-2 text-base transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            emoji === selectedEmoji
              ? "border-white/60 bg-white/15 text-[#f2f2f2]"
              : "border-transparent text-[#8a8a8a] hover:bg-white/10 hover:text-[#f2f2f2]"
          }`}
        >
          {emoji}
        </button>
      ))}
    </div>
  )
}
