import { Award, BookOpen, Palette, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { Difficulty, GameMode } from '../types/sudoku';
import type { SudokuRecord } from '../platform/session';

interface Props {
  mode: GameMode; difficulty: Difficulty; lives: boolean; instant: boolean; autoErase: boolean;
  muted: boolean; volume: number; canResume: boolean; records: SudokuRecord[]; recordsOpen: boolean;
  onMode: (v: GameMode) => void; onDifficulty: (v: Difficulty) => void;
  onLives: (v: boolean) => void; onInstant: (v: boolean) => void; onAutoErase: (v: boolean) => void;
  onMute: () => void; onVolume: (v: number) => void; onTheme: () => void;
  onStart: () => void; onResume: () => void; onRecords: (open: boolean) => void;
}
const levels: [Difficulty, string][] = [['easy','Dễ'],['medium','Vừa'],['hard','Khó'],['expert','Chuyên gia'],['master','Ác mộng']];
export function MobileHome(p: Props) {
  const best = p.records.filter(r => r.won && r.gameMode === '1P').sort((a,b) => a.timeSec - b.timeSec);
  return <main className="grand-mobile-home">
    <div className="grand-home-card">
      <header className="grand-home-brand">
        <div className="grand-logo" aria-hidden="true">{[1,2,3,4,5,6,7,8,9].map(n => <span key={n}>{n}</span>)}</div>
        <div><p>STUDIO · SUDOKU</p><h1>Grand Sudoku Studio</h1></div>
      </header>
      <div className="grand-home-options">
        <section><h2>Chế độ</h2><div className="grand-segments">
          {([['1P','Một người'],['2P','Hai người']] as const).map(([v,label]) =>
            <button key={v} aria-pressed={p.mode === v} onClick={() => p.onMode(v)}>{label}</button>)}
        </div></section>
        <section><h2>Độ khó</h2><div className="grand-levels">
          {levels.map(([v,label]) => <button key={v} aria-pressed={p.difficulty === v} onClick={() => p.onDifficulty(v)}>{label}</button>)}
        </div></section>
        <details className="grand-rules"><summary><BookOpen size={16}/> Luật &amp; âm thanh</summary>
          <div>{([['Giới hạn 3 lỗi',p.lives,p.onLives],['Kiểm tra tức thì',p.instant,p.onInstant],['Tự xóa nháp trùng',p.autoErase,p.onAutoErase]] as const)
            .map(([label,value,change]) => <label key={label}><input type="checkbox" checked={value} onChange={e => change(e.target.checked)}/>{label}</label>)}
            <label>Âm lượng <input type="range" min="0" max="1" step=".05" value={p.muted ? 0 : p.volume} onChange={e => p.onVolume(Number(e.target.value))}/></label>
          </div>
        </details>
      </div>
      <div className="grand-home-actions">
        <button className="grand-primary" onClick={p.onStart}><Play size={18} fill="currentColor"/> Ván mới</button>
        {p.canResume && <button onClick={p.onResume}><RotateCcw size={17}/> Tiếp tục</button>}
        <div className="grand-home-tools">
          <button onClick={p.onTheme} aria-label="Chủ đề"><Palette size={19}/></button>
          <button onClick={p.onMute} aria-label={p.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}>{p.muted ? <VolumeX size={19}/> : <Volume2 size={19}/>}</button>
          <button onClick={() => p.onRecords(true)}><Award size={18}/> Kỷ lục</button>
        </div>
      </div>
    </div>
    {p.recordsOpen && <div className="grand-overlay" onClick={() => p.onRecords(false)}>
      <section className="grand-dialog" role="dialog" aria-modal="true" aria-label="Kỷ lục" onClick={e => e.stopPropagation()}>
        <h2>Kỷ lục &amp; thống kê</h2>
        <p>{p.records.length} ván · {p.records.filter(r => r.won).length} hoàn thành</p>
        {best.length ? <ol>{levels.map(([level,label]) => {
          const r = best.find(x => x.difficulty === level);
          return <li key={level}>{label} <strong>{r ? Math.floor(r.timeSec / 60) + ':' + String(r.timeSec % 60).padStart(2,'0') : '—'}</strong></li>;
        })}</ol> : <p>Hoàn thành một ván 1 người để lưu kỷ lục.</p>}
        <button onClick={() => p.onRecords(false)}>Đóng</button>
      </section>
    </div>}
  </main>;
}
