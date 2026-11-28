'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useToast } from '@/hooks/use-toast'
import {
  Send,
  Inbox,
  Trash2,
  Pencil,
  Eye,
  Search,
  Loader2,
  Archive,
  RotateCcw,
  Mail,
} from 'lucide-react'

type Priority = 'عادي' | 'هام' | 'عاجل'
type Status = 'نشط' | 'مؤرشف'

interface Message {
  id: string
  title: string
  content: string
  sender: string
  priority: Priority
  status: Status
  createdAt: string
  updatedAt: string
}

const PRIORITY_COLORS: Record<Priority, string> = {
  'عادي': 'bg-slate-100 text-slate-700 border-slate-200',
  'هام': 'bg-amber-100 text-amber-800 border-amber-200',
  'عاجل': 'bg-red-100 text-red-800 border-red-200',
}

function formatDate(iso: string) {
  try {
    const d = new Date(iso)
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d)
  } catch {
    return iso
  }
}

export default function Home() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  const initialView = (searchParams.get('view') as 'send' | 'receive') || 'send'
  const [view, setView] = useState<'send' | 'receive'>(initialView)

  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)

  // نموذج الإرسال
  const [form, setForm] = useState({
    title: '',
    content: '',
    sender: '',
    priority: 'عادي' as Priority,
  })
  const [submitting, setSubmitting] = useState(false)

  // التعديل
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState<Message | null>(null)
  const [editSaving, setEditSaving] = useState(false)

  // العرض
  const [viewOpen, setViewOpen] = useState(false)
  const [viewMsg, setViewMsg] = useState<Message | null>(null)

  // الحذف
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  // الفلترة
  const [statusFilter, setStatusFilter] = useState<'all' | Status>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const switchView = (next: 'send' | 'receive') => {
    setView(next)
    const params = new URLSearchParams(searchParams.toString())
    params.set('view', next)
    router.replace(`/?${params.toString()}`, { scroll: false })
  }

  const fetchMessages = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/messages', { cache: 'no-store' })
      const json = await res.json()
      if (json.success) setMessages(json.data as Message[])
      else throw new Error(json.error || 'فشل التحميل')
    } catch (e) {
      toast({
        title: 'خطأ',
        description: e instanceof Error ? e.message : 'فشل تحميل الرسائل',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchMessages()
  }, [fetchMessages])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim() || !form.content.trim()) {
      toast({
        title: 'تنبيه',
        description: 'الرجاء إدخال العنوان والمحتوى',
        variant: 'destructive',
      })
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const json = await res.json()
      if (!json.success) throw new Error(json.error)
      toast({
        title: 'تم الإرسال',
        description: 'تم إرسال الرسالة بنجاح إلى صفحة الاستلام',
      })
      setForm({ title: '', content: '', sender: '', priority: 'عادي' })
      await fetchMessages()
    } catch (e) {
      toast({
        title: 'خطأ',
        description: e instanceof Error ? e.message : 'فشل الإرسال',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (m: Message) => {
    setEditForm({ ...m })
    setEditOpen(true)
  }

  const saveEdit = async () => {
    if (!editForm) return
    setEditSaving(true)
    try {
      const res = await fetch(`/api/messages/${editForm.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editForm.title,
          content: editForm.content,
          sender: editForm.sender,
          priority: editForm.priority,
          status: editForm.status,
        }),
      })
      const json = await res.json()
      if (!json.success) throw new Error(json.error)
      toast({ title: 'تم التحديث', description: 'تم تعديل الرسالة بنجاح' })
      setEditOpen(false)
      setEditForm(null)
      await fetchMessages()
    } catch (e) {
      toast({
        title: 'خطأ',
        description: e instanceof Error ? e.message : 'فشل التعديل',
        variant: 'destructive',
      })
    } finally {
      setEditSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/messages/${deleteId}`, { method: 'DELETE' })
      const json = await res.json()
      if (!json.success) throw new Error(json.error)
      toast({ title: 'تم الحذف', description: 'تم حذف الرسالة نهائيًا' })
      setDeleteId(null)
      await fetchMessages()
    } catch (e) {
      toast({
        title: 'خطأ',
        description: e instanceof Error ? e.message : 'فشل الحذف',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  const quickStatusChange = async (m: Message, status: Status) => {
    try {
      const res = await fetch(`/api/messages/${m.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const json = await res.json()
      if (!json.success) throw new Error(json.error)
      toast({
        title: status === 'مؤرشف' ? 'تمت الأرشفة' : 'تمت الاستعادة',
        description: 'تم تحديث حالة الرسالة',
      })
      await fetchMessages()
    } catch (e) {
      toast({
        title: 'خطأ',
        description: e instanceof Error ? e.message : 'فشل التحديث',
        variant: 'destructive',
      })
    }
  }

  const filtered = messages.filter((m) => {
    if (statusFilter !== 'all' && m.status !== statusFilter) return false
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      return (
        m.title.toLowerCase().includes(q) ||
        m.content.toLowerCase().includes(q) ||
        m.sender.toLowerCase().includes(q)
      )
    }
    return true
  })

  const activeCount = messages.filter((m) => m.status === 'نشط').length
  const archivedCount = messages.filter((m) => m.status === 'مؤرشف').length

  const MessageCard = ({ m, readOnly }: { m: Message; readOnly?: boolean }) => (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-lg leading-snug break-words">
              {m.title}
            </CardTitle>
            <CardDescription className="mt-1 text-xs">
              من: {m.sender} • {formatDate(m.createdAt)}
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className={`shrink-0 ${PRIORITY_COLORS[m.priority]}`}
          >
            {m.priority}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pb-3">
        <p className="text-sm text-muted-foreground whitespace-pre-wrap break-words line-clamp-4">
          {m.content}
        </p>
      </CardContent>
      <CardFooter className="flex flex-wrap items-center gap-2 pt-0">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setViewMsg(m)
            setViewOpen(true)
          }}
        >
          <Eye className="ml-1 h-4 w-4" /> عرض
        </Button>

        {!readOnly && (
          <>
            <Button size="sm" variant="outline" onClick={() => openEdit(m)}>
              <Pencil className="ml-1 h-4 w-4" /> تعديل
            </Button>
            {m.status === 'نشط' ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => quickStatusChange(m, 'مؤرشف')}
              >
                <Archive className="ml-1 h-4 w-4" /> أرشفة
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => quickStatusChange(m, 'نشط')}
              >
                <RotateCcw className="ml-1 h-4 w-4" /> استعادة
              </Button>
            )}
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setDeleteId(m.id)}
            >
              <Trash2 className="ml-1 h-4 w-4" /> حذف
            </Button>
          </>
        )}

        <Badge
          variant="secondary"
          className={`mr-auto ${
            m.status === 'نشط'
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-slate-100 text-slate-500'
          }`}
        >
          {m.status}
        </Badge>
      </CardFooter>
    </Card>
  )

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">
                نظام الإرسال والاستلام
              </h1>
              <p className="text-xs text-muted-foreground">
                إدارة الرسائل بين صفحتي الإرسال والاستلام
              </p>
            </div>
          </div>

          <Tabs
            value={view}
            onValueChange={(v) => switchView(v as 'send' | 'receive')}
          >
            <TabsList>
              <TabsTrigger value="send" className="gap-1">
                <Send className="h-4 w-4" /> الإرسال
              </TabsTrigger>
              <TabsTrigger value="receive" className="gap-1">
                <Inbox className="h-4 w-4" /> الاستلام
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        {view === 'send' ? (
          <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
            {/* نموذج الإرسال */}
            <Card className="h-fit lg:sticky lg:top-24">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Send className="h-5 w-5 text-emerald-600" />
                  إرسال رسالة جديدة
                </CardTitle>
                <CardDescription>
                  ستظهر الرسالة فورًا في صفحة الاستلام ويمكنك إدارتها من هنا.
                </CardDescription>
              </CardHeader>
              <form onSubmit={handleSend}>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="sender">اسم المُرسِل</Label>
                    <Input
                      id="sender"
                      placeholder="اكتب اسمك (اختياري)"
                      value={form.sender}
                      onChange={(e) =>
                        setForm({ ...form, sender: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="title">عنوان الرسالة *</Label>
                    <Input
                      id="title"
                      placeholder="عنوان مختصر"
                      value={form.title}
                      onChange={(e) =>
                        setForm({ ...form, title: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="content">محتوى الرسالة *</Label>
                    <Textarea
                      id="content"
                      placeholder="اكتب محتوى الرسالة هنا..."
                      rows={5}
                      value={form.content}
                      onChange={(e) =>
                        setForm({ ...form, content: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="priority">الأولوية</Label>
                    <Select
                      value={form.priority}
                      onValueChange={(v) =>
                        setForm({ ...form, priority: v as Priority })
                      }
                    >
                      <SelectTrigger id="priority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="عادي">عادي</SelectItem>
                        <SelectItem value="هام">هام</SelectItem>
                        <SelectItem value="عاجل">عاجل</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button
                    type="submit"
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="ml-2 h-4 w-4" />
                    )}
                    إرسال الرسالة
                  </Button>
                </CardFooter>
              </form>
            </Card>

            {/* قائمة الإدارة */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">
                    الرسائل المُرسَلة ({messages.length})
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    يمكنك العرض والتعديل والحذف والأرشفة لكل رسالة.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchMessages}>
                  <RotateCcw className="ml-1 h-4 w-4" /> تحديث
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="بحث في الرسائل..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pr-8"
                  />
                </div>
                <Select
                  value={statusFilter}
                  onValueChange={(v) => setStatusFilter(v as 'all' | Status)}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل ({messages.length})</SelectItem>
                    <SelectItem value="نشط">نشط ({activeCount})</SelectItem>
                    <SelectItem value="مؤرشف">
                      مؤرشف ({archivedCount})
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12 text-muted-foreground">
                  <Loader2 className="ml-2 h-5 w-5 animate-spin" /> جارٍ
                  التحميل...
                </div>
              ) : filtered.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center text-muted-foreground">
                    <Inbox className="h-10 w-10 opacity-40" />
                    <p>لا توجد رسائل مطابقة.</p>
                  </CardContent>
                </Card>
              ) : (
                <ScrollArea className="h-[calc(100vh-340px)] min-h-[300px] rounded-md">
                  <div className="flex flex-col gap-3 pl-2">
                    {filtered.map((m) => (
                      <MessageCard key={m.id} m={m} />
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          </div>
        ) : (
          // ====== صفحة الاستلام ======
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Inbox className="h-5 w-5 text-emerald-600" />
                  صندوق الاستلام
                </h2>
                <p className="text-sm text-muted-foreground">
                  الرسائل الواردة من صفحة الإرسال. هذه الصفحة للعرض فقط.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={fetchMessages}>
                <RotateCcw className="ml-1 h-4 w-4" /> تحديث
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="بحث في الرسائل الواردة..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pr-8"
                />
              </div>
              <Select
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as 'all' | Status)}
              >
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل ({messages.length})</SelectItem>
                  <SelectItem value="نشط">نشط ({activeCount})</SelectItem>
                  <SelectItem value="مؤرشف">
                    مؤرشف ({archivedCount})
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground">
                <Loader2 className="ml-2 h-5 w-5 animate-spin" /> جارٍ
                التحميل...
              </div>
            ) : filtered.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center text-muted-foreground">
                  <Inbox className="h-10 w-10 opacity-40" />
                  <p>لا توجد رسائل واردة.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((m) => (
                  <MessageCard key={m.id} m={m} readOnly />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="mt-auto border-t bg-background/60 py-4">
        <div className="mx-auto max-w-5xl px-4 text-center text-xs text-muted-foreground">
          نظام الإرسال والاستلام • مبني على Next.js وجاهز للنشر على Vercel
        </div>
      </footer>

      {/* نافذة العرض */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="break-words">{viewMsg?.title}</DialogTitle>
            <DialogDescription>
              من: {viewMsg?.sender} • {viewMsg && formatDate(viewMsg.createdAt)}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">
            <p className="whitespace-pre-wrap break-words text-sm leading-6">
              {viewMsg?.content}
            </p>
          </div>
          <DialogFooter className="flex items-center justify-between sm:justify-between">
            <div className="flex gap-2">
              {viewMsg && (
                <Badge
                  variant="outline"
                  className={PRIORITY_COLORS[viewMsg.priority]}
                >
                  {viewMsg.priority}
                </Badge>
              )}
              {viewMsg && (
                <Badge variant="secondary">{viewMsg.status}</Badge>
              )}
            </div>
            <Button variant="outline" onClick={() => setViewOpen(false)}>
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* نافذة التعديل */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>تعديل الرسالة</DialogTitle>
            <DialogDescription>
              يمكنك تعديل كل الحقول. تنعكس التغييرات فورًا في صفحة الاستلام.
            </DialogDescription>
          </DialogHeader>
          {editForm && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>اسم المُرسِل</Label>
                <Input
                  value={editForm.sender}
                  onChange={(e) =>
                    setEditForm({ ...editForm, sender: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>عنوان الرسالة</Label>
                <Input
                  value={editForm.title}
                  onChange={(e) =>
                    setEditForm({ ...editForm, title: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>محتوى الرسالة</Label>
                <Textarea
                  rows={5}
                  value={editForm.content}
                  onChange={(e) =>
                    setEditForm({ ...editForm, content: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>الأولوية</Label>
                  <Select
                    value={editForm.priority}
                    onValueChange={(v) =>
                      setEditForm({ ...editForm, priority: v as Priority })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="عادي">عادي</SelectItem>
                      <SelectItem value="هام">هام</SelectItem>
                      <SelectItem value="عاجل">عاجل</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>الحالة</Label>
                  <Select
                    value={editForm.status}
                    onValueChange={(v) =>
                      setEditForm({ ...editForm, status: v as Status })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="نشط">نشط</SelectItem>
                      <SelectItem value="مؤرشف">مؤرشف</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditOpen(false)}
              disabled={editSaving}
            >
              إلغاء
            </Button>
            <Button
              onClick={saveEdit}
              disabled={editSaving}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {editSaving && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
              حفظ التعديلات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* تأكيد الحذف */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف الرسالة نهائيًا من صفحتي الإرسال والاستلام. لا يمكن
              التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
              حذف نهائي
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
