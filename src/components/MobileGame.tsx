import { useState, type CSSProperties, type ReactNode } from 'react';
import { Clock3, Eraser, History, House, Lightbulb, Palette, Pause, Pencil, Play, RotateCcw, Undo2, Volume2, VolumeX } from 'lucide-react';
import type { BoardSnapshot, CellCoord, ColorPalette, Difficulty, GameMode, Grid, SmartHint } from '../types/sudoku';
import { formatTime, getConflicts } from '../utils/sudokuEngine';
import { getNoteLayout } from '../utils/noteLayout';

interface Props {
  board: BoardSnapshot; puzzle: Grid; solution: Grid; selected: CellCoord; colors: ColorPalette;
  mode: GameMode; difficulty: Difficulty; seconds: number; paused: boolean; gameOver: boolean;
  notes: boolean; erase: boolean; instantCheck: boolean; lives: boolean; muted: boolean; canUndo: boolean;
  hint: SmartHint | null; onSelect: (c: CellCoord) => void; onNumber: (n: number) => void;
  onNotes: () => void; onUndo: () => void; onErase: () => void; onHint: () => void;
  onApplyHint: () => void; onCloseHint: () => void; onPause: () => void; onHome: () => void;
  onRestart: () => void; onTheme: () => void; onMute: () => void; onHistory: () => void;
}
const labels: Record<Difficulty,string> = { easy:'Dễ', medium:'Vừa', hard:'Khó', expert:'Chuyên gia', master:'Ác mộng' };

function CellNotes({ notes }: { notes: number[] }) {
  const { rows, scale } = getNoteLayout(notes);
  return <span className="grand-notes" aria-hidden="true" style={{ '--note-size': (scale * 100) + 'cqw' } as CSSProperties}>
    {rows.map((row, i) => <span className="grand-note-row" key={i}>{row.map(n => <span key={n}>{n}</span>)}</span>)}
  </span>;
}

export function MobileGame(p: Props) {
  const [confirm, setConfirm] = useState(false);
  const selectedValue = p.board.grid[p.selected.r][p.selected.c];
  const style = { '--cell-given': p.colors.given, '--p1': p.colors.p1, '--p2': p.colors.p2,
    '--note': p.colors.notes, '--highlight': p.colors.highlight } as CSSProperties;
  const tool = (label: string, icon: ReactNode, action: () => void, disabled = false, pressed?: boolean) =>
    <button type="button" key={label} title={label} aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={action}>{icon}<span>{label}</span></button>;
  return <main className="grand-mobile-game" style={style}>
    <header className="grand-game-header">
      <div className="grand-game-meta"><strong>Sudoku</strong><span>{labels[p.difficulty]}</span></div>
      <div className="grand-clock" aria-label={'Thời gian '+formatTime(p.seconds)}><Clock3 size={17}/><strong>{formatTime(p.seconds)}</strong></div>
      <div className="grand-header-actions">
        <button aria-label={p.paused ? 'Tiếp tục' : 'Tạm dừng'} onClick={p.onPause}>{p.paused ? <Play size={19}/> : <Pause size={19}/>}</button>
        <button aria-label="Trang chủ" onClick={p.onHome}><House size={19}/></button>
        <button aria-label="Chơi lại" onClick={() => setConfirm(true)}><RotateCcw size={19}/></button>
        <button aria-label={p.muted ? 'Bật âm thanh' : 'Tắt âm thanh'} onClick={p.onMute}>{p.muted ? <VolumeX size={19}/> : <Volume2 size={19}/>}</button>
        <button aria-label="Lịch sử" onClick={p.onHistory}><History size={19}/></button>
        <button aria-label="Chủ đề" onClick={p.onTheme}><Palette size={19}/></button>
      </div>
    </header>
    <div className="grand-play-area">
      <div className="grand-board-wrap">
        <div className="grand-board" role="group" aria-label="Bàn Sudoku 9 nhân 9">
          {p.board.grid.flatMap((row,r) => row.map((value,c) => {
            const selected = p.selected.r === r && p.selected.c === c;
            const peer = p.selected.r === r || p.selected.c === c ||
              (Math.floor(p.selected.r/3) === Math.floor(r/3) && Math.floor(p.selected.c/3) === Math.floor(c/3));
            const same = !!value && value === selectedValue;
            const given = !!p.puzzle[r][c];
            const wrong = !!value && !given && ((p.instantCheck && value !== p.solution[r][c]) || getConflicts(p.board.grid,r,c,value).length > 0);
            const owner = p.board.owners[r][c];
            const notes = p.board.notes[r][c];
            const classes = ['grand-cell', selected && 'is-selected', peer && 'is-peer', same && 'is-same',
              given && 'is-given', wrong && 'is-wrong', c % 3 === 2 && 'box-right', r % 3 === 2 && 'box-bottom',
              owner === 2 && 'owner-two'].filter(Boolean).join(' ');
            return <button key={r+'-'+c} type="button" className={classes} aria-pressed={selected}
              aria-label={'Hàng '+(r+1)+', cột '+(c+1)+(value ? ', số '+value : notes.length ? ', nháp '+notes.join(',') : ', trống')}
              disabled={p.paused || p.gameOver} onClick={() => p.onSelect({r,c})}>
              {value || (notes.length > 0 && <CellNotes notes={notes}/> )}
            </button>;
          }))}
        </div>
        {p.paused && !p.gameOver && <div className="grand-board-pause" role="status"><Pause size={24}/><strong>Đã tạm dừng</strong><span>Chạm nút Tiếp tục để chơi</span></div>}
        <div className="grand-board-status">
          <span>{p.erase ? 'Chạm ô để xóa' : p.notes ? 'Nháp · Chọn ô và số' : 'Lỗi '+p.board.mistakes+(p.lives ? ' / 3' : '')}</span>
          {p.mode === '2P' && <span>P1 {p.board.scores[1]} · P2 {p.board.scores[2]}</span>}
        </div>
      </div>
      <aside className="grand-input-panel">
        <div className="grand-tools">
          {tool('Hoàn tác', <Undo2 size={19}/>, p.onUndo, !p.canUndo || p.paused)}
          {tool('Xóa', <Eraser size={19}/>, p.onErase, p.paused, p.erase)}
          {tool('Nháp', <Pencil size={19}/>, p.onNotes, p.paused, p.notes)}
          {tool('Gợi ý', <Lightbulb size={19}/>, p.onHint, p.paused)}
        </div>
        <div className="grand-numpad" role="group" aria-label="Bàn phím số">
          {Array.from({length:9},(_,i) => <button key={i} disabled={p.paused || p.gameOver}
            aria-label={'Điền số '+(i+1)} onClick={() => p.onNumber(i+1)}>{i+1}</button>)}
        </div>
      </aside>
    </div>
    {confirm && <div className="grand-overlay"><section className="grand-dialog" role="alertdialog" aria-modal="true" aria-label="Chơi lại">
      <h2>Chơi lại bàn này?</h2><p>Tiến độ hiện tại sẽ được đặt lại.</p>
      <div><button onClick={() => setConfirm(false)}>Hủy</button><button className="grand-primary" onClick={() => { setConfirm(false); p.onRestart(); }}>Chơi lại</button></div>
    </section></div>}
    {p.hint && !p.paused && <div className="grand-overlay"><section className="grand-dialog" role="dialog" aria-modal="true" aria-label="Gợi ý">
      <h2>{p.hint.technique}</h2><p>{p.hint.reason}</p>
      <div><button onClick={p.onCloseHint}>Đóng</button><button className="grand-primary" onClick={p.onApplyHint}>Áp dụng</button></div>
    </section></div>}
  </main>;
}
