import { Award, BookOpen, Palette, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { Difficulty } from '../types/sudoku';
import type { SudokuRecord } from '../platform/session';

interface Props {
  panel: 'rules' | 'audio' | null; onPanel: (panel: 'rules' | 'audio' | null) => void;
  difficulty: Difficulty; lives: boolean; instant: boolean; autoErase: boolean;
  muted: boolean; volume: number; canResume: boolean; records: SudokuRecord[]; recordsOpen: boolean;
  onDifficulty: (v: Difficulty) => void; onLives: (v: boolean) => void; onInstant: (v: boolean) => void;
  onAutoErase: (v: boolean) => void; onMute: () => void; onVolume: (v: number) => void;
  onTheme: () => void; onStart: () => void; onResume: () => void; onRecords: (open: boolean) => void;
}
const levels: [Difficulty, string][] = [['easy','Dễ'],['medium','Vừa'],['hard','Khó'],['expert','Chuyên gia'],['master','Ác mộng']];
export function MobileHome(p: Props) {
  const best = p.records.filter(r => r.won && r.gameMode === '1P').sort((a,b) => a.timeSec - b.timeSec);
  const close = () => { p.onPanel(null); p.onRecords(false); };
  const dialog = p.recordsOpen ? 'records' : p.panel;
  return <main className="grand-mobile-home">
    <div className="grand-home-card">
      <header className="grand-home-brand">
        <div className="grand-logo" aria-hidden="true">{[1,2,3,4,5,6,7,8,9].map(n => <span key={n}>{n}</span>)}</div>
        <div><p>STUDIO · SUDOKU</p><h1>Grand Sudoku Studio</h1></div>
      </header>
      <section className="grand-home-level-section">
        <h2>Độ khó</h2>
        <div className="grand-levels" role="group" aria-label="Chọn độ khó">
          {levels.map(([v,label]) => <button key={v} aria-pressed={p.difficulty === v} onClick={() => p.onDifficulty(v)}>{label}</button>)}
        </div>
      </section>
      <div className="grand-home-actions">
        <button className="grand-primary" onClick={p.onStart}><Play size={18} fill="currentColor"/> Ván mới</button>
        {p.canResume && <button onClick={p.onResume}><RotateCcw size={18}/> Tiếp tục</button>}
      </div>
      <nav className="grand-home-tools" aria-label="Tiện ích">
        <button onClick={() => p.onPanel('rules')}><BookOpen size={19}/><span>Luật</span></button>
        <button onClick={() => p.onPanel('audio')}>{p.muted ? <VolumeX size={19}/> : <Volume2 size={19}/>}<span>Âm thanh</span></button>
        <button onClick={p.onTheme}><Palette size={19}/><span>Giao diện</span></button>
        <button onClick={() => p.onRecords(true)}><Award size={19}/><span>Kỷ lục</span></button>
      </nav>
    </div>
    {dialog && <div className="grand-overlay" onClick={close}>
      <section className="grand-dialog" role="dialog" aria-modal="true"
        aria-label={dialog === 'records' ? 'Kỷ lục' : dialog === 'rules' ? 'Luật' : 'Âm thanh'} onClick={e => e.stopPropagation()}>
        {dialog === 'rules' && <><h2><BookOpen size={19}/> Luật chơi</h2>
          <div className="grand-setting-list">{([['Giới hạn 3 lỗi',p.lives,p.onLives],['Kiểm tra tức thì',p.instant,p.onInstant],['Tự xóa nháp trùng',p.autoErase,p.onAutoErase]] as const)
            .map(([label,value,change]) => <label key={label}><span>{label}</span><input type="checkbox" checked={value} onChange={e => change(e.target.checked)}/></label>)}</div></>}
        {dialog === 'audio' && <><h2><Volume2 size={19}/> Âm thanh</h2>
          <div className="grand-setting-list">
            <label><span>Bật âm thanh</span><input type="checkbox" checked={!p.muted} onChange={p.onMute}/></label>
            <label><span>Âm lượng</span><input aria-label="Âm lượng" type="range" min="0" max="1" step=".05" value={p.volume} onChange={e => p.onVolume(Number(e.target.value))}/></label>
          </div></>}
        {dialog === 'records' && <><h2><Award size={19}/> Kỷ lục &amp; thống kê</h2>
          <p>{p.records.length} ván · {p.records.filter(r => r.won).length} hoàn thành</p>
          <ol>{levels.map(([level,label]) => {const r = best.find(x => x.difficulty === level);
            return <li key={level}>{label} <strong>{r ? Math.floor(r.timeSec / 60) + ':' + String(r.timeSec % 60).padStart(2,'0') : '—'}</strong></li>;})}</ol></>}
        <button onClick={close}>Đóng</button>
      </section>
    </div>}
  </main>;
}
