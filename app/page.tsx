'use client';

import { useState, useEffect } from 'react';

/* ===== 型（最低限） ===== */
type Staff = {
  id: string;
  name: string;
};

type Attendance = {
  staffId: string;
  date: string;      // yyyy-mm-dd
  clockIn?: string;  // HH:mm
  clockOut?: string; // HH:mm
};

export default function Home() {
  /* ===== state ===== */
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [attendance, setAttendance] = useState<Attendance[]>([]);

  const [showAddStaff, setShowAddStaff] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [showStats, setShowStats] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [statsStaff, setStatsStaff] = useState<'all' | string>('all');

  /* ===== localStorage ===== */
  useEffect(() => {
    const s = localStorage.getItem('staff');
    const a = localStorage.getItem('attendance');
    if (s) setStaffList(JSON.parse(s));
    if (a) setAttendance(JSON.parse(a));
  }, []);

  useEffect(() => {
    localStorage.setItem('staff', JSON.stringify(staffList));
  }, [staffList]);

  useEffect(() => {
    localStorage.setItem('attendance', JSON.stringify(attendance));
  }, [attendance]);

  /* ===== helpers ===== */
  const today = new Date().toISOString().slice(0, 10);
  const nowTime = () => new Date().toTimeString().slice(0, 5);

  /* ===== staff ===== */
  const addStaff = () => {
    if (!newStaffName.trim()) return;
    setStaffList([...staffList, { id: crypto.randomUUID(), name: newStaffName }]);
    setNewStaffName('');
    setShowAddStaff(false);
  };

  const deleteStaff = () => {
    setStaffList(staffList.filter(s => s.id !== selectedStaff));
    setAttendance(attendance.filter(a => a.staffId !== selectedStaff));
    setSelectedStaff('');
    setShowDeleteConfirm(false);
  };

  /* ===== clock ===== */
  const clockIn = () => {
    if (!selectedStaff) return;
    setAttendance([
      ...attendance,
      { staffId: selectedStaff, date: today, clockIn: nowTime() },
    ]);
  };

  const clockOut = () => {
    const idx = attendance.findIndex(
      a => a.staffId === selectedStaff && a.date === today && !a.clockOut
    );
    if (idx === -1) return;

    const copy = [...attendance];
    copy[idx].clockOut = nowTime();
    setAttendance(copy);
  };

  /* ===== stats ===== */
  const stats = (() => {
    const list = attendance.filter(a => {
      const m = a.date.slice(0, 7) === selectedMonth;
      const s = statsStaff === 'all' || a.staffId === statsStaff;
      return m && s && a.clockIn && a.clockOut;
    });

    let minutes = 0;
    const days = new Set<string>();

    list.forEach(a => {
      const start = new Date(`${a.date}T${a.clockIn}`);
      const end = new Date(`${a.date}T${a.clockOut}`);
      const diff = (end.getTime() - start.getTime()) / 60000;
      if (diff > 0) {
        minutes += diff;
        days.add(a.date);
      }
    });

    return {
      total: (minutes / 60).toFixed(1),
      days: days.size,
      avg: days.size ? (minutes / 60 / days.size).toFixed(1) : '0.0',
    };
  })();

  /* ===== UI ===== */
  return (
    <div style={{ maxWidth: 420, margin: '0 auto', padding: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 16 }}>
        勤怠アプリ
      </h1>

      {/* staff select */}
      <select
        value={selectedStaff}
        onChange={e => setSelectedStaff(e.target.value)}
        style={{ width: '100%', padding: 12, borderRadius: 8 }}
      >
        <option value="">スタッフ選択</option>
        {staffList.map(s => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>

      <button onClick={() => setShowAddStaff(true)} style={{ width: '100%', marginTop: 8 }}>
        ➕ スタッフ追加
      </button>

      <button
        disabled={!selectedStaff}
        onClick={() => setShowDeleteConfirm(true)}
        style={{ width: '100%', marginTop: 4 }}
      >
        🗑 スタッフ削除
      </button>

      {/* clock */}
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <button onClick={clockIn} style={{ flex: 1 }}>出勤</button>
        <button onClick={clockOut} style={{ flex: 1 }}>退勤</button>
      </div>

      {/* stats */}
      <button
        onClick={() => setShowStats(!showStats)}
        style={{ width: '100%', marginTop: 16 }}
      >
        📊 月別・スタッフ別集計
      </button>

      {showStats && (
        <div style={{ marginTop: 12 }}>
          <input
            type="month"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            style={{ width: '100%', padding: 8 }}
          />

          <select
            value={statsStaff}
            onChange={e => setStatsStaff(e.target.value)}
            style={{ width: '100%', padding: 8, marginTop: 8 }}
          >
            <option value="all">全スタッフ</option>
            {staffList.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <div style={{ marginTop: 12 }}>
            <div>総勤務時間：{stats.total} h</div>
            <div>出勤日数：{stats.days} 日</div>
            <div>平均：{stats.avg} h / 日</div>
          </div>
        </div>
      )}

      {/* add staff modal */}
      {showAddStaff && (
        <div>
          <input
            value={newStaffName}
            onChange={e => setNewStaffName(e.target.value)}
            placeholder="名前"
          />
          <button onClick={addStaff}>追加</button>
        </div>
      )}

      {/* delete confirm */}
      {showDeleteConfirm && (
        <div>
          <p>本当に削除しますか？</p>
          <button onClick={deleteStaff}>削除</button>
          <button onClick={() => setShowDeleteConfirm(false)}>キャンセル</button>
        </div>
      )}
    </div>
  );
}
