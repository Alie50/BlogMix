import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

type Params = { params: Promise<{ id: string }> }

// GET /api/messages/[id] — عرض رسالة واحدة
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const message = await db.message.findUnique({ where: { id } })
    if (!message) {
      return NextResponse.json(
        { success: false, error: 'الرسالة غير موجودة' },
        { status: 404 }
      )
    }
    return NextResponse.json({ success: true, data: message })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error'
    return NextResponse.json({ success: false, error: msg }, { status: 500 })
  }
}

// PUT /api/messages/[id] — تعديل رسالة
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const body = await req.json()
    const { title, content, sender, priority, status } = body ?? {}

    const existing = await db.message.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'الرسالة غير موجودة' },
        { status: 404 }
      )
    }

    const allowedPriority = ['عاجل', 'هام', 'عادي']
    const allowedStatus = ['نشط', 'مؤرشف']

    const data: Record<string, unknown> = {}
    if (typeof title === 'string' && title.trim()) data.title = title.trim()
    if (typeof content === 'string' && content.trim()) data.content = content.trim()
    if (typeof sender === 'string' && sender.trim()) data.sender = sender.trim()
    if (allowedPriority.includes(priority)) data.priority = priority
    if (allowedStatus.includes(status)) data.status = status

    const updated = await db.message.update({ where: { id }, data })
    return NextResponse.json({ success: true, data: updated })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error'
    return NextResponse.json({ success: false, error: msg }, { status: 500 })
  }
}

// DELETE /api/messages/[id] — حذف رسالة
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const existing = await db.message.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'الرسالة غير موجودة' },
        { status: 404 }
      )
    }
    await db.message.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error'
    return NextResponse.json({ success: false, error: msg }, { status: 500 })
  }
}
