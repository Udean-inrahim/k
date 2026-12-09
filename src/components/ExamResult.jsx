import { House, RotateCcw, Trophy } from 'lucide-react';

export default function ExamResult({ result, onRetry, onHome }) {
  return <section className="result-area wrap"><div className="result-card">
    <p className="eyebrow">HASIL UJIAN</p><h1>{result.passed ? 'Ujian lulus' : 'Belum lulus'}</h1><p className="result-sub">{result.status === 'timed_out' ? 'Waktu ujian habis.' : 'Nilai dihitung dan disimpan oleh server.'}</p>
    <div className="result-score"><Trophy size={26} /><strong>{result.score}</strong><span>NILAI / 100</span></div>
    <div className="result-stats"><div><strong>{result.correctCount}</strong><span>Jawaban benar</span></div><div><strong>{result.elapsedSeconds ?? result.elapsed_seconds}s</strong><span>Waktu</span></div><div><strong>{result.passed ? 'Lulus' : 'Belum lulus'}</strong><span>Ambang 70</span></div></div>
    <div className="result-actions"><button className="button-primary" onClick={onRetry}><RotateCcw size={17} /> Ulangi ujian</button><button className="button-secondary" onClick={onHome}><House size={17} /> Ke beranda</button></div>
  </div></section>;
}
