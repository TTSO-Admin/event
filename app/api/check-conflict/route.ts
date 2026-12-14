// app/api/check-conflict/route.ts
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/authOptions';
import { readRows } from '@/lib/sheets';

const GROUP_MAPPING: Record<string, string[]> = {
  '全體學生': ['1A班', '1B班', '2A班', '2B班'],
  '小一級': ['1A班', '1B班'],
};
const IGNORE_CONFLICT_OPTIONS = ['校隊成員 / 個別獲選學生'];

function timeToMins(time: string) {
  if (!time || typeof time !== 'string') return 0;
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function expandGroups(groups: string[]): string[] {
  const expanded = new Set<string>();
  groups.forEach(g => {
    if (IGNORE_CONFLICT_OPTIONS.includes(g)) return;
    if (GROUP_MAPPING[g]) {
      GROUP_MAPPING[g].forEach(sub => expanded.add(sub));
    } else {
      expanded.add(g);
    }
  });
  return Array.from(expanded);
}

function extractBlocks(entry: any, groupsRaw: any) {
  const blocks: any[] = [];
  if (!entry || !entry.date) return blocks;

  const start = timeToMins(entry.startTime);
  const end = timeToMins(entry.endTime);
  const venues = Array.isArray(entry.venues) ? entry.venues : [];
  
  let rawGroups: string[] = [];
  if (Array.isArray(groupsRaw)) {
    rawGroups = groupsRaw;
  } else if (typeof groupsRaw === 'string' && groupsRaw.trim() !== '') {
    try {
      const parsed = JSON.parse(groupsRaw);
      if (Array.isArray(parsed)) rawGroups = parsed;
    } catch {
      rawGroups = [groupsRaw];
    }
  }
  
  const groups = expandGroups(rawGroups);

  // 1. 提前佈置 (只影響場地，不影響學生)
  if (entry.needSetup && entry.setupTime) {
    const setupStart = timeToMins(entry.setupTime);
    const actualSetupEnd = Math.min(setupStart, start);
    if (actualSetupEnd > setupStart) {
      blocks.push({ date: entry.date, start: setupStart, end: actualSetupEnd, venues, groups: [] });
    }
  }
  
  // 2. 活動本身 (影響場地與學生)
  blocks.push({ date: entry.date, start, end, venues, groups });
  
  // 3. 延長清場 (只影響場地，不影響學生)
  if (entry.needCleanup && entry.cleanupTime) {
    const cleanupEnd = timeToMins(entry.cleanupTime);
    if (cleanupEnd > end) {
      blocks.push({ date: entry.date, start: end, end: cleanupEnd, venues, groups: [] });
    }
  }
  return blocks;
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { newRecords, excludeRowNumber } = await req.json();

  // 準備「新的」時間區塊
  const newBlocks: any[] = [];
  if (Array.isArray(newRecords)) {
    newRecords.forEach((r: any) => {
      newBlocks.push(...extractBlocks(r.entry, r.groups));
    });
  }

  // 準備「現有的」時間區塊 (資料庫)
  const rows = await readRows('RoomBookings');
  const existing = rows.slice(1)
    .map((r, idx) => ({
      rowNumber: idx + 2,
      eventName: r[7] || '',
      status: r[4] || '',
      entriesJson: r[9] || '',
      groupsJson: r[11] || '',
      name: r[5] || '',
      email: r[6] || '',
    }))
    .filter(r => r.status === 'pending' || r.status === 'approved')
    .filter(r => r.rowNumber !== excludeRowNumber);

  const existingBlocks: any[] = [];
  existing.forEach(ex => {
    if (!ex.entriesJson) return;
    try {
      const entry = JSON.parse(ex.entriesJson);
      const blocks = extractBlocks(entry, ex.groupsJson);
      blocks.forEach(b => {
        existingBlocks.push({
          ...b,
          eventName: ex.eventName,
          applicant: ex.name,
          email: ex.email,
        });
      });
    } catch (e) {
      // 忽略解析失敗的舊資料
    }
  });

  const conflicts: any[] = [];

  const checkOverlap = (b1: any, b2: any, isSelfConflict: boolean) => {
    if (b1.date !== b2.date) return;
    const isTimeOverlap = b1.start < b2.end && b2.start < b1.end;
    if (!isTimeOverlap) return;

    const venueOverlap = b1.venues.some((v: string) => b2.venues.includes(v));
    const studentOverlap = b1.groups.some((g: string) => b2.groups.includes(g));

    if (venueOverlap || studentOverlap) {
      conflicts.push({
        date: b1.date,
        venue: venueOverlap ? b1.venues.find((v: string) => b2.venues.includes(v)) : null,
        group: studentOverlap ? b1.groups.find((g: string) => b2.groups.includes(g)) : null,
        type: venueOverlap && studentOverlap ? 'both' : venueOverlap ? 'venue' : 'student',
        newTime: `${String(Math.floor(b1.start / 60)).padStart(2, '0')}:${String(b1.start % 60).padStart(2, '0')} - ${String(Math.floor(b1.end / 60)).padStart(2, '0')}:${String(b1.end % 60).padStart(2, '0')}`,
        exTime: `${String(Math.floor(b2.start / 60)).padStart(2, '0')}:${String(b2.start % 60).padStart(2, '0')} - ${String(Math.floor(b2.end / 60)).padStart(2, '0')}:${String(b2.end % 60).padStart(2, '0')}`,
        eventName: isSelfConflict ? '⚠️ 您本次申請的其他條目' : b2.eventName,
        applicant: isSelfConflict ? '您自己 (同一次申請)' : b2.applicant,
        email: isSelfConflict ? session.user?.email : b2.email,
      });
    }
  };

  // 1. 檢查「新申請」與「資料庫」的衝突
  for (const newB of newBlocks) {
    for (const exB of existingBlocks) {
      checkOverlap(newB, exB, false);
    }
  }

  // 2. 檢查「新申請」內部的衝突 (自己撞自己)
  for (let i = 0; i < newBlocks.length; i++) {
    for (let j = i + 1; j < newBlocks.length; j++) {
      checkOverlap(newBlocks[i], newBlocks[j], true);
    }
  }

  const uniqueConflicts = Array.from(
    new Set(conflicts.map(c => JSON.stringify(c)))
  ).map(s => JSON.parse(s));

  return NextResponse.json({ conflicts: uniqueConflicts });
}