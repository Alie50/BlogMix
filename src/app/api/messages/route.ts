import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/messages — قائمة كل الرسائل
export async function GET(req: NextRequest) {
  try {
    const status = req.nextUrl.searchParams.get('status')
    const messages = await db.message.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json({ success: true, data: messages })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error'
    return NextResponse.json({ success: false, error: msg }, { status: 500 })
  }
}

// POST /api/messages — إنشاء رسالة جديدة (صفحة الإرسال)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { title, content, sender, priority } = body ?? {}

    if (!title || typeof title !== 'string' || !title.trim()) {
      return NextResponse.json(
        { success: false, error: 'العنوان مطلوب' },
        { status: 400 }
      )
    }
    if (!content || typeof content !== 'string' || !content.trim()) {
      return NextResponse.json(
        { success: false, error: 'المحتوى مطلوب' },
        { status: 400 }
      )
    }

    const allowedPriority = ['عاجل', 'هام', 'عادي']
    const safePriority = allowedPriority.includes(priority) ? priority : 'عادي'

    const message = await db.message.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        sender: (sender ?? 'مجهول').toString().trim() || 'مجهول',
        priority: safePriority,
        status: 'نشط',
      },
    })
    return NextResponse.json({ success: true, data: message }, { status: 201 })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error'
    return NextResponse.json({ success: false, error: msg }, { status: 500 })
  }
}
