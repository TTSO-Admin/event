// app/api/check-conflict/route.ts
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/authOptions';
import { readRows } from '@/lib/sheets';

// 1. 定義群組與班別的關係（模擬管理員設定）
const GROUP_MAPPING: Record<string, string[]> = {
  '全體學生': ['1A班', '1B班', '2A班', '2B班'],
  '小一級': ['1A班', '1B班'],
};

// 2. 特殊不參與衝突偵測的選項
const IGNORE_CONFLICT_OPTIONS = ['校隊成員 / 個別獲選學生'];

function timeToMins(time: string) {
  if (!time || typeof time !== 'string') return 0;
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

// 3. 展開群組的函數：把「全體學生」變成「1A, 1B, 2A, 2B」
function expandGroups(groups: string[]): string[] {
  let expanded = new Set<string>();
  
  groups.forEach(g => {
    // 如果是特殊選項，直接跳過不加入
    if (IGNORE_CONFLICT_OPTIONS.includes(g)) return;

    // 如果有對應的群組關係，就展開
    if (GROUP_MAPPING[g]) {
      GROUP_MAPPING[g].forEach(subGroup => expanded.add(subGroup));
    } else {
      // 如果只是一般班別，就原樣加入
      expanded.add(g);
    }
  });

  return Array.from(expanded);
}

function extractTimeBlocks(entry: any, groupMap: any) {
  const blocks: { date: string; start: number; end: number; venues: string[]; groups: string[] }[] = [];
  if (!entry || !entry.dates || !Array.isArray(entry.dates)) return blocks;

  const start = timeToMins(entry.startTime);
  const end = timeToMins(entry.endTime);
  const venues = Array.isArray(entry.venues) ? entry.venues : [];

  entry.dates.forEach((d: string) => {
    let rawGroups: string[] = [];
    
    if (typeof groupMap === 'string' && groupMap.trim() !== '') {
      rawGroups = [groupMap];
    } else if (groupMap && typeof groupMap === 'object') {
      const key = `${d}_${entry.startTime}`;
      if (groupMap[key] && groupMap[key].trim() !== '') {
        rawGroups = [groupMap[key]];
      }
    }

    const expandedGroups = expandGroups(rawGroups);

    // 1. 提前佈置：只影響場地，不影響學生（groups 設為空）
    if (entry.needSetup && entry.setupTime) {
      const setupStart = timeToMins(entry.setupTime);
      const actualSetupEnd = Math.min(setupStart, start); 
      if (actualSetupEnd > setupStart) {
        blocks.push({ date: d, start: setupStart, end: actualSetupEnd, venues, groups: [] });
      }
    }

    // 2. 活動本身：影響場地，也影響學生
    blocks.push({ date: d, start, end, venues, groups: expandedGroups });

    // 3. 延長清場：只影響場地，不影響學生（groups 設為空）
    if (entry.needCleanup && entry.cleanupTime) {
      const cleanupEnd = timeToMins(entry.cleanupTime);
      if (cleanupEnd > end) {
        blocks.push({ date: d, start: end, end: cleanupEnd, venues, groups: [] });
      }
    }
  });

  return blocks;
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await req.json();
  const { entries, attendees, studentGroups } = body;

  let newGroupMap: any = null;
  if (attendees && typeof attendees === 'string' && attendees.includes('student') && studentGroups) {
    try { newGroupMap = JSON.parse(studentGroups); } catch { newGroupMap = studentGroups; }
  }

  const rows = await readRows('RoomBookings');
  const existing = rows.slice(1)
    .map(r => ({
      name: r[5] || '', email: r[6] || '', eventName: r[7] || '', status: r[4] || '', 
      entriesJson: r[9] || '', attendees: r[10] || '', studentGroups: r[11] || ''
    }))
    .filter(r => r.status === 'pending' || r.status === 'approved');

  const conflicts: any[] = [];
  const newBlocks: any[] = [];
  
  if (Array.isArray(entries)) {
    entries.forEach((newE: any) => {
      newBlocks.push(...extractTimeBlocks(newE, newGroupMap));
    });
  }

  const existingBlocks: any[] = [];
  existing.forEach(ex => {
    if (!ex.entriesJson) return;
    try {
      let exEntries = JSON.parse(ex.entriesJson);
      if (exEntries && !Array.isArray(exEntries) && exEntries.dates) exEntries = [exEntries];
      
      if (Array.isArray(exEntries)) {
        let exGroupMap: any = null;
        if (ex.attendees.includes('student') && ex.studentGroups) {
          try { exGroupMap = JSON.parse(ex.studentGroups); } catch { exGroupMap = ex.studentGroups; }
        }

        exEntries.forEach((exE: any) => {
          const blocks = extractTimeBlocks(exE, exGroupMap);
          blocks.forEach(b => {
            existingBlocks.push({ ...b, eventName: ex.eventName, applicant: ex.name, email: ex.email });
          });
        });
      }
    } catch (e) {}
  });

  for (const newB of newBlocks) {
    for (const exB of existingBlocks) {
      if (newB.date !== exB.date) continue;
      
      const isTimeOverlap = newB.start < exB.end && newB.end > exB.start;
      if (!isTimeOverlap) continue;

      const venueOverlap = newB.venues && newB.venues.some((v: string) => exB.venues && exB.venues.includes(v));
      
      // 因為前面已經把群組展開成班別了，這裡直接比對陣列交集即可
      const studentOverlap = newB.groups && newB.groups.some((g: string) => exB.groups && exB.groups.includes(g));

      if (venueOverlap || studentOverlap) {
        conflicts.push({
          date: newB.date,
          venue: venueOverlap ? newB.venues.find((v: string) => exB.venues.includes(v)) : null,
          group: studentOverlap ? newB.groups.find((g: string) => exB.groups.includes(g)) : null,
          type: venueOverlap && studentOverlap ? 'both' : venueOverlap ? 'venue' : 'student',
          newTime: `${String(Math.floor(newB.start/60)).padStart(2, '0')}:${String(newB.start%60).padStart(2, '0')} - ${String(Math.floor(newB.end/60)).padStart(2, '0')}:${String(newB.end%60).padStart(2, '0')}`,
          exTime: `${String(Math.floor(exB.start/60)).padStart(2, '0')}:${String(exB.start%60).padStart(2, '0')} - ${String(Math.floor(exB.end/60)).padStart(2, '0')}:${String(exB.end%60).padStart(2, '0')}`,
          eventName: exB.eventName,
          applicant: exB.applicant,
          email: exB.email
        });
      }
    }
  }

  const uniqueConflicts = Array.from(new Set(conflicts.map(c => JSON.stringify(c)))).map(s => JSON.parse(s));

  return NextResponse.json({ conflicts: uniqueConflicts });
}