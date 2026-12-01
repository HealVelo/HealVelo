import AppLayout from '@/Layouts/AppLayout';
import { Link } from '@inertiajs/react';
import {
  Users,
  ClipboardList,
  FileText,
  TrendingUp,
  Stethoscope,
  UserPlus,
  User,
  ChevronRight,
  Activity,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const REGIO_COLORS = ['#2563eb', '#0891b2', '#059669', '#d97706', '#475569', '#dc2626', '#0f172a'];

export default function Dashboard({
  userName = 'Physio Pro',
  userRole = 'mahasiswa',
  stats = {},
  recentPatients = [],
  areaBreakdown = [],
  weeklyActivity = [],
}) {
  const kpiCards = [
    { label: 'Total Pasien', value: stats.totalPatients ?? 0, icon: Users, iconBg: 'bg-blue-600' },
    { label: 'Asesmen', value: stats.assessments ?? 0, icon: ClipboardList, iconBg: 'bg-cyan-600' },
    { label: 'Laporan ICF', value: stats.generatedReports ?? 0, icon: FileText, iconBg: 'bg-emerald-600' },
    { label: 'Evaluasi Progres', value: stats.evaluations ?? 0, icon: TrendingUp, iconBg: 'bg-slate-800' },
  ];

  const totalWeekly = weeklyActivity.reduce((sum, item) => sum + (item.value || 0), 0);

  return (
    <AppLayout title="Dashboard">
      {/* Header Ringkas */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Halo, {userName}</h1>
          <span className="rounded bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-semibold text-blue-700 capitalize">
            {userRole === 'supervisor' ? 'Supervisor' : 'Mahasiswa'}
          </span>
        </div>

        <Link
          href="/physio-kit"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
        >
          <Stethoscope size={15} aria-hidden="true" />
          <span>Mulai Assessment</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpiCards.map(({ label, value, icon: Icon, iconBg }) => (
          <div key={label} className="rounded-md border border-slate-200 bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${iconBg} text-white`}>
                <Icon size={18} aria-hidden="true" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 font-mono">{value}</p>
            <p className="mt-0.5 text-xs font-medium text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Baris Grafik */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Aktivitas 7 Hari Terakhir */}
        <div className="rounded-md border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Aktivitas Asesmen (7 Hari)</h2>
            <span className="text-xs font-mono text-slate-500">{totalWeekly} asesmen</span>
          </div>
          <div className="h-60">
            {weeklyActivity.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyActivity}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Asesmen"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#2563EB', strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Belum ada aktivitas minggu ini
              </div>
            )}
          </div>
        </div>

        {/* Distribusi Kasus per Regio */}
        <div className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-slate-900">Kasus per Regio</h2>
          {areaBreakdown.length > 0 ? (
            <>
              <div className="mx-auto h-36 w-36">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={areaBreakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={40}
                      outerRadius={60}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {areaBreakdown.map((entry, idx) => (
                        <Cell key={entry.key} fill={REGIO_COLORS[idx % REGIO_COLORS.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-4 space-y-2">
                {areaBreakdown.map((entry, idx) => (
                  <li key={entry.key} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-600 truncate pr-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: REGIO_COLORS[idx % REGIO_COLORS.length] }}
                      />
                      <span className="truncate">{entry.name}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900">{entry.value}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="flex h-52 flex-col items-center justify-center text-center text-slate-400">
              <Activity size={28} className="mb-2 text-slate-300" aria-hidden="true" />
              <p className="text-xs">Belum ada data asesmen</p>
            </div>
          )}
        </div>
      </div>

      {/* Baris Bawah */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Pasien Terbaru */}
        <div className="rounded-md border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Pasien Terbaru</h2>
            <Link href="/patients" className="text-xs font-semibold text-blue-600 hover:underline">
              Lihat Semua
            </Link>
          </div>

          {recentPatients.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {recentPatients.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/patients/${p.id}`}
                    className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50 rounded-md px-2 -mx-2 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700">
                        {p.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">{p.name}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          RM: {p.no_rm} &middot; {p.complaint}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-700">
                        {p.assessments_count} asesmen
                      </span>
                      <ChevronRight size={15} className="text-slate-400" aria-hidden="true" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-slate-300 py-8 text-center">
              <Users size={26} className="mb-2 text-slate-300" aria-hidden="true" />
              <p className="text-xs text-slate-500 mb-3">Belum ada pasien terdaftar.</p>
              <Link
                href="/patients"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <UserPlus size={14} aria-hidden="true" />
                <span>Tambah Pasien</span>
              </Link>
            </div>
          )}
        </div>

        {/* Aksi Cepat (Solid, Tanpa Gradasi) */}
        <div className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-slate-900">Aksi Cepat</h2>
          <div className="space-y-2">
            {[
              { label: 'Direktori Pasien', href: '/patients', icon: UserPlus, bg: 'bg-blue-50 text-blue-600' },
              { label: 'Asesmen Physio Kit', href: '/physio-kit', icon: Stethoscope, bg: 'bg-cyan-50 text-cyan-600' },
              { label: 'Progress Tracking', href: '/progress-tracking', icon: TrendingUp, bg: 'bg-emerald-50 text-emerald-600' },
              { label: 'Lengkapi Profile', href: '/profile', icon: User, bg: 'bg-slate-100 text-slate-700' },
            ].map(({ label, href, icon: Icon, bg }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2.5 hover:border-blue-300 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${bg}`}>
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-slate-800">{label}</span>
                </div>
                <ChevronRight size={15} className="text-slate-400 shrink-0" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
