import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ThemeSwitcher } from "@/components/settings/theme-switcher"
import { HistoryList } from "@/components/settings/history-list"
import { EmojiManager } from "@/components/settings/emoji-manager"
import { SecuritySettings } from "@/components/settings/security-settings"

export default function SettingsPage() {
  return (
    <div className="container max-w-2xl py-8">
      <h1 className="text-3xl font-bold mb-6">الإعدادات</h1>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>الثيمات</CardTitle>
          </CardHeader>
          <CardContent>
            <ThemeSwitcher />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>سجل التشفير</CardTitle>
          </CardHeader>
          <CardContent>
            <HistoryList />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>إدارة الرموز</CardTitle>
          </CardHeader>
          <CardContent>
            <EmojiManager />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>الأمان</CardTitle>
          </CardHeader>
          <CardContent>
            <SecuritySettings />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
