import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "primereact/button";
import * as pdfjs from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import "../Calidad/InformesEnsayo/Permissions/Review.css";

pdfjs.GlobalWorkerOptions.workerSrc = worker;
export type Marca = { uid: string; pagina: number; tipo: string; x: number; y: number; x2: number; y2: number; texto: string; color: string };

const herramientas = [
  { tipo: "COMENTARIO", label: "Comentario", icon: "pi pi-comment" },
  { tipo: "RESALTADO", label: "Resaltado", icon: "pi pi-stop" },
  { tipo: "MARCO", label: "Marco", icon: "pi pi-clone" },
  { tipo: "FLECHA", label: "Flecha", icon: "pi pi-arrow-right" },
];

const MarcadorPdf = ({ pdf, marcas, setMarcas, editable, sidebar }: { pdf: ArrayBuffer; marcas: Marca[]; setMarcas: (value: Marca[]) => void; editable: boolean; sidebar?: ReactNode }) => {
  const [documento, setDocumento] = useState<any>(null);
  const [pagina, setPagina] = useState(1);
  const [tipo, setTipo] = useState("COMENTARIO");
  const [color, setColor] = useState("#22c55e");
  const [selected, setSelected] = useState("");
  const [drawing, setDrawing] = useState<Marca | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const moving = useRef<{ mark: Marca; x: number; y: number } | null>(null);

  useEffect(() => {
    let alive = true;
    const task = pdfjs.getDocument({ data: new Uint8Array(pdf.slice(0)) });
    task.promise.then((doc) => { if (alive) { setDocumento(doc); setPagina(1); } }).catch(() => { if (alive) setError("No se pudo abrir el PDF para revisarlo."); });
    return () => { alive = false; void task.destroy(); };
  }, [pdf]);
  useEffect(() => {
    if (!documento || !canvas.current) return;
    let cancelled = false;
    let task: any;
    (async () => {
      const page = await documento.getPage(pagina);
      if (cancelled || !canvas.current) return;
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(1.35, 860 / base.width) });
      const target = canvas.current;
      target.width = viewport.width; target.height = viewport.height;
      setSize({ width: viewport.width, height: viewport.height });
      task = page.render({ canvasContext: target.getContext("2d")!, viewport, canvas: target });
      await task.promise;
    })().catch((e) => { if (!cancelled && e?.name !== "RenderingCancelledException") setError("No se pudo mostrar esta página."); });
    return () => { cancelled = true; task?.cancel(); };
  }, [documento, pagina]);

  const point = (event: any) => {
    const rect = overlay.current!.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) };
  };
  const start = (event: any) => {
    if (!editable || event.button !== 0) return;
    const p = point(event);
    const mark = { uid: crypto.randomUUID(), pagina, tipo, x: p.x, y: p.y, x2: p.x, y2: p.y, color, texto: "" };
    if (tipo === "COMENTARIO") { mark.x2 = Math.min(1, p.x + 0.22); mark.y2 = Math.min(1, p.y + 0.08); setMarcas([...marcas, mark]); setSelected(mark.uid); return; }
    event.currentTarget.setPointerCapture(event.pointerId); setDrawing(mark);
  };
  const finish = (event: any) => {
    if (moving.current) { moving.current = null; return; }
    if (!drawing) return;
    const p = point(event); const next = { ...drawing, x2: p.x, y2: p.y };
    if (Math.abs(next.x2 - next.x) + Math.abs(next.y2 - next.y) > 0.01) { setMarcas([...marcas, next]); setSelected(next.uid); }
    setDrawing(null);
  };
  const renderMark = (mark: Marca) => {
    const x = Math.min(mark.x, mark.x2), y = Math.min(mark.y, mark.y2);
    const dx = (mark.x2 - mark.x) * size.width, dy = (mark.y2 - mark.y) * size.height;
    const style: any = mark.tipo === "FLECHA"
      ? { left: `${mark.x * 100}%`, top: `${mark.y * 100}%`, width: Math.sqrt(dx * dx + dy * dy), transform: `rotate(${Math.atan2(dy, dx)}rad)` }
      : { left: `${x * 100}%`, top: `${y * 100}%`, width: `${Math.max(Math.abs(mark.x2 - mark.x) * 100, 2)}%`, height: `${Math.max(Math.abs(mark.y2 - mark.y) * 100, 2)}%` };
    style["--annotation-color"] = mark.color;
    const kind = { COMENTARIO: "comment", RESALTADO: "highlight", MARCO: "frame", FLECHA: "arrow" }[mark.tipo];
    return <div key={mark.uid} className={`review-annotation review-annotation-${kind} ${selected === mark.uid ? "is-selected" : ""}`} style={style} onPointerDown={(event) => { event.stopPropagation(); setSelected(mark.uid); if (!editable || event.button !== 0) return; const p = point(event); moving.current = { mark: { ...mark }, x: p.x, y: p.y }; overlay.current?.setPointerCapture(event.pointerId); }}>{mark.tipo === "COMENTARIO" ? mark.texto || "Comentario" : ""}</div>;
  };
  const marcasPagina = marcas.filter((m) => m.pagina === pagina);
  return <div className="flex min-h-0 flex-col gap-3">
    {editable && <div className="flex flex-wrap items-center gap-2">{herramientas.map((t) => <button key={t.tipo} type="button" onClick={() => setTipo(t.tipo)} className={`review-overlay-tool rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold ${tipo === t.tipo ? "is-active" : ""}`}><i className={t.icon} /> {t.label}</button>)}<label className="ml-2 text-sm">Color <input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label></div>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className="grid min-h-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="review-pdf-shell max-h-[65vh] min-w-0 overflow-auto rounded-xl p-4">
        <div className="mb-4 flex items-center justify-center gap-3"><Button icon="pi pi-chevron-left" rounded outlined disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)} /><span className="rounded-full bg-white px-5 py-2 text-sm font-semibold shadow">Página {pagina} de {documento?.numPages || "—"}</span><Button icon="pi pi-chevron-right" rounded outlined disabled={!documento || pagina >= documento.numPages} onClick={() => setPagina(pagina + 1)} /></div>
        <div className="relative mx-auto w-fit bg-white shadow-xl" style={{ width: size.width || undefined, height: size.height || undefined }}><canvas ref={canvas} className="block" /><div ref={overlay} className="review-page-layer absolute inset-0 touch-none" onPointerDown={start} onPointerUp={finish} onPointerCancel={() => { moving.current = null; setDrawing(null); }} onPointerMove={(event) => {
          if (moving.current) {
            const p = point(event); const original = moving.current.mark;
            const dx = Math.max(-Math.min(original.x, original.x2), Math.min(1 - Math.max(original.x, original.x2), p.x - moving.current.x));
            const dy = Math.max(-Math.min(original.y, original.y2), Math.min(1 - Math.max(original.y, original.y2), p.y - moving.current.y));
            setMarcas(marcas.map((m) => m.uid === original.uid ? { ...m, x: original.x + dx, y: original.y + dy, x2: original.x2 + dx, y2: original.y2 + dy } : m));
          } else if (drawing) { const p = point(event); setDrawing({ ...drawing, x2: p.x, y2: p.y }); }
        }}>{marcas.filter((m) => m.pagina === pagina).map(renderMark)}{drawing && renderMark(drawing)}</div></div>
      </div>
      <aside className="max-h-[65vh] min-w-0 space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-4">
        <div><h3 className="text-lg font-bold text-slate-800">Observaciones</h3><p className="text-sm text-slate-500">{marcasPagina.length} en esta página · {marcas.length} en total</p></div>
        {!marcasPagina.length && <p className="rounded-xl border border-dashed border-slate-200 bg-white p-3 text-sm text-slate-500">Crea una marca sobre esta página para añadir una observación.</p>}
        {marcasPagina.map((marca) => {
          const activa = selected === marca.uid;
          return <div key={marca.uid} className={`rounded-xl border bg-white p-3 text-sm shadow-sm ${activa ? "border-emerald-400" : "border-slate-100"}`}>
            <div className="flex items-center justify-between gap-2">
              <button type="button" onClick={() => setSelected(activa ? "" : marca.uid)} aria-expanded={activa} className="min-w-0 flex-1 text-left font-semibold text-slate-700">
                {marca.tipo} · página {marca.pagina}
              </button>
              {activa && editable && <button type="button" onClick={() => { setMarcas(marcas.filter((item) => item.uid !== marca.uid)); setSelected(""); }} className="text-sm text-red-600">Quitar</button>}
            </div>
            {activa && editable
              ? <textarea className="mt-2 w-full rounded border border-slate-200 p-2 text-sm" value={marca.texto} maxLength={1000} placeholder="Describe la observación" onChange={(event) => setMarcas(marcas.map((item) => item.uid === marca.uid ? { ...item, texto: event.target.value } : item))} />
              : <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-slate-500">{marca.texto || "Sin comentario"}</p>}
          </div>;
        })}
        {sidebar}
      </aside>
    </div>
  </div>;
};
export default MarcadorPdf;
