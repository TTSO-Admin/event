// lib/modules.ts
export type FieldType = 'text' | 'date' | 'time' | 'textarea' | 'number' | 'select' | 'checkbox';

export interface FieldOption {
  value: string;
  labelZh: string;
  labelEn: string;
}

export interface FieldDef {
  key: string;
  labelZh: string;
  labelEn: string;
  type: FieldType;
  required?: boolean;
  placeholderZh?: string;
  placeholderEn?: string;
  options?: FieldOption[];
}

export type ModuleKey = 'room' | 'av' | 'janitor' | 'clerical' | 'visitor';

export interface ModuleDef {
  key: ModuleKey;
  slug: string;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
  sheetName: string;
  passwordEnv: string;
  icon: string;
  fields: FieldDef[];
}

export const STATUS_OPTIONS = [
  { value: 'pending', labelZh: '待處理', labelEn: 'Pending' },
  { value: 'approved', labelZh: '已批准', labelEn: 'Approved' },
  { value: 'rejected', labelZh: '已拒絕', labelEn: 'Rejected' },
  { value: 'completed', labelZh: '已完成', labelEn: 'Completed' },
];

const VENUES: FieldOption[] = [
  { value: '禮堂', labelZh: '禮堂', labelEn: 'Hall' },
  { value: '操場', labelZh: '操場', labelEn: 'Playground' },
  { value: '圖書館', labelZh: '圖書館', labelEn: 'Library' },
  { value: '音樂室', labelZh: '音樂室', labelEn: 'Music Room' },
  { value: '視藝室', labelZh: '視藝室', labelEn: 'Art Room' },
  { value: '活動室', labelZh: '活動室', labelEn: 'Activity Room' },
  { value: '會議室', labelZh: '會議室', labelEn: 'Conference Room' },
];

const EQUIPMENT: FieldOption[] = [
  { value: '音響', labelZh: '音響', labelEn: 'Sound System' },
  { value: '投影機', labelZh: '投影機', labelEn: 'Projector' },
  { value: '麥克風', labelZh: '麥克風', labelEn: 'Microphones' },
  { value: '燈光', labelZh: '燈光', labelEn: 'Stage Lighting' },
  { value: '電腦', labelZh: '電腦', labelEn: 'Computer' },
  { value: '錄影', labelZh: '錄影', labelEn: 'Video Recording' },
];

export const MODULES: ModuleDef[] = [
  {
    key: 'room',
    slug: 'room',
    titleZh: '預約場地',
    titleEn: 'Room Booking',
    descZh: '預約校內場地作特別活動用途',
    descEn: 'Book a campus venue for special events',
    sheetName: 'RoomBookings',
    passwordEnv: 'ADMIN_PASSWORD_ROOM',
    icon: 'M3 21h18M6 21V9l6-4 6 4v12M10 21v-5h4v5',
        fields: [
      { key: 'name', labelZh: '負責人姓名', labelEn: 'Person in Charge', type: 'text', required: true },
      { key: 'email', labelZh: '聯絡電郵', labelEn: 'Contact Email', type: 'text', required: true },
      { key: 'eventName', labelZh: '活動名稱', labelEn: 'Event Name', type: 'text', required: true },
      { key: 'urgentReason', labelZh: '不足14日通知原因', labelEn: 'Reason for Late Submission', type: 'textarea' },
      { key: 'entries', labelZh: '預約詳情 (JSON)', labelEn: 'Booking Details', type: 'textarea' },
      { key: 'attendees', labelZh: '參加者', labelEn: 'Attendees', type: 'text' },
      { key: 'studentGroups', labelZh: '參與學生班別/群組', labelEn: 'Student Groups', type: 'text' },
      { key: 'remarks', labelZh: '備註', labelEn: 'Remarks', type: 'text' }, // 新增這行
    ],
  },
  {
    key: 'av',
    slug: 'av',
    titleZh: '預約影音支援',
    titleEn: 'AV Support',
    descZh: '預約影音器材及技術支援',
    descEn: 'Request audio-visual equipment and technical support',
    sheetName: 'AVSupport',
    passwordEnv: 'ADMIN_PASSWORD_AV',
    icon: 'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z',
    fields: [
      { key: 'eventName', labelZh: '活動名稱', labelEn: 'Event Name', type: 'text', required: true },
      { key: 'date', labelZh: '日期', labelEn: 'Date', type: 'date', required: true },
      { key: 'startTime', labelZh: '開始時間', labelEn: 'Start Time', type: 'time', required: true },
      { key: 'endTime', labelZh: '結束時間', labelEn: 'End Time', type: 'time', required: true },
      { key: 'venue', labelZh: '地點', labelEn: 'Location', type: 'text', required: true },
      { key: 'equipment', labelZh: '所需設備', labelEn: 'Equipment Required', type: 'checkbox', options: EQUIPMENT },
      { key: 'purpose', labelZh: '用途', labelEn: 'Purpose', type: 'textarea' },
    ],
  },
  {
    key: 'janitor',
    slug: 'janitor',
    titleZh: '預約工友支援',
    titleEn: 'Janitor Support',
    descZh: '預約工友協助場地佈置及借用器材',
    descEn: 'Request janitor support for setup and equipment borrowing',
    sheetName: 'JanitorSupport',
    passwordEnv: 'ADMIN_PASSWORD_JANITOR',
    icon: 'M4 15h16v3H4z M6 15V9a6 6 0 0 1 12 0v6 M9 5v4 M15 5v4',
    fields: [
      { key: 'eventName', labelZh: '活動名稱', labelEn: 'Event Name', type: 'text', required: true },
      { key: 'date', labelZh: '日期', labelEn: 'Date', type: 'date', required: true },
      { key: 'startTime', labelZh: '開始時間', labelEn: 'Start Time', type: 'time', required: true },
      { key: 'endTime', labelZh: '結束時間', labelEn: 'End Time', type: 'time', required: true },
      { key: 'venue', labelZh: '地點', labelEn: 'Location', type: 'text', required: true },
      { key: 'numStaff', labelZh: '需要工友人數', labelEn: 'Number of Janitors', type: 'number', required: true },
      { key: 'setup', labelZh: '場地佈置要求', labelEn: 'Setup Requirements', type: 'textarea' },
    ],
  },
  {
    key: 'clerical',
    slug: 'clerical',
    titleZh: '預約文員支援',
    titleEn: 'Clerical Support',
    descZh: '預約文員協助行政及文書工作',
    descEn: 'Request clerical support for administrative tasks',
    sheetName: 'ClericalSupport',
    passwordEnv: 'ADMIN_PASSWORD_CLERICAL',
    icon: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
    fields: [
      { key: 'eventName', labelZh: '活動名稱', labelEn: 'Event Name', type: 'text', required: true },
      { key: 'date', labelZh: '日期', labelEn: 'Date', type: 'date', required: true },
      { key: 'startTime', labelZh: '開始時間', labelEn: 'Start Time', type: 'time', required: true },
      { key: 'endTime', labelZh: '結束時間', labelEn: 'End Time', type: 'time', required: true },
      { key: 'task', labelZh: '工作內容', labelEn: 'Task Description', type: 'textarea', required: true },
    ],
  },
  {
    key: 'visitor',
    slug: 'visitor',
    titleZh: '訪客登記',
    titleEn: 'Visitor Registration',
    descZh: '訪客及泊車登記',
    descEn: 'Visitor and parking registration',
    sheetName: 'VisitorLog',
    passwordEnv: 'ADMIN_PASSWORD_VISITOR',
    icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
    fields: [
      { key: 'visitorName', labelZh: '訪客姓名', labelEn: 'Visitor Name', type: 'text', required: true },
      { key: 'visitorOrg', labelZh: '訪客機構', labelEn: 'Organisation', type: 'text' },
      { key: 'phone', labelZh: '聯絡電話', labelEn: 'Contact Phone', type: 'text' },
      { key: 'numVisitors', labelZh: '訪客人數', labelEn: 'Number of Visitors', type: 'number', required: true },
      { key: 'visitDate', labelZh: '到訪日期', labelEn: 'Visit Date', type: 'date', required: true },
      { key: 'visitTime', labelZh: '到訪時間', labelEn: 'Visit Time', type: 'time', required: true },
      { key: 'host', labelZh: '接待人', labelEn: 'Host', type: 'text', required: true },
      { key: 'purpose', labelZh: '到訪目的', labelEn: 'Purpose of Visit', type: 'textarea' },
    ],
  },
];

export function getModuleBySlug(slug: string) {
  return MODULES.find((m) => m.slug === slug);
}

export function getModuleByKey(key: string) {
  return MODULES.find((m) => m.key === key);
}