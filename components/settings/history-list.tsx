"use client"

import { useRouter } from "next/navigation"
import { useHistory, type HistoryItem } from "@/hooks/use-history"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Trash2, Copy, ArrowRightLeft, Trash, Share } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useEffect, useState } from "react"

export function HistoryList() {
  const router = useRouter()
  const { history, deleteHistoryItem, clearHistory } = useHistory()
  const { toast } = useToast()
  const [showShare, setShowShare] = useState(false)

  useEffect(() => {
    if (navigator.share) {
      setShowShare(true)
    }
  }, [])

  const handleShare = (text: string) => {
    if (navigator.share) {
      navigator.share({ text }).catch((err) => console.error("Could not share", err))
    }
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    toast({ title: "Copied to clipboard!" })
  }

  const handleUse = (item: HistoryItem) => {
    const params = new URLSearchParams()
    params.set("mode", item.mode)
    params.set("text", item.text)
    router.push(`/?${params.toString()}`)
  }

  if (history.length === 0) {
    return <p>لا يوجد سجل لعرضه.</p>
  }

  return (
    <div className="space-y-4">
      <Button variant="outline" size="sm" onClick={clearHistory}>
        <Trash className="mr-2 h-4 w-4" />
        مسح السجل
      </Button>
      {history.map((item) => (
        <Card key={item.id}>
          <CardHeader>
            <CardTitle className="text-sm font-normal">
              <span className="font-bold">{item.mode === "encode" ? "تشفير" : "فك تشفير"}</span> - {item.date}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="font-mono text-xs break-all">
              <strong>النص الأصلي:</strong> {item.text}
            </div>
            <div className="font-mono text-xs break-all">
              <strong>النتيجة:</strong> {item.result}
            </div>
          </CardContent>
          <CardFooter className="flex justify-end gap-2">
            {showShare && (
              <Button variant="ghost" size="icon" title="Share Result" onClick={() => handleShare(item.result)}>
                <Share className="h-4 w-4" />
              </Button>
            )}
            <Button variant="ghost" size="icon" title="Copy Result" onClick={() => handleCopy(item.result)}>
              <Copy className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" title="Use This Entry" onClick={() => handleUse(item)}>
              <ArrowRightLeft className="h-4 w-4" />
            </Button>
            <Button variant="destructive" size="icon" title="Delete Entry" onClick={() => deleteHistoryItem(item.id)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}
